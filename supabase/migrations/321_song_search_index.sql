-- Song search index (ENG-284, Stack D, D2). Additive only: nothing reads it yet (D3 does).
--
-- browse_songs works out every song's tags, years and popularity on every call: it is the
-- app's most expensive query by total time, and suggest_songs_for_user spills to temp
-- files doing the same over every song. song_search_index keeps one precomputed row per
-- song, rebuilt only when the catalogue changes.
--
-- 1. song_search_index: per song, the seven tag arrays exactly as song_tag_arrays gives
--    them, tag_ids (tags on the song, its tune and its text plus every tag above them, as
--    tag_song_pairs counts them), keys, year span (song_years), popularity and search text.
--    RLS with no policies: anon and members read it only through RPCs.
-- 2. catalogue_changes: a log of what changed and when, for the hourly page refresh (B4).
--    service_role only. Edits to bookkeeping columns pages don't show (enrichment timing,
--    pending flags, updated_at) and statements that change nothing aren't logged. Entries
--    older than 30 days are pruned as new ones arrive.
-- 3. mark_catalogue_changed(song_ids, source): rebuilds those rows (null = every song) and
--    logs the change. service_role only. Every catalogue batch migration numbered 323 or
--    later ends with
--      select public.mark_catalogue_changed(null, '<migration name>');
--    Batches numbered below 321 leave it out: on a fresh replay they run before this
--    function exists, 321's own rebuild below covers them, and in production the triggers
--    rebuild their songs as they're applied.
-- 4. Triggers keep the index current whatever writes the catalogue (editors write straight
--    to the tables from many places): after each statement on a catalogue table they
--    rebuild only the songs it touched and log it. A batch migration can skip them with
--      set local singjam.catalogue_index_deferred = on;
--    as long as it ends with the call above. On user_songs a lighter trigger recounts
--    popularity for the songs a statement touched.
-- 5. Every rebuild and recount first takes a lock per song (lock_song_search_rows), held
--    until its transaction ends. Two transactions changing the same song then take turns,
--    and the second reads the first's committed change instead of overwriting it with an
--    older count.
--
-- Undo: a migration that drops the triggers, their functions, mark_catalogue_changed,
-- refresh_song_search_index, lock_song_search_rows, catalogue_changes and
-- song_search_index.

create table public.song_search_index (
  song_id      uuid primary key references public.songs(id) on delete cascade,
  title        text not null,
  vibe         text,
  tonality     text,
  meter        text,
  genres       text[] not null default '{}',
  languages    text[] not null default '{}',
  themes       text[] not null default '{}',
  cultures     text[] not null default '{}',
  forms        text[] not null default '{}',
  occasions    text[] not null default '{}',
  communities  text[] not null default '{}',
  tag_ids      uuid[] not null default '{}',
  tonalities   text[] not null default '{}',
  span         int4range,
  popularity   bigint not null default 0,
  search_text  text not null default '',
  refreshed_at timestamptz not null default now()
);

create index song_search_index_genres_idx      on public.song_search_index using gin (genres);
create index song_search_index_languages_idx   on public.song_search_index using gin (languages);
create index song_search_index_themes_idx      on public.song_search_index using gin (themes);
create index song_search_index_cultures_idx    on public.song_search_index using gin (cultures);
create index song_search_index_forms_idx       on public.song_search_index using gin (forms);
create index song_search_index_occasions_idx   on public.song_search_index using gin (occasions);
create index song_search_index_communities_idx on public.song_search_index using gin (communities);
create index song_search_index_tag_ids_idx     on public.song_search_index using gin (tag_ids);
create index song_search_index_tonalities_idx  on public.song_search_index using gin (tonalities);
create index song_search_index_span_idx        on public.song_search_index using gist (span);
create index song_search_index_search_idx      on public.song_search_index using gin (search_text gin_trgm_ops);
create index song_search_index_popularity_idx  on public.song_search_index (popularity desc, title, song_id);
create index song_search_index_title_idx       on public.song_search_index (title, song_id);

