const squash = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

const words = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[’'‘`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const NOT_THE_RECORDING = /\b(live|cover|karaoke|instrumental|reaction|tutorial|lesson|remix|8d|slowed|sped up|nightcore)\b/;

// A recording's YouTube link must be the artist's own upload: their channel, its
// auto-generated "<Artist> - Topic" channel, or its VEVO channel — and the video
// title must name the song (by any of its titles: "Erie Canal" is how Pete
// Seeger's record names "Low Bridge"). Covers, live cuts and fan uploads don't qualify.
export function isOfficialYouTubeUpload(
  video: { title?: string; channelTitle?: string },
  songTitle: string | string[],
  artistName: string,
): boolean {
  if (Array.isArray(songTitle)) return songTitle.some((t) => isOfficialYouTubeUpload(video, t, artistName));
  const artist = squash(artistName).replace(/^the/, "");
  // A search result missing its channel can't be shown to be the artist's own.
  const channel = squash(video.channelTitle ?? "").replace(/^the/, "");
  if (!artist) return false;
  const channelOk = [artist, `${artist}topic`, `${artist}vevo`, `${artist}official`].includes(channel);
  if (!channelOk) return false;
  const title = words(video.title ?? "");
  const titleWords = new Set(title.split(" "));
  const songWords = words(songTitle).split(" ").filter((w) => w && w !== "the");
  if (!songWords.length || !songWords.every((w) => titleWords.has(w))) return false;
  const extra = title.split(" ").filter((w) => !songWords.includes(w)).join(" ");
  return !NOT_THE_RECORDING.test(extra) || NOT_THE_RECORDING.test(songWords.join(" "));
}

export function youTubeVideoId(url: string | null | undefined): string | null {
  return url?.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|v|shorts)\/)([a-zA-Z0-9_-]{11})/)?.[1] ?? null;
}

export type ChannelPerformer =
  | { kind: "known"; artist: string }
  | { kind: "new"; artist: string }
  | { kind: "unclear"; channel: string };

// "M. Jacobson" and "Moshe Jacobson" are one person: same surname, same initial.
function samePerson(a: string, b: string): boolean {
  const wa = words(a).split(" "), wb = words(b).split(" ");
  if (wa.join(" ") === wb.join(" ")) return true;
  return wa.length > 1 && wb.length > 1 && wa.at(-1) === wb.at(-1) && wa[0][0] === wb[0][0];
}

// Who performs a video, from the channel that uploaded it. A channel named for
// an artist we have ("Green Day", "GreenDayVEVO", "Green Day - Topic") is that
// artist. An auto-generated "<Artist> - Topic" channel names a new artist,
// unless it's named for one of the song's writers: Topic channels follow a
// release's main credit, which for hymns and art songs is often the composer.
// A VEVO channel is only ever an artist's own, so it names a new artist too,
// spelled as the video title spells it ("JohnLegendVEVO", "John Legend - All of
// Me" → "John Legend"). Any other channel may only re-upload other people's
// records, so it's unclear.
export function performerFromChannel(channel: string, knownArtists: string[], writers: string[] = [], videoTitle = ""): ChannelPerformer {
  const trimmed = channel.trim();
  const topic = trimmed.toLowerCase().endsWith(" - topic") ? trimmed.slice(0, -" - topic".length).trim() || undefined : undefined;
  const key = squash(topic ?? trimmed).replace(/(vevo|official)$/, "").replace(/^the/, "");
  if (key) {
    const known = knownArtists.find((a) => squash(a).replace(/^the/, "") === key);
    if (known) return { kind: "known", artist: known };
  }
  // YouTube's catch-all Topic channels for records with no single artist.
  if (topic && !/^(release|various artists)$/i.test(topic) && !writers.some((w) => samePerson(w, topic))) return { kind: "new", artist: topic };
  const vevo = vevoArtist(trimmed, videoTitle);
  if (vevo && !writers.some((w) => samePerson(w, vevo))) return { kind: "new", artist: vevo };
  return { kind: "unclear", channel: trimmed };
}

function vevoArtist(channel: string, videoTitle: string): string | null {
  if (!channel.toLowerCase().endsWith("vevo")) return null;
  const base = channel.slice(0, -4).trim();
  const key = squash(base).replace(/^the/, "");
  if (!key) return null;
  const fromTitle = videoTitle.replace(/\s+/g, " ").split(/ [-–—|] /).map((part) => part.trim())
    .find((part) => squash(part).replace(/^the/, "") === key);
  return fromTitle ?? base.replace(/([a-z])([A-Z])/g, "$1 $2");
}

// Which of `artists` a video's title names ("Green Day - Basket Case (Lyrics)",
// "Karma Police, RadioHead"). Used when the channel is only an uploader. Null
// when none or more than one is named.
export function artistNamedInTitle(videoTitle: string, artists: string[]): string | null {
  const titleWords = ` ${words(videoTitle)} `;
  const titleSquashed = squash(videoTitle);
  const named = artists.filter((a) => {
    const w = words(a).replace(/^the /, "");
    const s = squash(a).replace(/^the/, "");
    return (!!w && titleWords.includes(` ${w} `)) || (s.length >= 8 && titleSquashed.includes(s));
  });
  return named.length === 1 ? named[0] : null;
}
