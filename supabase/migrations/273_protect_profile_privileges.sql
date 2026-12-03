-- A member could make themselves an admin or an official-event host: the
-- "update own profile" policy checks only whose row it is, and signed-in users
-- may update every column, role and can_host_official included. Those two
-- columns now change only from the server: the admin role route (service
-- role), SECURITY DEFINER functions and SQL run as the owner. A request made
-- with a member's or a visitor's own key can't set them, on update or insert.

create or replace function public.profiles_protect_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.role is distinct from 'member'::public.user_role or new.can_host_official then
      raise exception 'Only an admin can give someone a role.' using errcode = '42501';
    end if;
  elsif new.role is distinct from old.role or new.can_host_official is distinct from old.can_host_official then
    raise exception 'Only an admin can change a role.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_privileges on public.profiles;
create trigger profiles_protect_privileges
  before insert or update on public.profiles
  for each row execute function public.profiles_protect_privileges();
