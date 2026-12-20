-- Migration 305: members report a problem with any part of a song page, not just
-- its chord chart (chord chart reports stay in chord_chart_comments, migration 290).
-- A report waits in "Songs to review" until a song editor marks it fixed or not a
-- problem. Areas match SONG_REPORT_AREAS in packages/core. Every write goes
-- through the API with the service role.

create table if not exists public.song_reports (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  area text not null check (area in ('title', 'songwriters', 'recordings', 'words', 'musical', 'tags', 'links', 'duplicate', 'other')),
  note text not null check (length(trim(note)) between 1 and 1000),
  source_url text check (length(source_url) <= 500),
  status text not null default 'open' check (status in ('open', 'fixed', 'dismissed')),
  reply text check (length(reply) <= 1000),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists song_reports_open_idx on public.song_reports (created_at, id) where status = 'open';
create index if not exists song_reports_song_idx on public.song_reports (song_id);

-- One open report per member, song and area: a second tap doesn't make a second entry.
create unique index if not exists song_reports_one_open
  on public.song_reports (song_id, reporter_id, area) where status = 'open';

alter table public.song_reports enable row level security;

drop policy if exists "reporters and reviewers read song reports" on public.song_reports;
create policy "reporters and reviewers read song reports" on public.song_reports
  for select using (
    reporter_id = (select auth.uid())
    or exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'song_editor'))
  );

grant select on public.song_reports to anon;
grant select, insert, update, delete on public.song_reports to authenticated;
grant select, insert, update, delete on public.song_reports to service_role;

select public.block_connector_writes('public.song_reports');
