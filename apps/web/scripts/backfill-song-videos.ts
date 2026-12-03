// Moves each song's own YouTube link (songs.youtube_url) onto a version, since
// every link belongs to a recording. It only reads the database: it writes a
// report for review and a data migration that does the move once applied.
// oEmbed is free, so no YouTube quota is spent.
//   cd apps/web
//   npx tsx --env-file=.env.local scripts/backfill-song-videos.ts --report report.md --migration ../../supabase/migrations/268_song_videos_onto_versions.sql
// --answers answers.json maps a song id to the artist Ben named for an unclear
// channel ({ "<song id>": "Artist Name" }); those songs are then added as versions.
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { fetchAllRows, youTubeVideoId } from "@singjam/core";
import { planSongVideo, videoMigrationSql, type SongWithVideo, type VideoInfo, type VideoPlan } from "@/lib/songVideoBackfill";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const reportPath = flag("report");
const migrationPath = flag("migration");
const answers: Record<string, string> = flag("answers") ? JSON.parse(readFileSync(flag("answers")!, "utf8")) : {};

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

type SongRow = {
  id: string;
  title: string;
  youtube_url: string;
  song_recording_artists: { youtube_url: string | null; artists: { name: string } | null }[];
};

const songRows = await fetchAllRows<SongRow>((from, to) =>
  admin
    .from("songs")
    .select("id, title, youtube_url, song_recording_artists(youtube_url, artists(name))")
    .not("youtube_url", "is", null)
    .neq("youtube_url", "")
    .order("id")
    .range(from, to) as unknown as PromiseLike<{ data: SongRow[] | null; error: unknown }>,
);
const artistRows = await fetchAllRows<{ name: string }>((from, to) => admin.from("artists").select("name").order("id").range(from, to));
const knownArtists = artistRows.map((a) => a.name);

const songs: SongWithVideo[] = [];
let alreadyOnVersion = 0;
const unparseable: SongRow[] = [];
for (const r of songRows) {
  const videoId = youTubeVideoId(r.youtube_url);
  if (!videoId) {
    unparseable.push(r);
    continue;
  }
  const versions = r.song_recording_artists.map((v) => ({ artist: v.artists?.name ?? "", videoId: youTubeVideoId(v.youtube_url) }));
  if (versions.some((v) => v.videoId === videoId)) {
    alreadyOnVersion++;
    continue;
  }
  songs.push({ id: r.id, title: r.title, videoId, versions });
}

async function oEmbed(videoId: string): Promise<VideoInfo> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const res = await fetch(`https://www.youtube.com/oembed?${new URLSearchParams({ url, format: "json" })}`, { signal: AbortSignal.timeout(10_000) });
  if (res.status === 404 || res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error(`oEmbed ${res.status} for ${videoId}`);
  const json = await res.json();
  return { channel: String(json.author_name ?? ""), title: String(json.title ?? "") };
}

const rows: { song: SongWithVideo; video: VideoInfo; plan: VideoPlan }[] = [];
for (const song of songs) {
  const video = await oEmbed(song.videoId);
  let plan = planSongVideo(song, video, knownArtists);
  const answer = answers[song.id];
  if (answer && plan.action === "ask" && plan.reason === "unclear channel") {
    plan = planSongVideo(song, { channel: answer, title: video?.title ?? "" }, [...knownArtists, answer]);
    if (plan.action === "add") plan = { ...plan, newArtist: !knownArtists.includes(plan.artist) };
  }
  rows.push({ song, video, plan });
}

const md = (s: string) => s.replace(/\|/g, "\\|");
const line = ({ song, video, plan }: (typeof rows)[number]) =>
  `| ${md(song.title)} | [${md(video?.title ?? "gone")}](https://www.youtube.com/watch?v=${song.videoId}) | ${md(video?.channel ?? "—")} | ${md(
    "artist" in plan && plan.artist ? plan.artist : "—",
  )} | ${md(song.versions.map((v) => v.artist).join(" · ") || "—")} | \`${song.id}\` |`;
const section = (title: string, list: typeof rows) =>
  list.length ? [`## ${title} (${list.length})`, "", "| Song | Video | Channel | Artist (suggested, for unclear channels) | Versions now | Song id |", "|---|---|---|---|---|---|", ...list.map(line), ""] : [];
const by = (f: (p: VideoPlan) => boolean) => rows.filter((r) => f(r.plan));

const report = [
  `# Song videos onto versions — dry run ${new Date().toISOString().slice(0, 10)}`,
  "",
  `${songRows.length} songs have their own video. ${alreadyOnVersion} are already on a version, ${unparseable.length} aren't YouTube links, ${rows.length} are planned here.`,
  "",
  ...section("Unclear channel: preview only, not saved", by((p) => p.action === "ask" && p.reason === "unclear channel")),
  ...section("At the 4-version cap", by((p) => p.action === "ask" && p.reason === "at the version cap")),
  ...section("New version, new artist", by((p) => p.action === "add" && p.newArtist)),
  ...section("New version, artist we have", by((p) => p.action === "add" && !p.newArtist)),
  ...section("Video onto the matching version", by((p) => p.action === "fill")),
  ...section("Dropped: that artist's version already has a video", by((p) => p.action === "drop" && p.reason === "same artist has a video")),
  ...section("Dropped: video gone", by((p) => p.action === "drop" && p.reason === "video gone")),
  ...(unparseable.length ? [`## Not a YouTube link (${unparseable.length})`, "", ...unparseable.map((r) => `- ${r.title} · ${r.youtube_url}`), ""] : []),
].join("\n");

if (reportPath) writeFileSync(reportPath, report);
else console.log(report);

if (migrationPath) {
  const header = `-- Every YouTube link belongs to a version. Moves songs' own videos
-- (songs.youtube_url) onto versions, from scripts/backfill-song-videos.ts.
-- The performer is the uploading channel's artist, or the one Ben named for an
-- unclear channel. Links are marked confirmed (youtube_ok) so the hourly YouTube
-- job keeps them. Does nothing where the songs don't exist (local and CI).`;
  writeFileSync(migrationPath, videoMigrationSql(rows, header));
}
console.error(Object.entries(Object.groupBy(rows, (r) => `${r.plan.action}${"reason" in r.plan ? `: ${r.plan.reason}` : ""}`)).map(([k, v]) => `${k}: ${v!.length}`).join("\n"));
