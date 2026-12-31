-- What the page refresh needs from the change log (ENG-284, B4).
--
-- Catalogue pages stay cached until catalogue_changes (migration 321) says their content
-- changed, or for a week, so the log has to hold every change a page shows and nothing else.
--
-- 1. catalogue_changes.refreshed_at: when the pages were last refreshed for this change. Null
--    is still to do. A failed refresh leaves it null, so the next run picks it up again. It is
--    kept per row, not as "the last id handled", because a slow transaction can commit a
--    lower id after a higher one was read. refreshed_build: which deploy refreshed them, as the
--    time its build began. A deploy whose build began before a change refreshes it again, because
--    its ready-made pages may hold the old content.
-- 2. catalogue_changes.song_pages_only: only the songs' own pages show this change, so the
--    list pages keep their cached copy.
-- 3. catalogue_rows_changed:
--    - ignores the hourly YouTube job recording that it checked a link (youtube_checked_at,
--      youtube_ok); a new link is logged for the song's page only
--    - logs a song that has finished filling itself in, for its own page only
--    - also logs songs whose own page shows the change though their search index row doesn't:
--      a tune's composer renamed, a tag (or one above it, which a page names too) renamed or
--      readdressed, and the songs that linked a deleted or moved song
--    - logs a change that reaches no song (a text, a tag's description) with an empty
--      song_ids: only the list pages show it
-- 4. Triggers on the seven tables pages read but the log missed: text_versions, text_sources,
--    text_credits, tune_credits, song_sources, artist_members and prayers. None of them feeds
--    song_search_index, so they log without rebuilding it. The same for a new tag, person,
--    artist, show, tune or text, and a deleted tag.
--
-- Safe with the code already live: nothing reads these columns until B4 deploys.
--
-- Undo: a migration that drops the triggers in 4 and the three columns, and puts back
-- log_catalogue_change and catalogue_rows_changed as in migration 321.

alter table public.catalogue_changes
  add column refreshed_at timestamptz,
  add column refreshed_build text,
  add column song_pages_only boolean not null default false;

-- The deploy that starts reading the log also starts with no cached pages.
update public.catalogue_changes set refreshed_at = now();

create index catalogue_changes_to_refresh_idx on public.catalogue_changes (id) where refreshed_at is null;

drop function public.log_catalogue_change(uuid[], text);

create function public.log_catalogue_change(p_song_ids uuid[], p_source text, p_song_pages_only boolean default false)
returns void
language sql
security definer
set search_path to 'public'
as $$
  delete from public.catalogue_changes where changed_at < now() - interval '30 days';
  insert into public.catalogue_changes (song_ids, source, song_pages_only)
  values (p_song_ids, coalesce(p_source, 'manual'), p_song_pages_only);
$$;

revoke execute on function public.log_catalogue_change(uuid[], text, boolean) from public, anon, authenticated;

-- As in migration 321, with the changes in 3 above. TG_ARGV[2] = 'log_only' marks a table
-- the search index doesn't use.
create or replace function public.catalogue_rows_changed()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  col  text := TG_ARGV[0];
  kind text := TG_ARGV[1];
  rebuild boolean := TG_NARGS < 3;
  -- Columns no page shows, and columns only the song's own page shows.
  ignored text[] := case TG_TABLE_NAME
    when 'songs' then array['updated_at', 'enrichment_started_at', 'enrichment_proposal', 'chord_chart_pending', 'first_line_searched_at']
    when 'song_recording_artists' then array['youtube_checked_at', 'youtube_ok']
    else '{}'::text[] end;
  own_page text[] := case TG_TABLE_NAME
    when 'songs' then array['enrichment_finished_at']
    when 'song_recording_artists' then array['youtube_url']
    else '{}'::text[] end;
  keys uuid[] := '{}';
  songs uuid[];
  -- Songs whose own page shows the change but whose index row doesn't.
  also uuid[] := '{}';
begin
  if coalesce(current_setting('singjam.catalogue_index_deferred', true), '') = 'on' then
    return null;
  end if;

  -- A statement that touched no row, or changed nothing a page shows, needs no log entry.
  if TG_OP = 'INSERT' then
    if not exists (select 1 from new_rows) then return null; end if;
  elsif TG_OP = 'DELETE' then
    if not exists (select 1 from old_rows) then return null; end if;
  else
    if not exists (select to_jsonb(n) - ignored from new_rows n except all select to_jsonb(o) - ignored from old_rows o) then
      return null;
    end if;
    if cardinality(own_page) > 0 and not exists (
      select to_jsonb(n) - ignored - own_page from new_rows n except all select to_jsonb(o) - ignored - own_page from old_rows o
    ) then
      songs := array(
        select distinct (c.r ->> col)::uuid
        from (select to_jsonb(n) - ignored as r from new_rows n except all select to_jsonb(o) - ignored from old_rows o) c
      );
      perform public.log_catalogue_change(songs, TG_TABLE_NAME, true);
      return null;
    end if;
  end if;

  if kind = 'tag' and TG_OP <> 'UPDATE' then
    null;
  elsif kind = 'tag' then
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
    when 'prayer'     then array(select song_id from public.song_sources where prayer_id = any(keys)
                                 union select s.id from public.songs s join public.text_sources x on x.text_id = s.text_id where x.prayer_id = any(keys))
    when 'tag'        then array(select distinct song_id from public.song_tags where tag_id = any(keys))
    when 'tag_relation' then array(select song_id from public.song_tags where tag_id = any(keys)
                                   union select s.id from public.songs s join public.tune_tags tt on tt.tune_id = s.tune_id where tt.tag_id = any(keys)
                                   union select s.id from public.songs s join public.text_tags xt on xt.text_id = s.text_id where xt.tag_id = any(keys))
  end;

  if kind = 'person' then
    also := array(select s.id from public.tune_credits c join public.songs s on s.tune_id = c.tune_id where c.person_id = any(keys));
  elsif kind = 'tag' then
    -- A page links a tag by its slug, and names the tags above its own ("Maqam: Hicaz").
    if TG_OP = 'UPDATE' then
      with recursive below(tag_id) as (
        select n.id from new_rows n join old_rows o on o.id = n.id
        where (n.name, n.type, n.slug) is distinct from (o.name, o.type, o.slug)
        union
        select r.tag_id from public.tag_relations r join below b on r.related_tag_id = b.tag_id and r.kind = 'parent'
      )
      select array_agg(x.song_id) into also from (
        select st.song_id from public.song_tags st join below b on b.tag_id = st.tag_id
        union
        select s.id from public.tune_tags tt join below b on b.tag_id = tt.tag_id join public.songs s on s.tune_id = tt.tune_id
      ) x;
    end if;
  elsif TG_TABLE_NAME = 'songs' and TG_OP = 'DELETE' then
    -- Songs sharing a text or tune link each other. These still link the deleted song.
    also := array(select s.id from public.songs s join old_rows o on s.text_id = o.text_id
                  union select s.id from public.songs s join old_rows o on s.tune_id = o.tune_id);
  elsif TG_TABLE_NAME = 'songs' and TG_OP = 'UPDATE' then
    also := array(select s.id from old_rows o join new_rows n on n.id = o.id join public.songs s on s.text_id = o.text_id where n.text_id is distinct from o.text_id
                  union select s.id from old_rows o join new_rows n on n.id = o.id join public.songs s on s.tune_id = o.tune_id where n.tune_id is distinct from o.tune_id);
  end if;

  if rebuild and cardinality(songs) > 0 then
    perform public.refresh_song_search_index(songs);
  end if;
  perform public.log_catalogue_change(array(select unnest(songs) union select unnest(also)), TG_TABLE_NAME);
  return null;
end;
$$;

revoke execute on function public.catalogue_rows_changed() from public, anon, authenticated;

do $$
declare
  t record;
  ev text;
begin
  for t in
    select * from (values
      ('text_versions',  'text_id',  'text'),
      ('text_sources',   'text_id',  'text'),
      ('text_credits',   'text_id',  'text'),
      ('tune_credits',   'tune_id',  'tune'),
      ('song_sources',   'song_id',  'song'),
      ('artist_members', 'group_id', 'artist'),
      ('prayers',        'id',       'prayer')
    ) v(tbl, col, kind)
  loop
    foreach ev in array array['insert', 'update', 'delete'] loop
      execute format(
        'create trigger %I after %s on public.%I referencing %s for each statement execute function public.catalogue_rows_changed(%L, %L, %L)',
        t.tbl || '_catalogue_change_' || ev, ev, t.tbl,
        case ev when 'insert' then 'new table as new_rows'
                when 'update' then 'old table as old_rows new table as new_rows'
                else 'old table as old_rows' end,
        t.col, t.kind, 'log_only');
    end loop;
  end loop;

  -- Migration 321 skips these events because no song can use the row yet. An address opened
  -- before the row existed, or a deleted tag's page, is still cached.
  for t in
    select * from (values
      ('tags', 'tag'), ('people', 'person'), ('artists', 'artist'), ('productions', 'production'), ('tunes', 'tune'), ('texts', 'text')
    ) v(tbl, kind)
  loop
    execute format(
      'create trigger %I after insert on public.%I referencing new table as new_rows for each statement execute function public.catalogue_rows_changed(%L, %L, %L)',
      t.tbl || '_catalogue_change_insert', t.tbl, 'id', t.kind, 'log_only');
  end loop;
  create trigger tags_catalogue_change_delete after delete on public.tags referencing old table as old_rows
    for each statement execute function public.catalogue_rows_changed('id', 'tag', 'log_only');
end;
$$;
