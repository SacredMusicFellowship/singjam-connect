-- Migration 282: a traditional song's byline reads "Traditional Irish", not "Traditional · Irish".
--
-- The middle dot separates independent facts ("3 songs · 2 jams"); "Irish" describes the tradition,
-- so it reads as one phrase, the way songbooks credit it. Cards say "Trad. Irish" to match
-- (packages/core songSubtitle.ts), and "Words: R. Cooney · Music: Trad. Irish" keeps the dot
-- for what it separates. Only the separator changes: same arguments, result and grants.

create or replace function public.song_bylines(p_song_ids uuid[])
returns table (song_id uuid, byline text)
language sql
stable
as $$
  with ids as (
    select distinct unnest(p_song_ids) as id
  ),
  writers as (
    select w.song_id,
      bool_or(lower(p.name) = 'traditional') as traditional,
      string_agg(distinct p.name, ', ' order by p.name) filter (where lower(p.name) <> 'traditional') as named
    from (
      select sc.song_id, sc.person_id from ids join public.song_composers sc on sc.song_id = ids.id
      union
      select sl.song_id, sl.person_id from ids join public.song_lyricists sl on sl.song_id = ids.id
    ) w
    join public.people p on p.id = w.person_id
    group by w.song_id
  ),
  traditional_form as (
    select distinct st.song_id
    from ids join public.song_tags st on st.song_id = ids.id join public.tags t on t.id = st.tag_id
    where t.type = 'form'
      and t.name in ('Hymn', 'Nigun', 'Zemer', 'Piyyut', 'Psalm setting', 'Liturgical setting', 'Chant', 'Lined hymn', 'Carol')
  )
  select s.id, case
    when coalesce(s.known_by_recording, not (coalesce(w.traditional, false) or f.song_id is not null))
      then coalesce(nullif(trim(s.display_artist), ''), w.named)
    else coalesce(w.named, 'Traditional' || coalesce(' ' || o.origin, ''))
  end
  from ids
  join public.songs s on s.id = ids.id
  left join writers w on w.song_id = s.id
  left join traditional_form f on f.song_id = s.id
  left join public.song_origins(p_song_ids) o on o.song_id = s.id;
$$;
