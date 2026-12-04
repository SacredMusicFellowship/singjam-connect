// What a search box query can carry besides a title: "Jolene - Dolly Parton",
// "Jolene by Dolly Parton", or a pasted video whose title names its artist.

export type TitleArtist = { title: string; artist: string };

// Split at the first " - " (any dash, spaces around it); null when either side is empty.
function atDash(text: string): [string, string] | null {
  const at = text.search(/\s[-–—]\s/);
  if (at < 0) return null;
  const left = text.slice(0, at).trim(), right = text.slice(at + 3).trim();
  return left && right ? [left, right] : null;
}

// "Title - Artist" (any dash with spaces around it) or "Title by Artist".
// Search tries the whole query first, so "Stand by Me" is never split while it
// finds the song.
export function splitTitleArtist(q: string): TitleArtist | null {
  const text = q.trim();
  const dash = atDash(text);
  if (dash) return { title: dash[0], artist: dash[1] };
  const by = text.toLowerCase().lastIndexOf(" by ");
  if (by > 0 && by + 4 < text.length) return { title: text.slice(0, by).trim(), artist: text.slice(by + 4).trim() };
  return null;
}

const BRACKETED = /[([][^()[\]]*[)\]]/g;
const VIDEO_LABEL = /\b(?:official|video|audio|lyrics?|visuali[sz]er|hd|hq|4k|remaster(?:ed)?)\b/i;

// A YouTube video's title and channel as a song's title and artist. Music
// videos are named "Artist - Title (Official Video)"; otherwise the channel
// ("Dolly Parton - Topic", "DollyPartonVEVO") is the artist.
export function videoTitleArtist(videoTitle: string, channel: string): TitleArtist {
  const title = videoTitle.replace(BRACKETED, (part) => (VIDEO_LABEL.test(part) ? "" : part)).replace(/\s+/g, " ").trim();
  const dash = atDash(title);
  if (dash) return { title: dash[1], artist: dash[0] };
  let artist = channel.trim();
  for (const suffix of [" - Topic", "VEVO", "Official"])
    if (artist.toLowerCase().endsWith(suffix.toLowerCase())) artist = artist.slice(0, -suffix.length).trim();
  return { title, artist };
}
