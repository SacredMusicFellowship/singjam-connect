-- card_identity.service: where in the service a song's words are said ("Amidah
-- and Kaddish"), from the song's or its text's quoted liturgy. A card whose words
-- have no named writer credits them to the prayer ("Words: Amidah and Kaddish ·
-- Music: D. Friedman"). Otherwise unchanged from 295.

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
  services as (
    select distinct on (x.song_id) x.song_id, x.citation
    from (
      select ss.song_id, 0 as from_text, ss.id, ss.citation
      from ids join public.song_sources ss on ss.song_id = ids.id
      where ss.corpus = 'liturgy' and ss.relation = 'quoted' and nullif(trim(ss.citation), '') is not null
      union all
      select s.id, 1, ts.id, ts.citation
      from ids join public.songs s on s.id = ids.id join public.text_sources ts on ts.text_id = s.text_id
      where ts.corpus = 'liturgy' and ts.relation = 'quoted' and nullif(trim(ts.citation), '') is not null
    ) x
    order by x.song_id, x.from_text, x.id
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
        'service', sv.citation,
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
        'poets', case when md.name is not null or exists (
            select 1 from public.song_tags st join public.tags t on t.id = st.tag_id
            where st.song_id = s.id and t.type = 'form' and t.name = 'Ilahi') then
          (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_lyricists sl join public.people p on p.id = sl.person_id where sl.song_id = s.id) end,
        'words', case when s.text_id is not null or nullif(trim(tu.name), '') is not null or not exists (
            select 1 from public.song_lyricists sl join public.song_composers sc on sc.person_id = sl.person_id
            where sl.song_id = s.id and sc.song_id = s.id) then
          (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_lyricists sl join public.people p on p.id = sl.person_id where sl.song_id = s.id) end,
        'music', case when s.text_id is not null or nullif(trim(tu.name), '') is not null or not exists (
            select 1 from public.song_lyricists sl join public.song_composers sc on sc.person_id = sl.person_id
            where sl.song_id = s.id and sc.song_id = s.id) then
          coalesce(tm.names, (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
             from public.song_composers sc join public.people p on p.id = sc.person_id where sc.song_id = s.id)) end,
        'music_origin', mo.name,
        'music_origin_kind', mo.type,
        'music_origin_key', mo.name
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
    left join services sv on sv.song_id = s.id
    left join lateral (
      select jsonb_agg(p.name order by p.name) as names
      from public.tune_credits tc join public.people p on p.id = tc.person_id
      where tc.tune_id = s.tune_id and tc.role = 'composer' and p.name is distinct from tu.tune_label
      having count(*) > 0
    ) tm on true
    left join lateral (
      select t.name, t.type
      from public.tune_tags tt join public.tags t on t.id = tt.tag_id
      where tt.tune_id = s.tune_id and t.type in ('culture', 'community')
      order by (t.type = 'culture') desc, t.name limit 1
    ) mo on true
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
