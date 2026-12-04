-- Migration 267: a "Jams you host" switch, split from jams.
--
-- RSVPs and invite replies go to hosts, often many per event, so a host can
-- now quiet them without losing their own invites and reminders. Existing
-- rows start with the new switch on.

alter table public.notification_preferences
  add column if not exists hosting_push boolean not null default true,
  add column if not exists hosting_email boolean not null default true;
