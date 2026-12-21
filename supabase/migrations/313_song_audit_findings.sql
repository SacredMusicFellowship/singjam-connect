-- Migration 313: findings from the song data-quality audit (ENG-268). The audit
-- script (apps/web/scripts/audit-songs.ts) re-runs its checks and upserts here:
-- a finding already dismissed stays dismissed, and one whose underlying values
-- changed gets a new fingerprint, so it opens fresh. Every write goes through
-- the script with the service role; song editors read the queue.

create table if not exists public.song_audit_findings (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  check_id text not null check (length(check_id) between 1 and 50),
  -- The field or relationship the finding is about; '' when it spans several.
  field text not null default '' check (length(field) <= 50),
  -- Hash of the values the finding is about, so a re-run updates rather than
  -- duplicates, and changed data reopens as a new finding.
  fingerprint text not null check (length(fingerprint) between 1 and 16),
  current_value text check (length(current_value) <= 2000),
  proposed_value text check (length(proposed_value) <= 2000),
  reason text not null check (length(trim(reason)) between 1 and 1000),
  evidence_url text check (length(evidence_url) <= 500),
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  severity text not null check (severity in ('high', 'medium', 'low')),
  status text not null default 'open' check (
    status in ('open', 'confirmed', 'corrected', 'intentional_exception', 'false_positive', 'needs_musical_judgment')
  ),
  note text check (length(note) <= 1000),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  unique (song_id, check_id, field, fingerprint)
);

create index if not exists song_audit_findings_open_idx
  on public.song_audit_findings (severity, check_id, song_id) where status = 'open';
create index if not exists song_audit_findings_song_idx on public.song_audit_findings (song_id);

alter table public.song_audit_findings enable row level security;

drop policy if exists "song editors read audit findings" on public.song_audit_findings;
create policy "song editors read audit findings" on public.song_audit_findings
  for select using (
    exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'song_editor'))
  );

grant select on public.song_audit_findings to anon;
grant select, insert, update, delete on public.song_audit_findings to authenticated;
grant select, insert, update, delete on public.song_audit_findings to service_role;

select public.block_connector_writes('public.song_audit_findings');
