-- A community jam's host can choose to show the full address to everyone,
-- not only to people who RSVP. Useful for jams in public places (a park, a
-- bar). Private and official jams already show it to anyone who can see them.
alter table public.jams
  add column address_public boolean not null default false;

-- jams uses column-level select grants (migration 175).
grant select (address_public) on public.jams to anon, authenticated;

CREATE OR REPLACE FUNCTION public.jam_full_address(jam_id_param uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select j.full_address
  from public.jams j
  where j.id = jam_id_param
    and not public.is_connector_token()
    and (
      j.visibility in ('official', 'private')
      or (j.visibility = 'community' and j.address_public)
      or j.host_user_id = (select auth.uid())
      or exists (
        select 1 from public.jam_cohosts c
        where c.jam_id = j.id and c.user_id = (select auth.uid())
      )
      or exists (
        select 1 from public.jam_invites i
        where i.jam_id = j.id and i.invited_user_id = (select auth.uid()) and i.status = 'pending'
      )
      or exists (
        select 1 from public.jam_rsvps r
        where r.jam_id = j.id and r.user_id = (select auth.uid()) and r.status = 'attending'
      )
    );
$function$;
