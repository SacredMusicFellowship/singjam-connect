-- Prayers are edited at /song-editor/prayers: admins and song editors may add,
-- rename and regroup them (connected apps stay read-only, migration 297). A new
-- prayer's slug comes from its name; renaming keeps the slug, so links hold.

drop policy if exists "admin and song editor write prayers" on public.prayers;
create policy "admin and song editor write prayers" on public.prayers for all
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role in ('admin', 'song_editor')))
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role in ('admin', 'song_editor')));

create or replace function public.prayer_slug()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  base text := coalesce(nullif(public.tag_slug(new.name), ''), 'prayer');
  candidate text := base;
  n int := 1;
begin
  while exists (select 1 from public.prayers where slug = candidate and id <> new.id) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end;
$$;

drop trigger if exists prayers_slug on public.prayers;
create trigger prayers_slug before insert on public.prayers
  for each row when (new.slug is null or new.slug = 'x') execute function public.prayer_slug();