alter table public.song_search_index enable row level security;
grant select on public.song_search_index to anon;
grant select on public.song_search_index to authenticated;
grant select, insert, update, delete on public.song_search_index to service_role;
select public.block_connector_writes('public.song_search_index');

create table public.catalogue_changes (
  id         bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  song_ids   uuid[],
  source     text not null
);
create index catalogue_changes_changed_at_idx on public.catalogue_changes (changed_at);

alter table public.catalogue_changes enable row level security;
revoke all on public.catalogue_changes from anon, authenticated;
grant select on public.catalogue_changes to anon;
grant select on public.catalogue_changes to authenticated;
grant select, insert, update, delete on public.catalogue_changes to service_role;
select public.block_connector_writes('public.catalogue_changes');

-- Takes, until the transaction ends, the lock on each of these songs' index rows (null or
-- many songs: one lock on the whole index, key (321, 0); a song's own lock is (322, hash),
-- so the two never share a key). Every rebuild and popularity recount takes it
-- before reading, so concurrent writers to one song wait for each other and the second
-- recomputes from the first's committed data. Per-song locks are taken in a fixed order,
-- under a shared lock on the whole index that a full rebuild takes exclusively.
create or replace function public.lock_song_search_rows(p_song_ids uuid[])
returns void
language plpgsql
set search_path to 'public'
as $$
begin
  if p_song_ids is null or cardinality(p_song_ids) > 200 then
    perform pg_advisory_xact_lock(321, 0);
  else
    perform pg_advisory_xact_lock_shared(321, 0);
    perform pg_advisory_xact_lock(322, k)
    from (select distinct hashtext(id::text) as k from unnest(p_song_ids) id where id is not null order by 1) x;
  end if;
end;
$$;

revoke execute on function public.lock_song_search_rows(uuid[]) from public, anon, authenticated;

-- Rebuilds the index rows for these songs (null = every song), from the same helpers
-- browse_songs uses, so the index can't disagree with them. Removes rows of songs that
-- no longer exist. Internal: called by mark_catalogue_changed and the triggers.
create or replace function public.refresh_song_search_index(p_song_ids uuid[] default null)
returns integer
language plpgsql
security definer
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
declare
  n integer;
