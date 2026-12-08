-- jam_song_knowers said "you don't know it" for every song when the member was invited but
-- not yet going, because it looked for them among the people going. "You know it" and "you
-- lead it" now come from the member's own repertoire, going or not. People are also named
-- in full (first and last name), as the other connector tools name them, so a first name
-- alone can't be mistaken for someone else.

create or replace function public.jam_song_knowers(jam_id_param uuid, limit_n int default 50)
returns table (
  song_id uuid,
  slug text,
  title text,
  display_artist text,
  knowers int,
  leaders text[],
  supporters text[],
  you_know boolean,
  you_lead boolean,
  in_set boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with jam as (
    -- The same jams a member can open, as the jams read policy decides, plus co-hosts.
    select j.id, j.host_user_id, j.visibility
    from public.jams j
    where j.id = jam_id_param
      and auth.uid() is not null
      and (
        j.visibility in ('official', 'community')
        or j.host_user_id = auth.uid()
        or public.user_has_jam_invite(j.id)
        or public.user_attends_jam(j.id)
        or exists (select 1 from public.jam_cohosts c where c.jam_id = j.id and c.user_id = auth.uid())
      )
  ),
  going as (
    select r.user_id from public.jam_rsvps r join jam on jam.id = r.jam_id where r.status = 'attending'
    union
    select jam.host_user_id from jam where jam.visibility <> 'official'
    union
    select c.user_id from public.jam_cohosts c join jam on jam.id = c.jam_id
  ),
  knowledge as (
    select
      us.song_id,
      us.user_id,
      us.confidence,
      coalesce(nullif(trim(concat_ws(' ', nullif(trim(p.display_name), ''), nullif(trim(p.last_name), ''))), ''), p.username) as name
    from public.user_songs us
    join going g on g.user_id = us.user_id
    join public.profiles p on p.id = us.user_id
    where us.confidence in ('lead', 'support')
  ),
  per_song as (
    select
      k.song_id,
      count(distinct k.user_id)::int as knowers,
      coalesce(array_agg(distinct k.name order by k.name) filter (where k.confidence = 'lead' and k.user_id <> auth.uid()), '{}') as leaders,
      coalesce(array_agg(distinct k.name order by k.name) filter (where k.confidence = 'support' and k.user_id <> auth.uid()), '{}') as supporters,
      count(distinct k.user_id) filter (where k.confidence = 'lead')::int as lead_count
    from knowledge k
    group by k.song_id
  )
  select
    s.id, s.slug, s.title, s.display_artist,
    ps.knowers, ps.leaders, ps.supporters,
    coalesce(mine.confidence in ('lead', 'support'), false),
    coalesce(mine.confidence = 'lead', false),
    exists (
      select 1 from public.set_songs ss join public.sets st on st.id = ss.set_id
      where st.jam_id = jam_id_param and ss.song_id = s.id
    )
  from per_song ps
  join public.songs s on s.id = ps.song_id
  left join public.user_songs mine on mine.song_id = ps.song_id and mine.user_id = auth.uid()
  order by ps.knowers desc, ps.lead_count desc, s.title, s.id
  limit least(greatest(coalesce(limit_n, 50), 1), 200);
$$;
