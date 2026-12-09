-- Migration 283: a song's own "year written" can be approximate, as texts' and
-- tunes' years already are (migration 225): exact, circa (±10), decade or century.
-- A century is stored as a year in it (1850 for the 19th century), so it sorts and
-- filters by its span (1801–1900) with no invented exact year.
--
-- 1. songs.year_written_precision, 'exact' for every existing song.
-- 2. song_years(): a song's own year counts with its precision.
-- 3. save_song(): saves the precision when the payload sends it, and leaves it alone
--    when it doesn't, so older callers can't reset it.
-- 4. Soon May the Wellerman Come: 19th century (its only date was a 2018 recording).

alter table public.songs add column if not exists year_written_precision text not null default 'exact'
  check (year_written_precision in ('exact', 'circa', 'decade', 'century'));

CREATE OR REPLACE FUNCTION public.song_years(p_song_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(song_id uuid, span int4range)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
#variable_conflict use_column
begin
  return query
  with ids as (
    select s.id from public.songs s where p_song_ids is null
    union
    select unnest(p_song_ids)
  ),
  cand(song_id, r) as (
    select s.id, public.year_span(x.year, x.year_precision)
    from ids join public.songs s on s.id = ids.id join public.texts x on x.id = s.text_id
    union all
    select s.id, public.year_span(t.year, t.year_precision)
    from ids join public.songs s on s.id = ids.id join public.tunes t on t.id = s.tune_id
    union all
    select s.id, public.year_span(s.year_written, s.year_written_precision)
    from ids join public.songs s on s.id = ids.id
    union all
    select f.song_id, public.year_span(f.y, 'exact')
    from (
      select sra.song_id, min(sra.year) as y
      from ids join public.song_recording_artists sra on sra.song_id = ids.id
      group by sra.song_id
    ) f
  ),
  earliest as (
    select distinct on (c.song_id) c.song_id, c.r
    from cand c
    where c.r is not null
    order by c.song_id, lower(c.r), upper(c.r)
  )
  select s.id, e.r
  from ids
  join public.songs s on s.id = ids.id
  left join earliest e on e.song_id = s.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_song(p_song_id uuid, p jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  f jsonb := coalesce(p->'fields', '{}'::jsonb);
  ids uuid[];
  rec jsonb;
  artist uuid;
  pos int := 0;
  prod jsonb;
  prod_id uuid;
  prod_year int;
  updated int;
  result text;
  ty text;
  ctx text;
  tag_spec jsonb;
  tag_id uuid;
  legacy_types text[] := array[]::text[];
begin
  if coalesce(trim(f->>'title'), '') = '' then
    raise exception 'Title is required.' using errcode = '22023';
  end if;

  update public.songs set
    title           = trim(f->>'title'),
    display_artist  = nullif(trim(f->>'display_artist'), ''),
    first_line      = nullif(trim(f->>'first_line'), ''),
    hook            = nullif(trim(f->>'hook'), ''),
    notes           = nullif(trim(f->>'notes'), ''),
    genius_url      = nullif(trim(f->>'genius_url'), ''),
    chord_chart_url = nullif(trim(f->>'chord_chart_url'), ''),
    score_url       = case when f ? 'score_url' then nullif(trim(f->>'score_url'), '') else score_url end,
    translation_url = case when f ? 'translation_url' then nullif(trim(f->>'translation_url'), '') else translation_url end,
    year            = (f->>'year')::int,
    year_written    = (f->>'year_written')::int,
    year_written_precision = case when f ? 'year_written_precision' then coalesce(nullif(f->>'year_written_precision', ''), 'exact') else year_written_precision end,
    tonality        = nullif(f->>'tonality', ''),
    meter           = nullif(f->>'meter', ''),
    vibe            = nullif(f->>'vibe', ''),
    known_by_recording = case when f ? 'known_by_recording' then (f->>'known_by_recording')::boolean else known_by_recording end,
    card_line       = case when f ? 'card_line' then nullif(f->>'card_line', '') else card_line end,
    text_id         = case when f ? 'text_id' then nullif(f->>'text_id', '')::uuid else text_id end,
    tune_id         = case when f ? 'tune_id' then nullif(f->>'tune_id', '')::uuid else tune_id end,
    updated_at      = now()
  where id = p_song_id;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'Song not found, or you can''t edit it.' using errcode = '42501';
  end if;
  if f ? 'notes_source' then
    update public.songs set notes_source = nullif(f->>'notes_source', '') where id = p_song_id and notes is not null;
  end if;

  -- Tags
  if p ? 'tags' then
    for ty in select jsonb_object_keys(p->'tags') loop
      if ty not in ('genre', 'theme', 'culture', 'language', 'form', 'occasion', 'community', 'mode', 'rhythm') then
        raise exception 'Unknown tag type: %', ty using errcode = '22023';
      end if;
      select coalesce(array_agg(distinct x) filter (where x is not null), '{}') into ids
        from (select public.lookup_or_create_tag(ty, n) x from jsonb_array_elements_text(coalesce(p->'tags'->ty, '[]')) n) t;
      delete from public.song_tags st using public.tags t
       where st.song_id = p_song_id and st.context = 'general' and t.id = st.tag_id and t.type = ty and st.tag_id <> all(ids);
      insert into public.song_tags (song_id, tag_id) select p_song_id, x from unnest(ids) x on conflict do nothing;
    end loop;

    foreach ctx in array array['music', 'lyrics'] loop
      tag_spec := p->(case ctx when 'music' then 'music_tag' else 'lyric_tag' end);
      if p ? (case ctx when 'music' then 'music_tag' else 'lyric_tag' end) then
        delete from public.song_tags where song_id = p_song_id and context = ctx;
        if tag_spec is not null and jsonb_typeof(tag_spec) = 'object' and nullif(trim(tag_spec->>'name'), '') is not null then
          select id into tag_id from public.tags
           where type = coalesce(tag_spec->>'type', 'culture') and lower(name) = lower(trim(tag_spec->>'name')) limit 1;
          if tag_id is null then raise exception 'Unknown tag: %', tag_spec->>'name' using errcode = '22023'; end if;
          insert into public.song_tags (song_id, tag_id, context) values (p_song_id, tag_id, ctx);
        end if;
      end if;
    end loop;
  else
    -- Old shape: each old list replaces the tags that came from that old table.
    foreach ty in array array['genres', 'themes', 'languages', 'cultures'] loop
      if p ? ty then
        select coalesce(array_agg(distinct x) filter (where x is not null), '{}') into ids
          from (select public.legacy_tag_for(ty, n) x from jsonb_array_elements_text(coalesce(p->ty, '[]')) n) t;
        delete from public.song_tags st
         where st.song_id = p_song_id and st.context = 'general' and st.tag_id <> all(ids)
           and exists (select 1 from public.tag_legacy_map m where m.tag_id = st.tag_id and m.legacy_table = ty);
        insert into public.song_tags (song_id, tag_id) select p_song_id, x from unnest(ids) x on conflict do nothing;
      end if;
    end loop;

    if p ? 'music_culture' or p ? 'lyric_culture' then
      delete from public.song_tags where song_id = p_song_id and context in ('music', 'lyrics');
      foreach ctx in array array['music', 'lyrics'] loop
        if nullif(trim(p->>(case ctx when 'music' then 'music_culture' else 'lyric_culture' end)), '') is not null then
          tag_id := public.legacy_tag_for('cultures', p->>(case ctx when 'music' then 'music_culture' else 'lyric_culture' end));
          if tag_id is null then raise exception 'Unknown culture: %', p->>(case ctx when 'music' then 'music_culture' else 'lyric_culture' end) using errcode = '22023'; end if;
          insert into public.song_tags (song_id, tag_id, context) values (p_song_id, tag_id, ctx) on conflict do nothing;
        end if;
      end loop;
    end if;
  end if;

  -- Writers
  select coalesce(array_agg(distinct x), '{}') into ids from (
    select (jsonb_array_elements_text(coalesce(p->'composer_ids', '[]')))::uuid x
    union all
    select public.lookup_or_create_named('people', n) from jsonb_array_elements_text(coalesce(p->'composer_names', '[]')) n
  ) c where x is not null;
  delete from public.song_composers where song_id = p_song_id and person_id <> all(ids);
  insert into public.song_composers (song_id, person_id) select p_song_id, x from unnest(ids) x on conflict do nothing;

  select coalesce(array_agg(distinct x), '{}') into ids from (
    select (jsonb_array_elements_text(coalesce(p->'lyricist_ids', '[]')))::uuid x
    union all
    select public.lookup_or_create_named('people', n) from jsonb_array_elements_text(coalesce(p->'lyricist_names', '[]')) n
  ) l where x is not null;
  delete from public.song_lyricists where song_id = p_song_id and person_id <> all(ids);
  insert into public.song_lyricists (song_id, person_id) select p_song_id, x from unnest(ids) x on conflict do nothing;

  -- Recordings: removals first, so a swap at the recording cap (194) never
  -- briefly counts as one too many.
  select coalesce(array_agg(coalesce((r->>'artist_id')::uuid, public.lookup_or_create_named('artists', r->>'name')) order by ord), '{}')
    into ids
    from jsonb_array_elements(coalesce(p->'recordings', '[]')) with ordinality as t(r, ord);
  delete from public.song_recording_artists where song_id = p_song_id and artist_id <> all(array_remove(ids, null));
  for rec in select r from jsonb_array_elements(coalesce(p->'recordings', '[]')) r loop
    artist := ids[pos + 1];
    if artist is not null then
      insert into public.song_recording_artists (song_id, artist_id, year, position, youtube_url, spotify_url)
      values (p_song_id, artist, (rec->>'year')::int, pos, nullif(rec->>'youtube_url', ''), nullif(rec->>'spotify_url', ''))
      on conflict (song_id, artist_id) do update set
        year        = excluded.year,
        position    = excluded.position,
        youtube_url = excluded.youtube_url,
        spotify_url = case when rec ? 'spotify_url' then excluded.spotify_url else song_recording_artists.spotify_url end;
    end if;
    pos := pos + 1;
  end loop;

  -- Productions
  ids := '{}';
  for prod in select r from jsonb_array_elements(coalesce(p->'productions', '[]')) r loop
    prod_year := (prod->>'year')::int;
    if prod->>'id' is not null then
      prod_id := (prod->>'id')::uuid;
      update public.productions set year = prod_year where id = prod_id and year is distinct from prod_year;
    else
      select id into prod_id from public.productions where name = trim(prod->>'name') and year is not distinct from prod_year limit 1;
      if prod_id is null then
        insert into public.productions (name, year) values (trim(prod->>'name'), prod_year) returning id into prod_id;
      end if;
    end if;
    ids := ids || prod_id;
  end loop;
  delete from public.song_productions where song_id = p_song_id and production_id <> all(ids);
  insert into public.song_productions (song_id, production_id) select p_song_id, x from unnest(ids) x where x is not null on conflict do nothing;

  -- Scripture the song itself sets (its words' own sources stay on the text).
  if p ? 'sources' then
    delete from public.song_sources where song_id = p_song_id;
    insert into public.song_sources (song_id, corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation)
    select p_song_id, r->>'corpus', nullif(trim(r->>'book'), ''), (r->>'chapter_start')::int, (r->>'verse_start')::int,
           (r->>'chapter_end')::int, (r->>'verse_end')::int, nullif(trim(r->>'citation'), ''), coalesce(r->>'relation', 'quoted')
    from jsonb_array_elements(p->'sources') r;
  end if;

  set constraints all immediate;
  select slug into result from public.songs where id = p_song_id;
  return result;
end;
$function$;

update public.songs
set year_written = 1850, year_written_precision = 'century', updated_at = now()
where id = '3c491291-0281-4859-ab84-3ca459d4d843' and year_written is null;
