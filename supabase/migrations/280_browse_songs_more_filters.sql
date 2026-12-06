-- browse_songs takes more filters, for the connector's catalog search: several vibes,
-- tonalities or meters at once, recording artist, composer and lyricist by name, and the
-- signed-in member's own repertoire (in it, not in it, or one confidence). The connector
-- turns tag filters into p_song_ids through tag_song_pairs, so they match tag counts. Every new parameter comes last with a default, so the site's
-- and the app's calls are unchanged. Grants are as before: no PUBLIC.

drop function public.browse_songs(text[], text[], text[], text[], text, text, text, integer, integer, boolean, text, integer, integer, text[], text[], text[], uuid[]);

create or replace function public.browse_songs(
  p_genres text[] default null, p_languages text[] default null, p_themes text[] default null, p_cultures text[] default null,
  p_vibe text default null, p_tonality text default null, p_meter text default null,
  p_year_min integer default null, p_year_max integer default null, p_exclude_mine boolean default false,
  p_sort text default 'popularity', p_offset integer default 0, p_limit integer default 20,
  p_forms text[] default null, p_occasions text[] default null, p_communities text[] default null, p_song_ids uuid[] default null,
  p_vibes text[] default null, p_tonalities text[] default null, p_meters text[] default null,
  p_artists text[] default null, p_composers text[] default null, p_lyricists text[] default null,
  p_repertoire text default null
)
returns table (
  song_id uuid, title text, slug text, display_artist text, composers text[], cultures text[], productions text[],
  genres text[], languages text[], themes text[], vibe text, tonality text, meter text, year integer, popularity bigint,
  youtube_id text, spotify_track_id text, recording_artists jsonb, production_credits jsonb, total_count bigint,
  forms text[], occasions text[], communities text[], byline text, card_identity jsonb, year_max integer
)
language plpgsql stable security definer
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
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
$$;

revoke execute on function public.browse_songs from public;
grant execute on function public.browse_songs to anon, authenticated, service_role;
