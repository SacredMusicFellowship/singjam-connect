-- suggest_songs_for_user read any member's repertoire-based suggestions for any user id,
-- signed-out visitors included. It now answers only for the signed-in member's own id,
-- so the connector (and anyone else) can't read another member's suggestions.

CREATE OR REPLACE FUNCTION public.suggest_songs_for_user(p_user_id uuid, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
 RETURNS TABLE(song_id uuid, title text, display_artist text, first_line text, slug text, composers text[], cultures text[], productions text[], genres text[], languages text[], year integer, popularity bigint, youtube_id text, spotify_track_id text, recording_artists jsonb, production_credits jsonb, communities text[], byline text, card_identity jsonb)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  with user_tags as (
    select distinct st.tag_id
    from public.user_songs us
    join public.song_tags st on st.song_id = us.song_id
    join public.tags t on t.id = st.tag_id
    where us.user_id = p_user_id and t.type in ('genre', 'culture', 'community')
  ),
  popularity as (
    select song_id, count(*) as user_count
    from public.user_songs
    group by song_id
  ),
  affinity as (
    select s.id as song_id, count(distinct ut.tag_id) as score
    from public.songs s
    left join public.song_tags st on st.song_id = s.id
    left join user_tags ut on ut.tag_id = st.tag_id
    where s.id not in (select song_id from public.user_songs where user_id = p_user_id)
    group by s.id
  ),
  page as (
    select a.song_id, s.title, coalesce(p.user_count, 0) as pop, a.score * 3 + coalesce(p.user_count, 0) as total
    from affinity a
    join public.songs s on s.id = a.song_id
    left join popularity p on p.song_id = a.song_id
    where coalesce(p.user_count, 0) > 0
      and p_user_id = (select auth.uid())
    order by total desc, s.title, a.song_id
    limit p_limit
    offset p_offset
  )
  select
    s.id, s.title, s.display_artist, s.first_line, s.slug,
    c.composers, t.cultures, c.productions, t.genres, t.languages, lower(y.span), pg.pop,
    c.youtube_id, c.spotify_track_id, c.recording_artists, c.production_credits,
    t.communities, c.byline, c.card_identity
  from page pg
  join public.songs s on s.id = pg.song_id
  join public.song_cards((select array_agg(song_id) from page)) c on c.song_id = s.id
  join public.song_tag_arrays((select array_agg(song_id) from page)) t on t.song_id = s.id
  join public.song_years((select array_agg(song_id) from page)) y on y.song_id = s.id
  order by pg.total desc, pg.title, pg.song_id;
$$

;

revoke execute on function public.suggest_songs_for_user(uuid, int, int) from public, anon;
grant execute on function public.suggest_songs_for_user(uuid, int, int) to authenticated, service_role;
