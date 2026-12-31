-- Three fixes to related songs and song deletes. No table or data changes, and safe with the
-- code already live.
--
-- 1. song_melodies orders related songs best known first for everyone. It counted user_songs as
--    the caller, and visitors can't read that table, so visitors (and saved song pages, which
--    are built as a visitor) got alphabetical order. It now uses song_popularity_for
--    (migration 140), which returns only the count.
-- 2. song_melodies lists songs on the same tune when neither has a text. Two empty text_ids
--    used to count as the same text. Otherwise as in migration 323.
-- 3. refresh_song_search_index: a rebuild of every song skips songs that are being deleted at
--    that moment. The rebuild waited for the delete's rows while the delete waited for the
--    rebuild's lock, so Postgres cancelled one of them ("deadlock detected"). Otherwise as in
--    migration 321.
--
-- If such a delete is then rolled back, that song's index row keeps its earlier values until the
-- song next changes or the index is rebuilt.
--
-- Undo: a migration with song_melodies as in migration 323 and refresh_song_search_index as in
-- migration 321.

create or replace function public.song_melodies(p_song_id uuid)
returns jsonb
language sql stable
set search_path to 'public'
as $$
  with cur as (
    select s.id, s.text_id, s.tune_id, coalesce(tu.fixed_melody, true) as fixed
    from public.songs s left join public.tunes tu on tu.id = s.tune_id
    where s.id = p_song_id
  ),
  other as (
    select s.id from cur join public.songs s on s.text_id = cur.text_id and s.id <> cur.id
  ),
  same as (
    select s.id from cur join public.songs s on s.tune_id = cur.tune_id and s.id <> cur.id and cur.fixed
    where s.text_id is null or s.text_id is distinct from cur.text_id
  ),
  -- No row when the song has neither, so song_cards isn't called at all.
  related as (
    select array_agg(id) as ids from (select id from other union select id from same) r having count(*) > 0
  ),
  item as (
    select s.id, jsonb_build_object(
      'song_id', s.id, 'slug', s.slug, 'title', s.title, 'display_artist', s.display_artist,
      'tune', tu.name, 'tune_slug', tu.slug,
      'card', c.card,
      'viewer_confidence', (select us.confidence from public.user_songs us where us.song_id = s.id and us.user_id = (select auth.uid()))
    ) as j,
    s.title, coalesce(p.user_count, 0) as pop
    from related
    cross join lateral public.song_cards(related.ids) c
    join public.songs s on s.id = c.song_id
    left join public.tunes tu on tu.id = s.tune_id
    left join public.song_popularity_for(related.ids) p on p.song_id = s.id
  )
  select jsonb_build_object(
    'other_melodies', coalesce((select jsonb_agg(i.j order by i.pop desc, i.title, i.id) from other o join item i on i.id = o.id), '[]'::jsonb),
    'same_tune', coalesce((select jsonb_agg(i.j order by i.pop desc, i.title, i.id) from same o join item i on i.id = o.id), '[]'::jsonb),
    'known_tune', (
      select jsonb_build_object('title', s.title, 'slug', s.slug, 'confidence', us.confidence)
      from cur
      join public.songs s on s.tune_id = cur.tune_id and s.id <> cur.id and cur.fixed
      join public.user_songs us on us.song_id = s.id and us.user_id = (select auth.uid()) and us.confidence in ('lead', 'support')
      order by (us.confidence = 'lead') desc, s.title, s.id
      limit 1)
  )
  from cur;
$$;

create or replace function public.refresh_song_search_index(p_song_ids uuid[] default null)
returns integer
language plpgsql
security definer
set search_path to 'public'
set plan_cache_mode to 'force_custom_plan'
as $$
declare
  n integer;
  every_song boolean := p_song_ids is null;
