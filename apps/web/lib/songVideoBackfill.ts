import { artistNamedInTitle, MAX_RECORDINGS, performerFromChannel } from "@singjam/core";

export type SongWithVideo = {
  id: string;
  title: string;
  videoId: string;
  versions: { artist: string; videoId: string | null }[];
  writers?: string[];
};

export type VideoInfo = { channel: string; title: string } | null;

export type VideoPlan =
  | { action: "fill"; artist: string }
  | { action: "add"; artist: string; newArtist: boolean }
  | { action: "drop"; reason: "same artist has a video" | "video gone" }
  | { action: "ask"; reason: "unclear channel" | "at the version cap"; channel: string; artist?: string };

// Where a song's own video goes now that every video belongs to a version.
// `video` is null when YouTube no longer serves it.
export function planSongVideo(song: SongWithVideo, video: VideoInfo, knownArtists: string[]): VideoPlan {
  if (!video) return { action: "drop", reason: "video gone" };
  const performer = performerFromChannel(video.channel, knownArtists, song.writers);
  // An uploader's copy of a recording the song already lists, by its title.
  const artist = performer.kind === "unclear" ? artistNamedInTitle(video.title, song.versions.map((v) => v.artist)) : performer.artist;
  if (!artist) {
    const suggested = artistNamedInTitle(video.title, knownArtists);
    return { action: "ask", reason: "unclear channel", channel: video.channel, ...(suggested ? { artist: suggested } : {}) };
  }
  const version = song.versions.find((v) => v.artist === artist);
  if (version) return version.videoId ? { action: "drop", reason: "same artist has a video" } : { action: "fill", artist };
  if (song.versions.length >= MAX_RECORDINGS) {
    return { action: "ask", reason: "at the version cap", channel: video.channel, artist };
  }
  return { action: "add", artist, newArtist: performer.kind === "new" };
}

const sql = (s: string) => `'${s.replace(/'/g, "''")}'`;
const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

// A data migration that does nothing where the songs don't exist (local and CI
// databases), and marks each link confirmed so the hourly YouTube job keeps it.
export function videoMigrationSql(rows: { song: SongWithVideo; plan: VideoPlan }[], header: string): string {
  const fills = rows.flatMap(({ song, plan }) => (plan.action === "fill" ? [`(${sql(song.id)}, ${sql(plan.artist)}, ${sql(watchUrl(song.videoId))})`] : []));
  const adds = rows.flatMap(({ song, plan }) => (plan.action === "add" ? [`(${sql(song.id)}, ${sql(plan.artist)}, ${sql(watchUrl(song.videoId))})`] : []));
  const parts = [header];
  if (fills.length) {
    parts.push(`update public.song_recording_artists sra
set youtube_url = v.url, youtube_ok = true
from (values
  ${fills.join(",\n  ")}
) v(song_id, artist, url)
join public.artists a on a.name = v.artist
where sra.song_id = v.song_id::uuid and sra.artist_id = a.id and sra.youtube_url is null;`);
  }
  if (adds.length) {
    const values = `(values
  ${adds.join(",\n  ")}
) v(song_id, artist, url)`;
    parts.push(`insert into public.artists (name)
select distinct v.artist from ${values}
where exists (select 1 from public.songs s where s.id = v.song_id::uuid)
on conflict (name) do nothing;`);
    parts.push(`insert into public.song_recording_artists (song_id, artist_id, position, youtube_url, youtube_ok)
select s.id, a.id,
  coalesce((select max(position) from public.song_recording_artists x where x.song_id = s.id), 0) + 1,
  v.url, true
from ${values}
join public.songs s on s.id = v.song_id::uuid
join public.artists a on a.name = v.artist
on conflict (song_id, artist_id) do nothing;`);
  }
  return parts.join("\n\n") + "\n";
}
