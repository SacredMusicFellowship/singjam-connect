-- Migration 263: search the web for a song's first line once it's added to a set.
--
-- The search costs about 10–13¢ a song, so it runs only for songs people are
-- about to sing, and only once a song: first_line_searched_at marks a song as
-- searched, found or not. Each search is recorded in song_enrichment_runs as
-- its own kind, so the spend log can tell it apart from fills and reviews.

alter table public.songs add column if not exists first_line_searched_at timestamptz;

alter table public.song_enrichment_runs drop constraint if exists song_enrichment_runs_kind_check;
alter table public.song_enrichment_runs
  add constraint song_enrichment_runs_kind_check check (kind in ('fill', 'review', 'first_line'));
