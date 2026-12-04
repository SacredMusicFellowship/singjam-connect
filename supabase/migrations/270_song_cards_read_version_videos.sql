create or replace function public.song_cards(p_song_ids uuid[])
returns table (
  song_id uuid, byline text, composers text[], cultures text[], productions text[],
  recording_artists jsonb, production_credits jsonb, youtube_id text, spotify_track_id text,
  card_identity jsonb, card jsonb
)
language plpgsql stable
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
#variable_conflict use_column
begin
  return query
  with ids as (
    select distinct unnest(p_song_ids) as id
  ),
  writers as (
    select w.song_id, array_agg(distinct p.name order by p.name) as names
    from (
      select sc.song_id, sc.person_id from ids join public.song_composers sc on sc.song_id = ids.id
      union
      select sl.song_id, sl.person_id from ids join public.song_lyricists sl on sl.song_id = ids.id
    ) w
    join public.people p on p.id = w.person_id
    group by w.song_id
  ),
  shows as (
    select sp.song_id,
      array_agg(pr.name order by pr.name) as names,
      jsonb_agg(jsonb_build_object('name', pr.name, 'year', pr.year, 'slug', pr.slug) order by pr.year nulls last, pr.name) as credits
    from ids join public.song_productions sp on sp.song_id = ids.id join public.productions pr on pr.id = sp.production_id
    group by sp.song_id
  ),
  -- The video and track a card plays: the first recording that has one.
  recordings as (
    select ra.song_id,
      jsonb_agg(jsonb_build_object('name', a.name, 'year', ra.year) order by ra.position nulls last, a.name) as artists,
      (array_agg((regexp_match(ra.youtube_url, '(?:youtu\.be/|[?&]v=|/(?:embed|v|shorts)/)([a-zA-Z0-9_-]{11})'))[1]
         order by ra.position nulls last, ra.artist_id) filter (where ra.youtube_url is not null))[1] as youtube_id,
      (array_agg((regexp_match(ra.spotify_url, '/track/([a-zA-Z0-9]+)'))[1]
         order by ra.position nulls last, ra.artist_id) filter (where ra.spotify_url is not null))[1] as spotify_track_id
    from ids join public.song_recording_artists ra on ra.song_id = ids.id join public.artists a on a.id = ra.artist_id
    group by ra.song_id
  ),
  -- A song's main source on a card, from its own scripture or its words':
  -- quoted, then metrical, then paraphrase; the song's own first on a tie.
  sources as (
    select distinct on (x.song_id) x.song_id,
      jsonb_build_object('book', x.book, 'chapter_start', x.chapter_start, 'verse_start', x.verse_start,
                         'chapter_end', x.chapter_end, 'verse_end', x.verse_end, 'citation', x.citation,
                         'relation', x.relation, 'corpus', x.corpus) as source
    from (
      select ss.song_id, 0 as from_text, ss.id, ss.corpus, ss.book, ss.chapter_start, ss.verse_start, ss.chapter_end, ss.verse_end, ss.citation, ss.relation
      from ids join public.song_sources ss on ss.song_id = ids.id
      union all
      select s.id, 1, ts.id, ts.corpus, ts.book, ts.chapter_start, ts.verse_start, ts.chapter_end, ts.verse_end, ts.citation, ts.relation
      from ids join public.songs s on s.id = ids.id join public.text_sources ts on ts.text_id = s.text_id
    ) x
    where x.relation <> 'inspired'
    order by x.song_id, array_position(array['quoted', 'metrical', 'paraphrase'], x.relation), x.from_text, x.id
  ),
  cards as (
    select
      s.id as song_id,
      b.byline,
      coalesce(w.names, '{}') as composers,
      tg.cultures,
      coalesce(sh.names, '{}') as productions,
      coalesce(r.artists, '[]'::jsonb) as recording_artists,
      coalesce(sh.credits, '[]'::jsonb) as production_credits,
      r.youtube_id,
      r.spotify_track_id,
      jsonb_build_object(
        'tune', nullif(trim(tu.name), ''),
        'tune_slug', tu.slug,
        'text_slug', tx.slug,
        'source', src.source,
        'first_line', nullif(trim(s.first_line), ''),
        'hook', nullif(trim(s.hook), ''),
        'line', s.card_line,
        'origin', o.origin,
        'origin_kind', o.origin_kind,
        'origin_key', o.origin_key,
        'maqam', md.name,
        'maqam_family', md.family,
        'usul', rh.name,
        'usul_family', rh.family,
        'poets', case when md.name is not null then
          (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_lyricists sl join public.people p on p.id = sl.person_id where sl.song_id = s.id) end
      ) as card_identity
    from ids
    join public.songs s on s.id = ids.id
    join public.song_bylines(p_song_ids) b on b.song_id = s.id
    join public.song_tag_arrays(p_song_ids) tg on tg.song_id = s.id
    left join public.song_origins(p_song_ids) o on o.song_id = s.id
    left join writers w on w.song_id = s.id
    left join shows sh on sh.song_id = s.id
    left join recordings r on r.song_id = s.id
    left join public.tunes tu on tu.id = s.tune_id
    left join public.texts tx on tx.id = s.text_id
    left join sources src on src.song_id = s.id
    left join lateral (
      select t.name, (select p.name from public.tag_relations r join public.tags p on p.id = r.related_tag_id
                       where r.tag_id = t.id and r.kind = 'parent' order by p.name limit 1) as family
      from public.song_tags st join public.tags t on t.id = st.tag_id
      where st.song_id = s.id and st.context = 'general' and t.type = 'mode'
      order by t.name limit 1
    ) md on true
    left join lateral (
      select t.name, (select p.name from public.tag_relations r join public.tags p on p.id = r.related_tag_id
                       where r.tag_id = t.id and r.kind = 'parent' order by p.name limit 1) as family
      from public.song_tags st join public.tags t on t.id = st.tag_id
      where st.song_id = s.id and st.context = 'general' and t.type = 'rhythm'
      order by t.name limit 1
    ) rh on true
  )
  select c.*, jsonb_build_object(
    'byline', c.byline, 'composers', c.composers, 'cultures', c.cultures,
    'recording_artists', c.recording_artists, 'card_identity', c.card_identity)
  from cards c;
