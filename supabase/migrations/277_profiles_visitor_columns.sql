-- Signed-out visitors could read every column of every profile through the public key,
-- although the site only shows them a member's name, photo, singing voice and instruments
-- (the going list on a public jam). Neighborhood, favorite genres and the account's
-- dates now need sign-in. Signed-in members and connected apps keep reading every column.
revoke select on public.profiles from anon;
grant select (id, display_name, last_name, username, avatar_url, singing_voice, instruments, instrument_levels, role, roles, can_host_official)
  on public.profiles to anon;
