-- Migration 266: notification preferences.
--
-- One row per member, written on their first change; no row means every
-- switch is on. Switches stop push and email only: the in-app notifications
-- list always records everything. Which messages each switch covers lives in
-- packages/core notificationPreferences.ts.

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  jams_push boolean not null default true,
  jams_email boolean not null default true,
  sets_push boolean not null default true,
  sets_email boolean not null default true,
  contributions_push boolean not null default true,
  contributions_email boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

-- anon has no policy, so its grant reads nothing; members see and change only their own row.
grant select on public.notification_preferences to anon;
grant select, insert, update, delete on public.notification_preferences to authenticated;
grant select, insert, update, delete on public.notification_preferences to service_role;

create policy "members read own notification preferences"
  on public.notification_preferences for select to authenticated
  using (user_id = (select auth.uid()));

create policy "members add own notification preferences"
  on public.notification_preferences for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "members change own notification preferences"
  on public.notification_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