begin
  if p_song_ids is not null and cardinality(p_song_ids) = 0 then
    return 0;
  end if;

  perform public.lock_song_search_rows(p_song_ids);

  delete from public.song_search_index i
  where (p_song_ids is null or i.song_id = any(p_song_ids))
    and not exists (select 1 from public.songs s where s.id = i.song_id);

  with recursive ids as (
    select s.id from public.songs s
    where p_song_ids is null or s.id = any(p_song_ids)
  ),
  direct(song_id, tag_id) as (
    select st.song_id, st.tag_id from ids join public.song_tags st on st.song_id = ids.id
    union
    select s.id, tt.tag_id from ids join public.songs s on s.id = ids.id join public.tune_tags tt on tt.tune_id = s.tune_id
    union
    select s.id, xt.tag_id from ids join public.songs s on s.id = ids.id join public.text_tags xt on xt.text_id = s.text_id
  ),
  expanded(song_id, tag_id) as (
    select song_id, tag_id from direct
    union
    select e.song_id, r.related_tag_id
    from expanded e join public.tag_relations r on r.tag_id = e.tag_id and r.kind = 'parent'
  ),
  tag_sets as (
    select song_id, array_agg(tag_id order by tag_id) as tag_ids from expanded group by song_id
  ),
  words as (
    select w.song_id, string_agg(w.t, ' ') as t
    from (
      select sat.song_id, sat.title as t from ids join public.song_alternate_titles sat on sat.song_id = ids.id
      union all
      select sc.song_id, p.name from ids join public.song_composers sc on sc.song_id = ids.id join public.people p on p.id = sc.person_id
      union all
      select sl.song_id, p.name from ids join public.song_lyricists sl on sl.song_id = ids.id join public.people p on p.id = sl.person_id
      union all
      select ra.song_id, a.name from ids join public.song_recording_artists ra on ra.song_id = ids.id join public.artists a on a.id = ra.artist_id
      union all
      select sp.song_id, pr.name from ids join public.song_productions sp on sp.song_id = ids.id join public.productions pr on pr.id = sp.production_id
      union all
      select s.id, tu.name from ids join public.songs s on s.id = ids.id join public.tunes tu on tu.id = s.tune_id
      union all
      select s.id, tt.title from ids join public.songs s on s.id = ids.id join public.text_titles tt on tt.text_id = s.text_id
    ) w
    where w.t is not null
    group by w.song_id
  ),
  pop as (
    select us.song_id, count(*) as n from ids join public.user_songs us on us.song_id = ids.id group by us.song_id
  ),
  list as (
    select array_agg(id) as a from ids
  )
  insert into public.song_search_index as i (
    song_id, title, vibe, tonality, meter,
    genres, languages, themes, cultures, forms, occasions, communities,
    tag_ids, tonalities, span, popularity, search_text, refreshed_at
  )
  select
    s.id, s.title, s.vibe, s.tonality, s.meter,
    t.genres, t.languages, t.themes, t.cultures, t.forms, t.occasions, t.communities,
    coalesce(ts.tag_ids, '{}'),
    coalesce((select array_agg(distinct lower(k)) from unnest(regexp_split_to_array(coalesce(s.tonality, ''), ',\s*')) k where k <> ''), '{}'),
    y.span,
    coalesce(pop.n, 0),
    lower(concat_ws(' ', s.title, s.first_line, s.hook, s.display_artist, w.t)),
    now()
  from public.songs s
  join public.song_tag_arrays((select a from list)) t on t.song_id = s.id
  join public.song_years((select a from list)) y on y.song_id = s.id
  left join tag_sets ts on ts.song_id = s.id
  left join words w on w.song_id = s.id
  left join pop on pop.song_id = s.id
  where p_song_ids is null or s.id = any(p_song_ids)
  on conflict (song_id) do update set
    title = excluded.title, vibe = excluded.vibe, tonality = excluded.tonality, meter = excluded.meter,
    genres = excluded.genres, languages = excluded.languages, themes = excluded.themes,
    cultures = excluded.cultures, forms = excluded.forms, occasions = excluded.occasions,
    communities = excluded.communities, tag_ids = excluded.tag_ids, tonalities = excluded.tonalities,
    span = excluded.span, popularity = excluded.popularity, search_text = excluded.search_text,
    refreshed_at = excluded.refreshed_at
  -- Rows that haven't changed aren't rewritten, so a full rebuild after a batch only
  -- writes the songs the batch touched.
  where (i.title, i.vibe, i.tonality, i.meter, i.genres, i.languages, i.themes, i.cultures, i.forms,
         i.occasions, i.communities, i.tag_ids, i.tonalities, i.span, i.popularity, i.search_text)
    is distinct from
        (excluded.title, excluded.vibe, excluded.tonality, excluded.meter, excluded.genres, excluded.languages,
         excluded.themes, excluded.cultures, excluded.forms, excluded.occasions, excluded.communities,
         excluded.tag_ids, excluded.tonalities, excluded.span, excluded.popularity, excluded.search_text);

  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.refresh_song_search_index(uuid[]) from public, anon, authenticated;

-- Records a change (null = every song) and drops entries older than 30 days. Internal.
create or replace function public.log_catalogue_change(p_song_ids uuid[], p_source text)
returns void
language sql
security definer
set search_path to 'public'
as $$
  delete from public.catalogue_changes where changed_at < now() - interval '30 days';
  insert into public.catalogue_changes (song_ids, source) values (p_song_ids, coalesce(p_source, 'manual'));
$$;

revoke execute on function public.log_catalogue_change(uuid[], text) from public, anon, authenticated;

-- The catalogue changed: rebuild these songs' index rows (null = every song) and log it.
-- Ends every catalogue batch migration numbered 323 on; service_role only.
create or replace function public.mark_catalogue_changed(p_song_ids uuid[] default null, p_source text default 'manual')
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  n integer;
begin
  n := public.refresh_song_search_index(p_song_ids);
  perform public.log_catalogue_change(p_song_ids, p_source);
  return n;
