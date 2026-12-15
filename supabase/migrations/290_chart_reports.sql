-- Migration 290: a chord chart is good as soon as it's added. Only a report puts
-- it in the review queue, and only song editors and admins replace one.

-- 1. New charts start out good.
alter table public.chord_chart_submissions alter column status set default 'approved';

-- 2. What a report says: a reason from the list in packages/core
--    (CHART_REPORT_REASONS) and, if the member has one, a better link.
alter table public.chord_chart_comments
  add column if not exists reason text
    check (reason in ('wrong_song', 'wrong_key', 'wrong_chords', 'broken_link', 'paywalled', 'other')),
  add column if not exists suggested_url text check (length(suggested_url) <= 500);

-- 3. When a song's chart changes or comes down, by any route (the review queue,
--    the song editor, update_song), reports on the old chart are settled.
--    Security definer: a song editor saving a song can't write submissions directly.
create or replace function public.settle_chart_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_connector_token() then
    raise exception 'Connected apps can''t change charts.' using errcode = '42501';
  end if;
  update public.chord_chart_submissions
  set status = 'rejected', reviewed_at = now()
  where song_id = new.id and status = 'pending' and url is distinct from new.chord_chart_url;
  return new;
end;
$$;

revoke execute on function public.settle_chart_reports() from public, anon, authenticated;

drop trigger if exists songs_settle_chart_reports on public.songs;
create trigger songs_settle_chart_reports
  after update of chord_chart_url on public.songs
  for each row when (old.chord_chart_url is distinct from new.chord_chart_url)
  execute function public.settle_chart_reports();

-- 4. Empty the old queue, leaving anything a member reported. A chart that's on its
--    song is good; one that was waiting behind another chart is closed.
update public.chord_chart_submissions c
set status = case when s.chord_chart_url = c.url then 'approved' else 'rejected' end,
    reviewed_at = case when s.chord_chart_url = c.url then c.reviewed_at else now() end
from public.songs s
where s.id = c.song_id and c.status = 'pending'
  and not exists (select 1 from public.chord_chart_comments m where m.submission_id = c.id and m.kind = 'report');

update public.songs s set chord_chart_pending = false
where s.chord_chart_pending
  and not exists (select 1 from public.chord_chart_submissions c where c.song_id = s.id and c.url = s.chord_chart_url and c.status = 'pending');
