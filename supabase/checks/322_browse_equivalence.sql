-- Equivalence check for migration 322 (ENG-284, D3). Read-only: run it after 322 is
-- applied and before the PR merges, in the SQL editor. It compares browse_songs with
-- browse_songs_v280 and suggest_songs_for_user with suggest_songs_for_user_v276 on the
-- same calls, row for row and in order, and returns one row per call. Every diff_rows
-- must be 0. Its only output is labels and counts: no member data.
--
-- The functions it creates are in pg_temp, so they vanish when the session ends. The
-- member it acts as is set for its own transaction only, so an error or a timeout can't
-- leave the session acting as that member. It takes about 30 s on the production copy;
-- the SQL editor's 2-minute limit is raised for this session and put back at the end.

set statement_timeout = '10min';

create or replace function pg_temp.eq(p_label text, p_old text, p_new text, p_args text)
returns table(label text, old_rows bigint, new_rows bigint, diff_rows bigint)
language plpgsql as $$
begin
  label := p_label;
  execute format(
    'select (select count(*) from %1$s(%3$s)),
            (select count(*) from %2$s(%3$s)),
            (select count(*) from (
               (select * from %1$s(%3$s) with ordinality except all select * from %2$s(%3$s) with ordinality)
               union all
               (select * from %2$s(%3$s) with ordinality except all select * from %1$s(%3$s) with ordinality)) d)',
    p_old, p_new, p_args)
  into old_rows, new_rows, diff_rows;
  return next;
end $$;

create or replace function pg_temp.as_member(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    coalesce(json_build_object('sub', p_user, 'role', 'authenticated')::text, ''), true);
$$;

create or replace function pg_temp.run()
returns table(label text, old_rows bigint, new_rows bigint, diff_rows bigint)
language plpgsql as $$
declare
  b_old constant text := 'public.browse_songs_v280';
  b_new constant text := 'public.browse_songs';
  s_old constant text := 'public.suggest_songs_for_user_v276';
  s_new constant text := 'public.suggest_songs_for_user';
  c record;
  u record;
  n int := 0;
  songs int := (select count(*) from public.songs);
  top_tag constant text := '(select array_agg(g) from (select g from public.song_search_index, unnest(%s) g group by g order by count(*) desc, g limit %s) x)';
  kinds constant text[] := array['genres', 'languages', 'themes', 'cultures', 'forms', 'occasions', 'communities'];
  k text;
