-- The song, text and tune pages' "In" line: every songbook, hymnal or other
-- collection an entry is in, telling an exact setting (matched by song_id)
-- from a looser match (same words or same tune, matched by text_id/tune_id).
-- Call with whichever one id the page already has; a song's own text_id and
-- tune_id are looked up here, so the caller never needs to know them first.
create or replace function public.collection_entries_for(p_song_id uuid default null, p_text_id uuid default null, p_tune_id uuid default null)
returns jsonb
language sql stable
set search_path to 'public'
as $$
  with song as (
    select text_id, tune_id from public.songs where id = p_song_id
  ),
  wanted as (
    select
      p_song_id as song_id,
      coalesce((select text_id from song), p_text_id) as text_id,
      coalesce((select tune_id from song), p_tune_id) as tune_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'collection', co.name,
    'slug', co.slug,
    'kind', co.kind,
    'number', ce.number,
    'page', ce.page,
    'via', case when ce.song_id is not null and ce.song_id = w.song_id then 'song'
                when ce.text_id is not null and ce.text_id = w.text_id then 'text'
                else 'tune' end
  ) order by co.name, ce.id), '[]'::jsonb)
  from wanted w
  join public.collection_entries ce
    on (w.song_id is not null and ce.song_id = w.song_id)
    or (w.text_id is not null and ce.text_id = w.text_id)
    or (w.tune_id is not null and ce.tune_id = w.tune_id)
  join public.collections co on co.id = ce.collection_id
$$;

grant execute on function public.collection_entries_for(uuid, uuid, uuid) to anon, authenticated, service_role;