begin
  if p_song_ids is not null and cardinality(p_song_ids) = 0 then
    return 0;
  end if;

  perform public.lock_song_search_rows(p_song_ids);

  -- Leave out songs another transaction is deleting or readdressing right now: it holds rows
  -- this rebuild would wait for, and is itself waiting for the lock above. Its own triggers
  -- update the index once this commits.
  if every_song then
    p_song_ids := array(select l.id from (select s.id from public.songs s for key share skip locked) l);
  end if;

  delete from public.song_search_index i
  where (every_song or i.song_id = any(p_song_ids))
    and not exists (select 1 from public.songs s where s.id = i.song_id);

  with recursive ids as (
    select s.id from public.songs s
    where p_song_ids is null or s.id = any(p_song_ids)
  ),
  direct(song_id, tag_id) as (
    select st.song_id, st.tag_id from ids join public.song_tags st on st.song_id = ids.id
    union
    select s.id, tt.tag_id from ids join public.songs s on s.id = ids.id join public.tune_tags tt on tt.tune_id = s.tune_id
    union
    select s.id, xt.tag_id from ids join public.songs s on s.id = ids.id join public.text_tags xt on xt.text_id = s.text_id
  ),
  expanded(song_id, tag_id) as (
    select song_id, tag_id from direct
    union
    select e.song_id, r.related_tag_id
    from expanded e join public.tag_relations r on r.tag_id = e.tag_id and r.kind = 'parent'
  ),
  tag_sets as (
    select song_id, array_agg(tag_id order by tag_id) as tag_ids from expanded group by song_id
  ),
  words as (
    select w.song_id, string_agg(w.t, ' ') as t
    from (
      select sat.song_id, sat.title as t from ids join public.song_alternate_titles sat on sat.song_id = ids.id
      union all
      select sc.song_id, p.name from ids join public.song_composers sc on sc.song_id = ids.id join public.people p on p.id = sc.person_id
      union all
      select sl.song_id, p.name from ids join public.song_lyricists sl on sl.song_id = ids.id join public.people p on p.id = sl.person_id
      union all
      select ra.song_id, a.name from ids join public.song_recording_artists ra on ra.song_id = ids.id join public.artists a on a.id = ra.artist_id
      union all
      select sp.song_id, pr.name from ids join public.song_productions sp on sp.song_id = ids.id join public.productions pr on pr.id = sp.production_id
      union all
      select s.id, tu.name from ids join public.songs s on s.id = ids.id join public.tunes tu on tu.id = s.tune_id
      union all
      select s.id, tt.title from ids join public.songs s on s.id = ids.id join public.text_titles tt on tt.text_id = s.text_id
    ) w
    where w.t is not null
    group by w.song_id
  ),
  pop as (
    select us.song_id, count(*) as n from ids join public.user_songs us on us.song_id = ids.id group by us.song_id
  ),
  list as (
    select array_agg(id) as a from ids
  )
  insert into public.song_search_index as i (
    song_id, title, vibe, tonality, meter,
    genres, languages, themes, cultures, forms, occasions, communities,
    tag_ids, tonalities, span, popularity, search_text, refreshed_at
  )
  select
    s.id, s.title, s.vibe, s.tonality, s.meter,
    t.genres, t.languages, t.themes, t.cultures, t.forms, t.occasions, t.communities,
    coalesce(ts.tag_ids, '{}'),
    coalesce((select array_agg(distinct lower(k)) from unnest(regexp_split_to_array(coalesce(s.tonality, ''), ',\s*')) k where k <> ''), '{}'),
    y.span,
    coalesce(pop.n, 0),
    lower(concat_ws(' ', s.title, s.first_line, s.hook, s.display_artist, w.t)),
    now()
  from public.songs s
  join public.song_tag_arrays((select a from list)) t on t.song_id = s.id
  join public.song_years((select a from list)) y on y.song_id = s.id
  left join tag_sets ts on ts.song_id = s.id
  left join words w on w.song_id = s.id
  left join pop on pop.song_id = s.id
  where p_song_ids is null or s.id = any(p_song_ids)
  on conflict (song_id) do update set
    title = excluded.title, vibe = excluded.vibe, tonality = excluded.tonality, meter = excluded.meter,
    genres = excluded.genres, languages = excluded.languages, themes = excluded.themes,
    cultures = excluded.cultures, forms = excluded.forms, occasions = excluded.occasions,
    communities = excluded.communities, tag_ids = excluded.tag_ids, tonalities = excluded.tonalities,
    span = excluded.span, popularity = excluded.popularity, search_text = excluded.search_text,
    refreshed_at = excluded.refreshed_at
  -- Rows that haven't changed aren't rewritten, so a full rebuild after a batch only
  -- writes the songs the batch touched.
  where (i.title, i.vibe, i.tonality, i.meter, i.genres, i.languages, i.themes, i.cultures, i.forms,
         i.occasions, i.communities, i.tag_ids, i.tonalities, i.span, i.popularity, i.search_text)
    is distinct from
        (excluded.title, excluded.vibe, excluded.tonality, excluded.meter, excluded.genres, excluded.languages,
         excluded.themes, excluded.cultures, excluded.forms, excluded.occasions, excluded.communities,
         excluded.tag_ids, excluded.tonalities, excluded.span, excluded.popularity, excluded.search_text);

  get diagnostics n = row_count;
  return n;
end;
$$;
