-- New artists and songwriters are linked as 299 linked the old ones: an artist
-- created with exactly a songwriter's name is linked to them, and so is a
-- songwriter created with exactly an artist's name, unless the other is already
-- linked. "Traditional" and unknown writers are never linked.

create or replace function public.link_new_artist_to_person()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.person_id is null then
    select p.id into new.person_id
    from public.people p
    where p.name = new.name
      and p.person_type not in ('tradition', 'unknown')
      and not exists (select 1 from public.artists a where a.person_id = p.id)
    limit 1;
  end if;
  return new;
end;
$$;

create trigger artists_link_person
  before insert on public.artists
  for each row execute function public.link_new_artist_to_person();

-- Security definer: a song editor may create a songwriter but not update the
-- artist it links. Connected apps can't create songwriters (migration 274); the
-- check keeps it that way here too.
create or replace function public.link_new_person_to_artist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_connector_token() or new.person_type in ('tradition', 'unknown') then
    return new;
  end if;
  update public.artists set person_id = new.id
  where name = new.name and person_id is null;
  return new;
end;
$$;

create trigger people_link_artist
  after insert on public.people
  for each row execute function public.link_new_person_to_artist();