end;
$$;

revoke execute on function public.mark_catalogue_changed(uuid[], text) from public, anon, authenticated;
grant execute on function public.mark_catalogue_changed(uuid[], text) to service_role;

-- After each statement on a catalogue table: which songs it touched, from its old and new
-- rows. TG_ARGV[0] is the column that names them, TG_ARGV[1] what that column points at
-- (song, tune, text, person, artist, production, tag or tag_relation).
create or replace function public.catalogue_rows_changed()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  col  text := TG_ARGV[0];
  kind text := TG_ARGV[1];
  keys uuid[] := '{}';
  songs uuid[];
begin
  if coalesce(current_setting('singjam.catalogue_index_deferred', true), '') = 'on' then
    return null;
  end if;

  -- An update that changes nothing, or (on songs) only bookkeeping columns that neither
  -- the index nor the pages use, needs no rebuild and no log entry.
  if TG_OP = 'UPDATE' and TG_TABLE_NAME = 'songs' then
    if not exists (
      select 1 from new_rows n join old_rows o on o.id = n.id
      where (to_jsonb(n) - array['updated_at', 'enrichment_started_at', 'enrichment_finished_at',
                                 'enrichment_proposal', 'chord_chart_pending', 'first_line_searched_at'])
            is distinct from
            (to_jsonb(o) - array['updated_at', 'enrichment_started_at', 'enrichment_finished_at',
                                 'enrichment_proposal', 'chord_chart_pending', 'first_line_searched_at'])
    ) then
      return null;
    end if;
  elsif TG_OP = 'UPDATE' then
    if not exists (select to_jsonb(n) from new_rows n except all select to_jsonb(o) from old_rows o) then
      return null;
    end if;
  end if;

  if kind = 'tag' then
    -- Only a tag's name and type reach the index (the tag arrays), and only through songs
    -- that carry it directly. A deleted tag's links cascade and their own triggers run.
    keys := array(select n.id from new_rows n join old_rows o on o.id = n.id
                  where (n.name, n.type) is distinct from (o.name, o.type));
  elsif kind = 'tag_relation' then
    -- A parent link changes tag_ids for songs carrying the child tag or anything below it.
    if TG_OP in ('INSERT', 'UPDATE') then
      keys := keys || array(select (to_jsonb(n) ->> col)::uuid from new_rows n where to_jsonb(n) ->> 'kind' = 'parent');
    end if;
    if TG_OP in ('UPDATE', 'DELETE') then
      keys := keys || array(select (to_jsonb(o) ->> col)::uuid from old_rows o where to_jsonb(o) ->> 'kind' = 'parent');
    end if;
    with recursive below(tag_id) as (
      select unnest(keys)
      union
      select r.tag_id from public.tag_relations r join below b on r.related_tag_id = b.tag_id and r.kind = 'parent'
    )
    select array_agg(tag_id) into keys from below;
  else
    if TG_OP in ('INSERT', 'UPDATE') then
      keys := keys || array(select (to_jsonb(n) ->> col)::uuid from new_rows n);
    end if;
    if TG_OP in ('UPDATE', 'DELETE') then
      keys := keys || array(select (to_jsonb(o) ->> col)::uuid from old_rows o);
    end if;
  end if;
  keys := coalesce(keys, '{}');

  songs := case kind
    when 'song'       then array(select distinct k from unnest(keys) k where k is not null)
    when 'tune'       then array(select s.id from public.songs s where s.tune_id = any(keys))
    when 'text'       then array(select s.id from public.songs s where s.text_id = any(keys))
    when 'person'     then array(select song_id from public.song_composers where person_id = any(keys)
                                 union select song_id from public.song_lyricists where person_id = any(keys))
    when 'artist'     then array(select distinct song_id from public.song_recording_artists where artist_id = any(keys))
    when 'production' then array(select distinct song_id from public.song_productions where production_id = any(keys))
    when 'tag'        then array(select distinct song_id from public.song_tags where tag_id = any(keys))
    when 'tag_relation' then array(select song_id from public.song_tags where tag_id = any(keys)
                                   union select s.id from public.songs s join public.tune_tags tt on tt.tune_id = s.tune_id where tt.tag_id = any(keys)
                                   union select s.id from public.songs s join public.text_tags xt on xt.text_id = s.text_id where xt.tag_id = any(keys))
  end;

  if cardinality(songs) > 0 then
    perform public.refresh_song_search_index(songs);
    perform public.log_catalogue_change(songs, TG_TABLE_NAME);
  end if;
  return null;
