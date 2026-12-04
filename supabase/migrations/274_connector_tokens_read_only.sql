-- Connected apps (ChatGPT, Claude) get Supabase OAuth tokens: full member sessions
-- plus a client_id claim. Used straight against Supabase they could write anything
-- the member can, delete the account, or read tickets and invites. The connector's
-- own /mcp tools only read, so connector tokens are made read-only everywhere and
-- kept away from the sensitive tables and functions.

create or replace function public.is_connector_token()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'client_id', '') <> ''
$$;

grant execute on function public.is_connector_token() to anon, authenticated, service_role;

-- New tables call this too (repo rule 7), so connector tokens stay read-only.
create or replace function public.block_connector_writes(tbl regclass)
returns void
language plpgsql
set search_path = ''
as $$
begin
  execute format('drop policy if exists "connected apps cannot insert" on %s', tbl);
  execute format('drop policy if exists "connected apps cannot update" on %s', tbl);
  execute format('drop policy if exists "connected apps cannot delete" on %s', tbl);
  execute format('create policy "connected apps cannot insert" on %s as restrictive for insert to authenticated with check (not (select public.is_connector_token()))', tbl);
  execute format('create policy "connected apps cannot update" on %s as restrictive for update to authenticated using (not (select public.is_connector_token()))', tbl);
  execute format('create policy "connected apps cannot delete" on %s as restrictive for delete to authenticated using (not (select public.is_connector_token()))', tbl);
end;
$$;

revoke execute on function public.block_connector_writes(regclass) from public, anon, authenticated;

do $$
declare t record;
begin
  for t in
    select c.oid::regclass as tbl
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  loop
    perform public.block_connector_writes(t.tbl);
  end loop;
end;
$$;

-- Sensitive tables: connector tokens can't read them either.
do $$
declare t text;
begin
  foreach t in array array['ticket_orders', 'tickets', 'ticket_promo_codes', 'jam_invites', 'push_tokens', 'notification_preferences', 'notifications', 'email_outbox']
  loop
    execute format('drop policy if exists "connected apps cannot read" on public.%I', t);
    execute format('create policy "connected apps cannot read" on public.%I as restrictive for select to authenticated using (not (select public.is_connector_token()))', t);
  end loop;
end;
$$;

-- Definer functions skip RLS, so the sensitive ones refuse connector tokens themselves.
CREATE OR REPLACE FUNCTION public.delete_own_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if public.is_connector_token() then
    raise exception 'not available to connected apps' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$function$;

CREATE OR REPLACE FUNCTION public.register_push_token(p_token text, p_platform text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if public.is_connector_token() then
    raise exception 'not available to connected apps' using errcode = '42501';
  end if;
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if p_platform not in ('ios', 'android') then
    raise exception 'invalid platform';
  end if;
  insert into public.push_tokens (user_id, token, platform)
  values (auth.uid(), p_token, p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = now();
end;
$function$;

CREATE OR REPLACE FUNCTION public.search_users(search_query text, exclude_user_id uuid)
 RETURNS TABLE(id uuid, username text, display_name text, last_name text, avatar_url text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  q text := trim(search_query);
  parts text[];
BEGIN
  if public.is_connector_token() then
    raise exception 'not available to connected apps' using errcode = '42501';
  end if;
  IF length(q) < 2 THEN
    RETURN;
  END IF;

  -- Strip leading @ for username queries
  IF left(q, 1) = '@' THEN
    q := substring(q FROM 2);
  END IF;

  parts := string_to_array(q, ' ');

  RETURN QUERY
  SELECT DISTINCT ON (p.id)
    p.id, p.username, p.display_name, p.last_name, p.avatar_url
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  WHERE p.id != exclude_user_id
    AND (
      p.username      ILIKE '%' || q || '%'
      OR p.display_name ILIKE '%' || q || '%'
      OR p.last_name    ILIKE '%' || q || '%'
      OR u.email        ILIKE '%' || q || '%'
      OR (
        array_length(parts, 1) >= 2
        AND p.display_name ILIKE '%' || parts[1] || '%'
        AND p.last_name    ILIKE '%' || array_to_string(parts[2:array_length(parts,1)], ' ') || '%'
      )
    )
  LIMIT 10;
END;
$function$;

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
