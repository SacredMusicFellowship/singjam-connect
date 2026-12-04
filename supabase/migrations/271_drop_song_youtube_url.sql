do $$
begin
  lock table public.songs, public.song_recording_artists in share row exclusive mode;
  -- The reviewed backfill deliberately replaced or retired some legacy URLs.
  -- Keep the column if any song with a legacy link still lacks a version video.
  if exists (
    select 1
    from public.songs s
    where nullif(btrim(s.youtube_url), '') is not null
      and not exists (
        select 1
        from public.song_recording_artists r
        where r.song_id = s.id
          and r.youtube_url ~ '(?:youtu\.be/|[?&]v=|/(?:embed|v|shorts)/)[a-zA-Z0-9_-]{11}'
      )
  ) then
    raise exception 'Cannot drop songs.youtube_url while legacy links are missing from recording versions';
  end if;

  drop trigger reject_legacy_song_video on public.songs;
  drop function public.reject_legacy_song_video();
  alter table public.songs drop column youtube_url;
end;
$$;