end;
$$;

revoke execute on function public.catalogue_rows_changed() from public, anon, authenticated;

-- Three triggers per table (insert, update, delete): a trigger with transition tables
-- takes one event.
do $$
declare
  t record;
  ev text;
begin
  for t in
    select * from (values
      ('songs',                  'id',            'song'),
      ('song_tags',              'song_id',       'song'),
      ('song_composers',         'song_id',       'song'),
      ('song_lyricists',         'song_id',       'song'),
      ('song_recording_artists', 'song_id',       'song'),
      ('song_productions',       'song_id',       'song'),
      ('song_alternate_titles',  'song_id',       'song'),
      ('tunes',                  'id',            'tune'),
      ('tune_tags',              'tune_id',       'tune'),
      ('texts',                  'id',            'text'),
      ('text_tags',              'text_id',       'text'),
      ('text_titles',            'text_id',       'text'),
      ('people',                 'id',            'person'),
      ('artists',                'id',            'artist'),
      ('productions',            'id',            'production'),
      ('tags',                   'id',            'tag'),
      ('tag_relations',          'tag_id',        'tag_relation')
    ) v(tbl, col, kind)
  loop
    foreach ev in array array['insert', 'update', 'delete'] loop
      -- A new tag, person, artist, show, tune or text is on no song yet: its links' own
      -- triggers rebuild the songs once they're added. A deleted tag's links cascade.
      continue when ev = 'insert' and t.tbl in ('tags', 'people', 'artists', 'productions', 'tunes', 'texts');
      continue when ev = 'delete' and t.tbl = 'tags';
      execute format(
        'create trigger %I after %s on public.%I referencing %s for each statement execute function public.catalogue_rows_changed(%L, %L)',
        t.tbl || '_search_index_' || ev, ev, t.tbl,
        case ev when 'insert' then 'new table as new_rows'
                when 'update' then 'old table as old_rows new table as new_rows'
                else 'old table as old_rows' end,
        t.col, t.kind);
    end loop;
  end loop;
end;
$$;

-- Popularity: how many members know a song, recounted for the songs a statement touched.
create or replace function public.user_songs_popularity_changed()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  songs uuid[] := '{}';
begin
  if TG_OP in ('INSERT', 'UPDATE') then
    songs := songs || array(select n.song_id from new_rows n);
  end if;
  if TG_OP in ('UPDATE', 'DELETE') then
    songs := songs || array(select o.song_id from old_rows o);
  end if;
  songs := array(select distinct x from unnest(songs) x);
  perform public.lock_song_search_rows(songs);
  update public.song_search_index i
  set popularity = (select count(*) from public.user_songs us where us.song_id = i.song_id)
  where i.song_id = any(songs);
  return null;
end;
$$;

revoke execute on function public.user_songs_popularity_changed() from public, anon, authenticated;

create trigger user_songs_popularity_insert after insert on public.user_songs
  referencing new table as new_rows for each statement execute function public.user_songs_popularity_changed();
create trigger user_songs_popularity_update after update on public.user_songs
  referencing old table as old_rows new table as new_rows for each statement execute function public.user_songs_popularity_changed();
create trigger user_songs_popularity_delete after delete on public.user_songs
  referencing old table as old_rows for each statement execute function public.user_songs_popularity_changed();

select public.mark_catalogue_changed(null, '321_song_search_index');
analyze public.song_search_index;