begin
  perform pg_temp.as_member(null);

  -- The whole catalogue, page by page, in every sort (as the native Songs tab loads it).
  for c in select s, o from unnest(array['popularity', 'title_asc', 'title_desc', 'xyz']) s,
                             generate_series(0, songs, 200) o loop
    return query select * from pg_temp.eq(format('all %s offset %s', c.s, c.o), b_old, b_new,
      format('p_sort => %L, p_offset => %s, p_limit => 200', c.s, c.o));
  end loop;

  return query select * from pg_temp.eq('defaults', b_old, b_new, '');
  return query select * from pg_temp.eq('limit 0', b_old, b_new, 'p_limit => 0');
  return query select * from pg_temp.eq('limit 500 is capped', b_old, b_new, 'p_limit => 500');
  return query select * from pg_temp.eq('negative offset', b_old, b_new, 'p_offset => -5, p_limit => 50');

  -- Song id lists (browse pages): a slice, duplicates plus a missing id, and empty.
  return query select * from pg_temp.eq('song ids slice', b_old, b_new,
    'p_song_ids => (select array_agg(id) from (select id from public.songs order by id limit 700) x), p_limit => 200');
  return query select * from pg_temp.eq('song ids slice page 2', b_old, b_new,
    'p_song_ids => (select array_agg(id) from (select id from public.songs order by id limit 700) x), p_offset => 200, p_limit => 200');
  return query select * from pg_temp.eq('song ids duplicates and missing', b_old, b_new,
    'p_song_ids => (select array_agg(id) || array_agg(id) || gen_random_uuid() from (select id from public.songs order by id desc limit 50) x), p_limit => 200');
  return query select * from pg_temp.eq('song ids empty', b_old, b_new, 'p_song_ids => ''{}''::uuid[]');

  -- Each tag filter: the most used tag, then the top three together.
  foreach k in array kinds loop
    return query select * from pg_temp.eq(format('%s top 1', k), b_old, b_new,
      format('p_%s => %s, p_limit => 200', k, format(top_tag, k, 1)));
    return query select * from pg_temp.eq(format('%s top 3 by title', k), b_old, b_new,
      format('p_%s => %s, p_sort => ''title_asc'', p_limit => 200', k, format(top_tag, k, 3)));
  end loop;
  return query select * from pg_temp.eq('genres empty array', b_old, b_new, 'p_genres => ''{}''::text[]');

  -- Keys.
  return query select * from pg_temp.eq('vibe', b_old, b_new,
    'p_vibe => (select vibe from public.songs where vibe is not null group by 1 order by count(*) desc, 1 limit 1), p_limit => 200');
  return query select * from pg_temp.eq('vibes any case', b_old, b_new,
    'p_vibes => (select array_agg(upper(vibe)) from (select vibe from public.songs where vibe is not null group by 1 order by count(*) desc, 1 limit 2) x), p_limit => 200');
  return query select * from pg_temp.eq('meter', b_old, b_new,
    'p_meter => (select meter from public.songs where meter is not null group by 1 order by count(*) desc, 1 limit 1), p_limit => 200');
  return query select * from pg_temp.eq('meters any case', b_old, b_new,
    'p_meters => (select array_agg(upper(meter)) from (select meter from public.songs where meter is not null group by 1 order by count(*) desc, 1 limit 2) x), p_limit => 200');
  return query select * from pg_temp.eq('tonality', b_old, b_new,
    'p_tonality => (select t from public.songs, regexp_split_to_table(tonality, '',\s*'') t where tonality is not null group by 1 order by count(*) desc, 1 limit 1), p_limit => 200');
  return query select * from pg_temp.eq('tonalities any case', b_old, b_new,
    'p_tonalities => (select array_agg(lower(t)) from (select t from public.songs, regexp_split_to_table(tonality, '',\s*'') t where tonality is not null group by 1 order by count(*) desc, 1 limit 3) x), p_limit => 200');

  -- Years.
  return query select * from pg_temp.eq('year min', b_old, b_new, 'p_year_min => 1950, p_limit => 200');
  return query select * from pg_temp.eq('year max', b_old, b_new, 'p_year_max => 1800, p_limit => 200');
  return query select * from pg_temp.eq('year range', b_old, b_new, 'p_year_min => 1900, p_year_max => 1999, p_limit => 200');

  -- People.
  return query select * from pg_temp.eq('artists', b_old, b_new,
    'p_artists => (select array_agg(upper(name)) from (select a.name from public.song_recording_artists r join public.artists a on a.id = r.artist_id group by 1 order by count(*) desc, 1 limit 2) x), p_limit => 200');
  return query select * from pg_temp.eq('composers', b_old, b_new,
    'p_composers => (select array_agg(lower(name)) from (select p.name from public.song_composers c join public.people p on p.id = c.person_id group by 1 order by count(*) desc, 1 limit 2) x), p_limit => 200');
  return query select * from pg_temp.eq('lyricists', b_old, b_new,
    'p_lyricists => (select array_agg(name) from (select p.name from public.song_lyricists l join public.people p on p.id = l.person_id group by 1 order by count(*) desc, 1 limit 2) x), p_limit => 200');

  -- Combined.
  return query select * from pg_temp.eq('genre + language + years by title desc', b_old, b_new,
    format('p_genres => %s, p_languages => %s, p_year_min => 1900, p_sort => ''title_desc'', p_limit => 200',
      format(top_tag, 'genres', 5), format(top_tag, 'languages', 2)));

  -- Members: the three with the most songs, and one with none.
  for u in (select us.user_id, row_number() over (order by count(*) desc, us.user_id) as r
            from public.user_songs us group by us.user_id order by count(*) desc, us.user_id limit 3)
           union all select gen_random_uuid(), 4 loop
    perform pg_temp.as_member(u.user_id);
    n := u.r;
    return query select * from pg_temp.eq(format('member %s exclude mine', n), b_old, b_new, 'p_exclude_mine => true, p_limit => 200');
    foreach k in array array['mine', 'not_mine', 'lead', 'learn', 'support'] loop
      return query select * from pg_temp.eq(format('member %s repertoire %s', n, k), b_old, b_new,
        format('p_repertoire => %L, p_limit => 200', k));
    end loop;
    return query select * from pg_temp.eq(format('member %s suggestions', n), s_old, s_new, format('%L::uuid', u.user_id));
    return query select * from pg_temp.eq(format('member %s suggestions page 2', n), s_old, s_new, format('%L::uuid, 20, 20', u.user_id));
    return query select * from pg_temp.eq(format('member %s suggestions 200', n), s_old, s_new, format('%L::uuid, 200', u.user_id));
    return query select * from pg_temp.eq(format('member %s suggestions for someone else', n), s_old, s_new, 'gen_random_uuid()');
  end loop;
  perform pg_temp.as_member(null);
end $$;

select * from pg_temp.run();

reset statement_timeout;
