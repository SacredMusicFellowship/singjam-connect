-- A recording artist who is also a songwriter ("Bob Dylan" in artists and in
-- people) is linked to that person, so each page can point to the other. The
-- two stay separate pages: one lists what they wrote, the other what they
-- recorded.
--
-- Backfill: an artist and a person with exactly the same name are the same
-- (247 pairs on 2026-12-18, each checked). "Traditional" and unknown writers
-- are never linked.

alter table public.artists
  add column person_id uuid unique references public.people(id) on delete set null;

update public.artists a
set person_id = p.id
from public.people p
where p.name = a.name
  and p.person_type not in ('tradition', 'unknown')
  and a.person_id is null;