end;
$$;

create or replace function public.search_browse_entities(q text, limit_n integer default 5)
returns table (kind text, key text, name text, song_count integer, family text)
language plpgsql stable security definer
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
#variable_conflict use_column
declare
  nq text := nullif(btrim(public.search_normalize(q)), '');
begin
  if nq is null then return; end if;
  return query
  with people_m as (
    select p.id, coalesce(p.slug, p.name) as key, p.name, n
    from public.people p, public.search_normalize(p.name) n
    where n like '%' || nq || '%' and p.name <> 'Traditional'
  ),
  artists_m as (
    select a.id, coalesce(a.slug, a.name) as key, a.name, n
    from public.artists a, public.search_normalize(a.name) n
    where a.name <> 'Unknown recording artist' and n like '%' || nq || '%'
  ),
  shows_m as (
    select pr.id, pr.slug as key, pr.name, n
    from public.productions pr, public.search_normalize(pr.name) n
    where n like '%' || nq || '%'
  ),
  tunes_m as (
    select tu.id, tu.slug as key, tu.name, n
    from public.tunes tu, public.search_normalize(tu.name) n
    where tu.name is not null and n like '%' || nq || '%'
  ),
  -- A text matches on its title or any other title it goes by.
  texts_m as (
    select tx.id, tx.slug as key, tx.title as name, public.search_normalize(tx.title) as title_n, min(m.rank) as rank
    from public.texts tx
    cross join lateral (
      select tx.title union all select tt.title from public.text_titles tt where tt.text_id = tx.id
    ) t(title)
    cross join lateral (select public.search_normalize(t.title) as n) nn
    cross join lateral (select case when nn.n = nq then 0 when nn.n like nq || '%' or nn.n like '% ' || nq || '%' then 1 else 2 end as rank) m
    where nn.n like '%' || nq || '%'
    group by tx.id, tx.slug, tx.title
  ),
  -- A tag matches on its name or any alias ("Hijaz" finds Hicaz).
  tags_m as (
    select tg.id, tg.type, tg.slug as key, tg.name, public.search_normalize(tg.name) as name_n, min(m.rank) as rank
    from public.tags tg
    cross join lateral (select tg.name union all select unnest(coalesce(tg.aliases, array[]::text[]))) t(label)
    cross join lateral (select public.search_normalize(t.label) as n) nn
    cross join lateral (select case when nn.n = nq then 0 when nn.n like nq || '%' or nn.n like '% ' || nq || '%' then 1 else 2 end as rank) m
    where tg.slug is not null and nn.n like '%' || nq || '%'
    group by tg.id, tg.type, tg.slug, tg.name
  ),
  candidates as (
    select 'person'::text as kind, m.key, m.name, m.n, null::int as rank, c.song_count, null::text as only_title, null::text as family
    from people_m m
    join (
      select w.person_id, count(distinct w.song_id)::int as song_count
      from (select sc.person_id, sc.song_id from public.song_composers sc
            union all select sl.person_id, sl.song_id from public.song_lyricists sl) w
      where w.person_id in (select id from people_m)
      group by w.person_id
    ) c on c.person_id = m.id
    union all
    select 'artist', m.key, m.name, m.n, null, c.song_count, null, null
    from artists_m m
    join (
      -- An artist's own recordings and those of the duo and group credits it's in.
      select x.artist_id, count(distinct sra.song_id)::int as song_count
      from (select am.id as artist_id, am.id as credit_id from artists_m am
            union all
            select mem.member_id, mem.group_id from public.artist_members mem
            where mem.member_id in (select id from artists_m)) x
      join public.song_recording_artists sra on sra.artist_id = x.credit_id
      group by x.artist_id
    ) c on c.artist_id = m.id
    union all
    select 'show', m.key, m.name, m.n, null, c.song_count, null, null
    from shows_m m
    join (
      select sp.production_id, count(distinct sp.song_id)::int as song_count
      from public.song_productions sp
      where sp.production_id in (select id from shows_m)
      group by sp.production_id
    ) c on c.production_id = m.id
    union all
    select 'tune', m.key, m.name, m.n, null, c.song_count, c.only_title, null
    from tunes_m m
    join (
      select s.tune_id, count(*)::int as song_count, public.search_normalize(min(s.title)) as only_title
      from public.songs s
      where s.tune_id in (select id from tunes_m)
      group by s.tune_id
    ) c on c.tune_id = m.id
    union all
    select 'text', m.key, m.name, m.title_n, m.rank, c.song_count, c.only_title, null
    from texts_m m
    join (
      select s.text_id, count(*)::int as song_count, public.search_normalize(min(s.title)) as only_title
      from public.songs s
      where s.text_id in (select id from texts_m)
      group by s.text_id
    ) c on c.text_id = m.id
    union all
    select m.type, m.key, m.name, m.name_n, m.rank, c.song_count, null,
      case when m.type in ('mode', 'rhythm') then (
        select p.name from public.tag_relations r join public.tags p on p.id = r.related_tag_id
        where r.tag_id = m.id and r.kind = 'parent' order by p.name limit 1
      ) end
    from tags_m m
    join (
      select tp.tag_id, count(*)::int as song_count
      -- Never null: a null list means every tag.
      from public.tag_song_pairs((select coalesce(array_agg(id), array[]::uuid[]) from tags_m)) tp
      group by tp.tag_id
    ) c on c.tag_id = m.id
  )
  select c.kind, c.key, c.name, c.song_count, c.family
  from candidates c
  cross join lateral (
    select coalesce(c.rank, case when c.n = nq then 0 when c.n like nq || '%' or c.n like '% ' || nq || '%' then 1 else 2 end) as rank
  ) r
  -- Only tunes and texts have only_title; "= c.n" on a null left out every
  -- songwriter, artist and show with exactly one song.
  where not (c.song_count = 1 and c.only_title is not distinct from c.n)
  order by r.rank, c.song_count desc, c.name, c.kind, c.key
  limit least(greatest(limit_n, 0), 20);
end;
$$;
