-- Filter counts for a list of songs, worked out in one read of song_search_index, so a
-- page can show its filters without holding every song in the browser (ENG-284 B14).
--
-- Each filter's options come from the songs that pass every OTHER filter, a tag counts the
-- songs tagged with it or with anything below it, and parents of used tags are offered too:
-- the same rules as deriveSongFacets in packages/core/src/utils/songFacets.ts, which
-- lists already in the browser use. songFacets.test.ts checks that the two agree.
-- The filters are browse_songs' own, so a count is the total browse_songs would return.
create or replace function public.song_facets(
  p_song_ids uuid[] default null,
  p_genres text[] default null, p_languages text[] default null, p_themes text[] default null, p_cultures text[] default null,
  p_forms text[] default null, p_occasions text[] default null, p_communities text[] default null,
  p_vibe text default null, p_tonality text default null, p_meter text default null,
  p_year_min integer default null, p_year_max integer default null, p_exclude_mine boolean default false
)
returns jsonb
language sql stable security definer
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
  with recursive song as (
    select i.*,
      (p_genres      is null or i.genres      && p_genres)      as ok_genres,
      (p_languages   is null or i.languages   && p_languages)   as ok_languages,
      (p_themes      is null or i.themes      && p_themes)      as ok_themes,
      (p_cultures    is null or i.cultures    && p_cultures)    as ok_cultures,
      (p_forms       is null or i.forms       && p_forms)       as ok_forms,
      (p_occasions   is null or i.occasions   && p_occasions)   as ok_occasions,
      (p_communities is null or i.communities && p_communities) as ok_communities,
      (p_vibe  is null or coalesce(i.vibe  = p_vibe,  false)) as ok_vibe,
      (p_meter is null or coalesce(i.meter = p_meter, false)) as ok_meter,
      (p_tonality is null or p_tonality = any(regexp_split_to_array(coalesce(i.tonality, ''), ',\s*'))) as ok_tonality,
      ((p_year_min is null and p_year_max is null)
        or coalesce(i.span && int4range(coalesce(p_year_min, -100000), coalesce(p_year_max, 100000), '[]'), false)) as ok_year
    from public.song_search_index i
    where (p_song_ids is null or i.song_id = any(p_song_ids))
      and (not p_exclude_mine or not exists (
        select 1 from public.user_songs us where us.song_id = i.song_id and us.user_id = (select auth.uid())))
  ),
  scored as (
    select s.*,
      (not ok_genres)::int + (not ok_languages)::int + (not ok_themes)::int + (not ok_cultures)::int + (not ok_forms)::int
      + (not ok_occasions)::int + (not ok_communities)::int + (not ok_vibe)::int + (not ok_meter)::int
      + (not ok_tonality)::int + (not ok_year)::int as misses
    from song s
  ),
  -- A song counts for a filter when it passes all the others.
  used as (
    select d.dim, v.value, s.song_id
    from scored s
    cross join lateral (values
      ('genres', s.genres, s.ok_genres), ('languages', s.languages, s.ok_languages), ('themes', s.themes, s.ok_themes),
      ('cultures', s.cultures, s.ok_cultures), ('forms', s.forms, s.ok_forms), ('occasions', s.occasions, s.ok_occasions),
      ('communities', s.communities, s.ok_communities),
      ('vibes', array_remove(array[s.vibe], null), s.ok_vibe), ('meters', array_remove(array[s.meter], null), s.ok_meter),
      ('tonalities', regexp_split_to_array(s.tonality, ',\s*'), s.ok_tonality)
    ) d(dim, vals, ok)
    cross join lateral unnest(d.vals) v(value)
    where (s.misses = 0 or (s.misses = 1 and not d.ok)) and v.value <> ''
  ),
  tag_dim(type, dim) as (
    values ('genre', 'genres'), ('language', 'languages'), ('theme', 'themes'), ('culture', 'cultures'),
           ('form', 'forms'), ('occasion', 'occasions'), ('community', 'communities')
  ),
  above(tag_id, ancestor_id) as (
    select t.id, t.id from public.tags t join tag_dim d on d.type = t.type
    union
    select a.tag_id, r.related_tag_id
    from above a
    join public.tag_relations r on r.tag_id = a.ancestor_id and r.kind = 'parent'
    join public.tags child on child.id = r.tag_id
    join public.tags parent on parent.id = r.related_tag_id and parent.type = child.type
  ),
  tag_name as (
    select d.dim, t.name as value, up.name as counted_as
    from above a
    join public.tags t on t.id = a.tag_id
    join public.tags up on up.id = a.ancestor_id
    join tag_dim d on d.type = t.type
  ),
  counted as (
    select u.dim, coalesce(n.counted_as, u.value) as value, count(distinct u.song_id) as songs
    from used u
    left join tag_name n on n.dim = u.dim and n.value = u.value
    group by 1, 2
  ),
  listed as (
    select dim, jsonb_agg(jsonb_build_object('value', value, 'count', songs) order by songs desc, value collate "C") as options
    from counted group by dim
  )
  select jsonb_build_object(
    'total', (select count(*) from scored where misses = 0),
    'year_min', (select min(lower(span)) from scored),
    'year_max', (select max(lower(span)) from scored),
    'options', coalesce((select jsonb_object_agg(dim, options) from listed), '{}'::jsonb)
  );
$$;

revoke execute on function public.song_facets(uuid[], text[], text[], text[], text[], text[], text[], text[], text, text, text, integer, integer, boolean) from public;
grant execute on function public.song_facets(uuid[], text[], text[], text[], text[], text[], text[], text[], text, text, text, integer, integer, boolean) to anon, authenticated, service_role;
