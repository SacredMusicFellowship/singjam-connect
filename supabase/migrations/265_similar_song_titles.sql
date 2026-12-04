-- "Did you mean": when a song search finds nothing, the titles closest to what
-- was typed ("Jolean" -> Jolene), from songs' titles and alternate titles, using
-- the trigram indexes from migration 003. A song is offered by its own title.
create or replace function public.similar_song_titles(q text)
returns table (title text)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with typed as (select trim(coalesce(q, '')) as t)
  select m.title
  from (
    select s.title, similarity(s.title, typed.t) as sim
    from public.songs s, typed
    where length(typed.t) >= 3 and s.title % typed.t
    union all
    select s.title, similarity(a.title, typed.t)
    from public.song_alternate_titles a join public.songs s on s.id = a.song_id, typed
    where length(typed.t) >= 3 and a.title % typed.t
  ) m
  group by m.title
  order by max(m.sim) desc, m.title
  limit 3;
$$;

revoke execute on function public.similar_song_titles(text) from public;
grant execute on function public.similar_song_titles(text) to anon, authenticated, service_role;
