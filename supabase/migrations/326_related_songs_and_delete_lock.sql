-- Three fixes to related songs and song deletes. No table or data changes, and safe with the
-- code already live.
--
-- 1. song_popularity: how many members know each of these songs, from song_search_index.
--    song_melodies counted user_songs as the caller, and visitors can't read that table, so
--    every count was 0 and visitors (and saved song pages, which are built as a visitor) got
--    related songs in alphabetical order instead of best known first. It returns only the
--    count, which browse_songs already gives everyone.
-- 2. song_melodies: songs on the same tune list each other when neither has a text. Two empty
--    text_ids used to count as the same text. Otherwise as in migration 323.
-- 3. Deleting a song takes the search index lock before it locks any row. It used to remove the
--    song's index row first and then wait for a full rebuild that was waiting for that row, so
--    Postgres cancelled one of them ("deadlock detected"). Now the delete waits its turn.
--
-- Undo: a migration that drops the trigger, lock_index_before_song_delete and song_popularity,
-- after putting back song_melodies as in migration 323.

create function public.song_popularity(p_song_ids uuid[])
returns table (song_id uuid, popularity bigint)
language sql stable security definer
set search_path to 'public'
as $$
  select i.song_id, i.popularity from public.song_search_index i where i.song_id = any(p_song_ids);
$$;

create or replace function public.song_melodies(p_song_id uuid)
returns jsonb
language sql stable
set search_path to 'public'
as $$
  with cur as (
    select s.id, s.text_id, s.tune_id, coalesce(tu.fixed_melody, true) as fixed
    from public.songs s left join public.tunes tu on tu.id = s.tune_id
    where s.id = p_song_id
  ),
  other as (
    select s.id from cur join public.songs s on s.text_id = cur.text_id and s.id <> cur.id
  ),
  same as (
    select s.id from cur join public.songs s on s.tune_id = cur.tune_id and s.id <> cur.id and cur.fixed
    where s.text_id is null or s.text_id is distinct from cur.text_id
  ),
  -- No row when the song has neither, so song_cards isn't called at all.
  related as (
    select array_agg(id) as ids from (select id from other union select id from same) r having count(*) > 0
  ),
  item as (
    select s.id, jsonb_build_object(
      'song_id', s.id, 'slug', s.slug, 'title', s.title, 'display_artist', s.display_artist,
      'tune', tu.name, 'tune_slug', tu.slug,
      'card', c.card,
      'viewer_confidence', (select us.confidence from public.user_songs us where us.song_id = s.id and us.user_id = (select auth.uid()))
    ) as j,
    s.title, coalesce(p.popularity, 0) as pop
    from related
    cross join lateral public.song_cards(related.ids) c
    join public.songs s on s.id = c.song_id
    left join public.tunes tu on tu.id = s.tune_id
    left join public.song_popularity(related.ids) p on p.song_id = s.id
  )
  select jsonb_build_object(
    'other_melodies', coalesce((select jsonb_agg(i.j order by i.pop desc, i.title, i.id) from other o join item i on i.id = o.id), '[]'::jsonb),
    'same_tune', coalesce((select jsonb_agg(i.j order by i.pop desc, i.title, i.id) from same o join item i on i.id = o.id), '[]'::jsonb),
    'known_tune', (
      select jsonb_build_object('title', s.title, 'slug', s.slug, 'confidence', us.confidence)
      from cur
      join public.songs s on s.tune_id = cur.tune_id and s.id <> cur.id and cur.fixed
      join public.user_songs us on us.song_id = s.id and us.user_id = (select auth.uid()) and us.confidence in ('lead', 'support')
      order by (us.confidence = 'lead') desc, s.title, s.id
      limit 1)
  )
  from cur;
$$;

create function public.lock_index_before_song_delete()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  -- The shared lock lock_song_search_rows takes for a few songs; a full rebuild holds it exclusively.
  perform pg_advisory_xact_lock_shared(321, 0);
  return null;
end;
$$;

revoke execute on function public.lock_index_before_song_delete() from public, anon, authenticated;

create trigger songs_lock_index_before_delete before delete on public.songs
  for each statement execute function public.lock_index_before_song_delete();
