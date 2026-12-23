-- Browse and suggestions read the song search index (ENG-284, Stack D, D3).
--
-- browse_songs and suggest_songs_for_user worked out every song's tags, years and
-- popularity on every call. suggest_songs_for_user's count over all songs and their tags
-- spilled to disk on every call (most of the temp files pg_stat_statements records), and
-- browse_songs is the app's most expensive query by total time. Both now filter, sort and
-- page on song_search_index (migration 321) and call song_cards only for the page they
-- return. Parameters, columns, order and results are unchanged: installed native apps
-- call them.
--
-- browse_related (it also counts mode and rhythm tags, which the index doesn't hold) and
-- members_knowing (distinct members, which the per-song index can't give; it already
-- reads user_songs by song_id) stay as they are.
--
-- browse_songs_v280 and suggest_songs_for_user_v276 are the previous bodies, kept for
-- service_role only so the results can be compared on production before this merges. A
-- later migration drops them.
--
-- Undo: a migration that restores the bodies of browse_songs (migration 280) and
-- suggest_songs_for_user (migration 276), then drops the two copies.

create or replace function public.browse_songs_v280(p_genres text[] DEFAULT NULL::text[], p_languages text[] DEFAULT NULL::text[], p_themes text[] DEFAULT NULL::text[], p_cultures text[] DEFAULT NULL::text[], p_vibe text DEFAULT NULL::text, p_tonality text DEFAULT NULL::text, p_meter text DEFAULT NULL::text, p_year_min integer DEFAULT NULL::integer, p_year_max integer DEFAULT NULL::integer, p_exclude_mine boolean DEFAULT false, p_sort text DEFAULT 'popularity'::text, p_offset integer DEFAULT 0, p_limit integer DEFAULT 20, p_forms text[] DEFAULT NULL::text[], p_occasions text[] DEFAULT NULL::text[], p_communities text[] DEFAULT NULL::text[], p_song_ids uuid[] DEFAULT NULL::uuid[], p_vibes text[] DEFAULT NULL::text[], p_tonalities text[] DEFAULT NULL::text[], p_meters text[] DEFAULT NULL::text[], p_artists text[] DEFAULT NULL::text[], p_composers text[] DEFAULT NULL::text[], p_lyricists text[] DEFAULT NULL::text[], p_repertoire text DEFAULT NULL::text)
 RETURNS TABLE(song_id uuid, title text, slug text, display_artist text, composers text[], cultures text[], productions text[], genres text[], languages text[], themes text[], vibe text, tonality text, meter text, year integer, popularity bigint, youtube_id text, spotify_track_id text, recording_artists jsonb, production_credits jsonb, total_count bigint, forms text[], occasions text[], communities text[], byline text, card_identity jsonb, year_max integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
#variable_conflict use_column
begin
  return query
  with meta as (
    select
      s.id, s.title, s.vibe, s.tonality, s.meter,
      t.genres, t.languages, t.themes, t.cultures, t.forms, t.occasions, t.communities,
      y.span,
      (select count(*) from public.user_songs us where us.song_id = s.id) as popularity
    from public.songs s
    join public.song_tag_arrays(p_song_ids) t on t.song_id = s.id
    join public.song_years(p_song_ids) y on y.song_id = s.id
  ),
  filtered as (
    select m.*
    from meta m
    where (p_genres      is null or m.genres      && p_genres)
      and (p_languages   is null or m.languages   && p_languages)
      and (p_themes      is null or m.themes      && p_themes)
      and (p_cultures    is null or m.cultures    && p_cultures)
      and (p_forms       is null or m.forms       && p_forms)
      and (p_occasions   is null or m.occasions   && p_occasions)
      and (p_communities is null or m.communities && p_communities)
      and (p_vibe      is null or m.vibe  = p_vibe)
      and (p_meter     is null or m.meter = p_meter)
      and (p_tonality  is null or p_tonality = any(regexp_split_to_array(coalesce(m.tonality, ''), ',\s*')))
      and ((p_year_min is null and p_year_max is null)
        or (m.span is not null
            and m.span && int4range(coalesce(p_year_min, -100000), coalesce(p_year_max, 100000), '[]')))
      and (p_vibes  is null or lower(m.vibe)  = any(select lower(x) from unnest(p_vibes) x))
      and (p_meters is null or lower(m.meter) = any(select lower(x) from unnest(p_meters) x))
      and (p_tonalities is null or exists (
            select 1 from unnest(regexp_split_to_array(coalesce(m.tonality, ''), ',\s*')) t
            where lower(t) = any(select lower(x) from unnest(p_tonalities) x)))
      and (p_artists is null or exists (
            select 1 from public.song_recording_artists sra join public.artists a on a.id = sra.artist_id
            where sra.song_id = m.id and lower(a.name) = any(select lower(x) from unnest(p_artists) x)))
      and (p_composers is null or exists (
            select 1 from public.song_composers sc join public.people pe on pe.id = sc.person_id
            where sc.song_id = m.id and lower(pe.name) = any(select lower(x) from unnest(p_composers) x)))
      and (p_lyricists is null or exists (
            select 1 from public.song_lyricists sl join public.people pe on pe.id = sl.person_id
            where sl.song_id = m.id and lower(pe.name) = any(select lower(x) from unnest(p_lyricists) x)))
      and (p_repertoire is null
        or (p_repertoire = 'not_mine' and not exists (
              select 1 from public.user_songs us where us.song_id = m.id and us.user_id = (select auth.uid())))
        or (p_repertoire <> 'not_mine' and exists (
              select 1 from public.user_songs us where us.song_id = m.id and us.user_id = (select auth.uid())
                and (p_repertoire = 'mine' or us.confidence::text = p_repertoire))))
      and (not p_exclude_mine or not exists (
            select 1 from public.user_songs us
            where us.song_id = m.id and us.user_id = (select auth.uid())))
  ),
  page as (
    select f.*, count(*) over () as total_count
    from filtered f
    order by
      case when p_sort = 'title_asc'  then f.title end asc,
      case when p_sort = 'title_desc' then f.title end desc,
      case when p_sort not in ('title_asc', 'title_desc') then f.popularity end desc,
      f.title asc,
      f.id asc
    limit least(greatest(p_limit, 0), 200)
    offset greatest(p_offset, 0)
  )
  select
    pg.id, pg.title, s.slug, s.display_artist, c.composers, pg.cultures, c.productions,
    pg.genres, pg.languages, pg.themes, pg.vibe, pg.tonality, pg.meter, lower(pg.span), pg.popularity,
    c.youtube_id, c.spotify_track_id, c.recording_artists, c.production_credits, pg.total_count,
    pg.forms, pg.occasions, pg.communities, c.byline, c.card_identity, upper(pg.span) - 1
  from page pg
  join public.songs s on s.id = pg.id
  join public.song_cards((select array_agg(id) from page)) c on c.song_id = pg.id
  order by
    case when p_sort = 'title_asc'  then pg.title end asc,
    case when p_sort = 'title_desc' then pg.title end desc,
    case when p_sort not in ('title_asc', 'title_desc') then pg.popularity end desc,
    pg.title asc,
    pg.id asc;
end;
$function$;

revoke execute on function public.browse_songs_v280(text[], text[], text[], text[], text, text, text, integer, integer, boolean, text, integer, integer, text[], text[], text[], uuid[], text[], text[], text[], text[], text[], text[], text) from public, anon, authenticated;
grant execute on function public.browse_songs_v280(text[], text[], text[], text[], text, text, text, integer, integer, boolean, text, integer, integer, text[], text[], text[], uuid[], text[], text[], text[], text[], text[], text[], text) to service_role;

create or replace function public.suggest_songs_for_user_v276(p_user_id uuid, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
 RETURNS TABLE(song_id uuid, title text, display_artist text, first_line text, slug text, composers text[], cultures text[], productions text[], genres text[], languages text[], year integer, popularity bigint, youtube_id text, spotify_track_id text, recording_artists jsonb, production_credits jsonb, communities text[], byline text, card_identity jsonb)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

revoke execute on function public.suggest_songs_for_user_v276(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.suggest_songs_for_user_v276(uuid, integer, integer) to service_role;

create or replace function public.browse_songs(p_genres text[] DEFAULT NULL::text[], p_languages text[] DEFAULT NULL::text[], p_themes text[] DEFAULT NULL::text[], p_cultures text[] DEFAULT NULL::text[], p_vibe text DEFAULT NULL::text, p_tonality text DEFAULT NULL::text, p_meter text DEFAULT NULL::text, p_year_min integer DEFAULT NULL::integer, p_year_max integer DEFAULT NULL::integer, p_exclude_mine boolean DEFAULT false, p_sort text DEFAULT 'popularity'::text, p_offset integer DEFAULT 0, p_limit integer DEFAULT 20, p_forms text[] DEFAULT NULL::text[], p_occasions text[] DEFAULT NULL::text[], p_communities text[] DEFAULT NULL::text[], p_song_ids uuid[] DEFAULT NULL::uuid[], p_vibes text[] DEFAULT NULL::text[], p_tonalities text[] DEFAULT NULL::text[], p_meters text[] DEFAULT NULL::text[], p_artists text[] DEFAULT NULL::text[], p_composers text[] DEFAULT NULL::text[], p_lyricists text[] DEFAULT NULL::text[], p_repertoire text DEFAULT NULL::text)
 RETURNS TABLE(song_id uuid, title text, slug text, display_artist text, composers text[], cultures text[], productions text[], genres text[], languages text[], themes text[], vibe text, tonality text, meter text, year integer, popularity bigint, youtube_id text, spotify_track_id text, recording_artists jsonb, production_credits jsonb, total_count bigint, forms text[], occasions text[], communities text[], byline text, card_identity jsonb, year_max integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
#variable_conflict use_column
begin
  return query
  with meta as (
    select
      i.song_id as id, i.title, i.vibe, i.tonality, i.meter,
      i.genres, i.languages, i.themes, i.cultures, i.forms, i.occasions, i.communities,
      i.span, i.popularity
    from public.song_search_index i
    where p_song_ids is null or i.song_id = any(p_song_ids)
  ),
  filtered as (
    select m.*
    from meta m
    where (p_genres      is null or m.genres      && p_genres)
      and (p_languages   is null or m.languages   && p_languages)
      and (p_themes      is null or m.themes      && p_themes)
      and (p_cultures    is null or m.cultures    && p_cultures)
      and (p_forms       is null or m.forms       && p_forms)
      and (p_occasions   is null or m.occasions   && p_occasions)
      and (p_communities is null or m.communities && p_communities)
      and (p_vibe      is null or m.vibe  = p_vibe)
      and (p_meter     is null or m.meter = p_meter)
      and (p_tonality  is null or p_tonality = any(regexp_split_to_array(coalesce(m.tonality, ''), ',\s*')))
      and ((p_year_min is null and p_year_max is null)
        or (m.span is not null
            and m.span && int4range(coalesce(p_year_min, -100000), coalesce(p_year_max, 100000), '[]')))
      and (p_vibes  is null or lower(m.vibe)  = any(select lower(x) from unnest(p_vibes) x))
      and (p_meters is null or lower(m.meter) = any(select lower(x) from unnest(p_meters) x))
      and (p_tonalities is null or exists (
            select 1 from unnest(regexp_split_to_array(coalesce(m.tonality, ''), ',\s*')) t
            where lower(t) = any(select lower(x) from unnest(p_tonalities) x)))
      and (p_artists is null or exists (
            select 1 from public.song_recording_artists sra join public.artists a on a.id = sra.artist_id
            where sra.song_id = m.id and lower(a.name) = any(select lower(x) from unnest(p_artists) x)))
      and (p_composers is null or exists (
            select 1 from public.song_composers sc join public.people pe on pe.id = sc.person_id
            where sc.song_id = m.id and lower(pe.name) = any(select lower(x) from unnest(p_composers) x)))
      and (p_lyricists is null or exists (
            select 1 from public.song_lyricists sl join public.people pe on pe.id = sl.person_id
            where sl.song_id = m.id and lower(pe.name) = any(select lower(x) from unnest(p_lyricists) x)))
      and (p_repertoire is null
        or (p_repertoire = 'not_mine' and not exists (
              select 1 from public.user_songs us where us.song_id = m.id and us.user_id = (select auth.uid())))
        or (p_repertoire <> 'not_mine' and exists (
              select 1 from public.user_songs us where us.song_id = m.id and us.user_id = (select auth.uid())
                and (p_repertoire = 'mine' or us.confidence::text = p_repertoire))))
      and (not p_exclude_mine or not exists (
            select 1 from public.user_songs us
            where us.song_id = m.id and us.user_id = (select auth.uid())))
  ),
  page as (
    select f.*, count(*) over () as total_count
    from filtered f
    order by
      case when p_sort = 'title_asc'  then f.title end asc,
      case when p_sort = 'title_desc' then f.title end desc,
      case when p_sort not in ('title_asc', 'title_desc') then f.popularity end desc,
      f.title asc,
      f.id asc
    limit least(greatest(p_limit, 0), 200)
    offset greatest(p_offset, 0)
  )
  select
    pg.id, pg.title, s.slug, s.display_artist, c.composers, pg.cultures, c.productions,
    pg.genres, pg.languages, pg.themes, pg.vibe, pg.tonality, pg.meter, lower(pg.span), pg.popularity,
    c.youtube_id, c.spotify_track_id, c.recording_artists, c.production_credits, pg.total_count,
    pg.forms, pg.occasions, pg.communities, c.byline, c.card_identity, upper(pg.span) - 1
  from page pg
  join public.songs s on s.id = pg.id
  join public.song_cards((select array_agg(id) from page)) c on c.song_id = pg.id
  order by
    case when p_sort = 'title_asc'  then pg.title end asc,
    case when p_sort = 'title_desc' then pg.title end desc,
    case when p_sort not in ('title_asc', 'title_desc') then pg.popularity end desc,
    pg.title asc,
    pg.id asc;
end;
$function$;

create or replace function public.suggest_songs_for_user(p_user_id uuid, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
 RETURNS TABLE(song_id uuid, title text, display_artist text, first_line text, slug text, composers text[], cultures text[], productions text[], genres text[], languages text[], year integer, popularity bigint, youtube_id text, spotify_track_id text, recording_artists jsonb, production_credits jsonb, communities text[], byline text, card_identity jsonb)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with mine as (
    select us.song_id from public.user_songs us where us.user_id = p_user_id
  ),
  user_tags as (
    select
      coalesce(array_agg(distinct t.name) filter (where t.type = 'genre'), '{}') as genres,
      coalesce(array_agg(distinct t.name) filter (where t.type = 'culture'), '{}') as cultures,
      coalesce(array_agg(distinct t.name) filter (where t.type = 'community'), '{}') as communities
    from mine m
    join public.song_tags st on st.song_id = m.song_id
    join public.tags t on t.id = st.tag_id
    where t.type in ('genre', 'culture', 'community')
  ),
  page as (
    select i.song_id, i.title, i.popularity as pop,
      ((select count(*) from unnest(i.genres) x where x = any(u.genres))
       + (select count(*) from unnest(i.cultures) x where x = any(u.cultures))
       + (select count(*) from unnest(i.communities) x where x = any(u.communities))) * 3
       + i.popularity as total
    from public.song_search_index i
    cross join user_tags u
    where i.popularity > 0
      and not exists (select 1 from mine m where m.song_id = i.song_id)
      and p_user_id = (select auth.uid())
    order by total desc, i.title, i.song_id
    limit p_limit
    offset p_offset
  )
  select
    s.id, s.title, s.display_artist, s.first_line, s.slug,
    c.composers, i.cultures, c.productions, i.genres, i.languages, lower(i.span), pg.pop,
    c.youtube_id, c.spotify_track_id, c.recording_artists, c.production_credits,
    i.communities, c.byline, c.card_identity
  from page pg
  join public.songs s on s.id = pg.song_id
  join public.song_search_index i on i.song_id = pg.song_id
  join public.song_cards((select array_agg(song_id) from page)) c on c.song_id = s.id
  order by pg.total desc, pg.title, pg.song_id;
$function$;
