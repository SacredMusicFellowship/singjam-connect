insert into public.artists (name)
values ('Unknown recording artist')
on conflict (name) do nothing;

insert into public.song_recording_artists (song_id, artist_id, position, youtube_url, youtube_ok)
select s.id, a.id,
  coalesce((select max(r.position) from public.song_recording_artists r where r.song_id = s.id), -1) + 1,
  s.youtube_url, true
from public.songs s
join public.tunes t on t.id = s.tune_id
join public.artists a on a.name = 'Unknown recording artist'
where (s.title, t.name) in (
  ('Hinei Ma Tov', 'Hinei Ma Tov (Jacobson)'),
  ('Yedid Nefesh', 'Yedid Nefesh (Zweig)')
)
and s.youtube_url is not null
on conflict (song_id, artist_id) do update
set youtube_url = excluded.youtube_url, youtube_ok = true
where song_recording_artists.youtube_url is null;

create function public.reject_legacy_song_video()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.youtube_url is not null then
    raise exception 'YouTube links belong on recording versions' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger reject_legacy_song_video
before insert or update of youtube_url on public.songs
for each row execute function public.reject_legacy_song_video();
