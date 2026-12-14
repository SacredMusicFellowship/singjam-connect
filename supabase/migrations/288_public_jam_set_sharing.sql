-- A set linked to an official or community jam is Public or Open join, never Private.
-- 30 minutes before the jam starts it switches to Open join once (open_join_at records
-- when), so people sign in to see it; the host can switch it back to Public after that.

alter table public.sets add column if not exists open_join_at timestamptz;

create or replace function public.sets_public_jam_sharing()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.jam_id is not null and new.link_sharing = 'private' and exists (
    select 1 from public.jams j where j.id = new.jam_id and j.visibility in ('official', 'community')
  ) then
    new.link_sharing := 'public';
  end if;
  return new;
end;
$$;

drop trigger if exists sets_public_jam_sharing on public.sets;
create trigger sets_public_jam_sharing
  before insert or update of link_sharing, jam_id on public.sets
  for each row execute function public.sets_public_jam_sharing();

create or replace function public.jams_public_set_sharing()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.visibility in ('official', 'community') then
    update public.sets set link_sharing = 'public', updated_at = now()
    where jam_id = new.id and link_sharing = 'private';
  end if;
  return new;
end;
$$;

drop trigger if exists jams_public_set_sharing on public.jams;
create trigger jams_public_set_sharing
  after update of visibility on public.jams
  for each row when (old.visibility is distinct from new.visibility)
  execute function public.jams_public_set_sharing();

-- starts_at and ends_at are timestamptz, so the comparison with now() holds in every time zone.
create or replace function public.open_join_jam_sets()
returns integer
language sql
set search_path = public
as $$
  with switched as (
    update public.sets s
    set link_sharing = 'link', open_join_at = now(), updated_at = now()
    from public.jams j
    where s.jam_id = j.id
      and s.open_join_at is null
      and j.visibility in ('official', 'community')
      and j.starts_at <= now() + interval '30 minutes'
      and coalesce(j.ends_at, j.starts_at + interval '4 hours') > now()
    returning s.id
  )
  select count(*)::integer from switched;
$$;

revoke execute on function public.open_join_jam_sets() from public, anon, authenticated;
grant execute on function public.open_join_jam_sets() to service_role;
