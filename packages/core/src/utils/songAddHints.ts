import { isSameArtistName } from "./sameSong";
import { parseRecordingLink } from "./recordingLink";
import { isScoreUrl } from "./chordCharts";
import { fetchAllRows } from "./fetchAllRows";

// What the person adding a song can tell us beyond its title and artist. All
// optional; each is a hint to enrichment, never a fact on its own.

// "How do you know it?" comes right under the title, and each answer brings up
// one more field. No answer shows the artist field, as a recording is the usual case.
export const KNOWN_AS = [
  { value: "recording", label: "A recording", field: "artist" },
  { value: "traditional", label: "Traditional or folk", field: "origin" },
  { value: "hymn", label: "Hymn, carol or worship", field: "hymn_tune" },
  { value: "show", label: "A show or film", field: "show" },
  { value: "prayer", label: "Prayer or chant (Jewish, Sufi, kirtan…)", field: "community" },
] as const;

export type KnownAs = (typeof KNOWN_AS)[number]["value"];
export type AddHintField = (typeof KNOWN_AS)[number]["field"];

export const ADD_HINT_FIELDS: Record<AddHintField, { label: string; placeholder: string }> = {
  artist: { label: "Recording artist", placeholder: "e.g. Creedence Clearwater Revival" },
  origin: { label: "Where does it come from?", placeholder: "e.g. Irish, Appalachian, Ladino" },
  hymn_tune: { label: "Tune name", placeholder: "e.g. New Britain, Old Hundredth" },
  show: { label: "Which show or film?", placeholder: "e.g. Fiddler on the Roof" },
  community: { label: "Who sings it?", placeholder: "e.g. Jewish, Sufi, Sikh" },
};

// The field an answer brings up; no answer yet means a recording's artist.
export function addHintField(knownAs: KnownAs | null | undefined): AddHintField {
  return KNOWN_AS.find((k) => k.value === knownAs)?.field ?? "artist";
}

// Up to `limit` names that start with, then contain, what was typed.
export function suggestNames(names: string[], typed: string, limit = 5): string[] {
  const q = typed.trim().toLowerCase();
  if (!q) return [];
  const starts = names.filter((n) => n.toLowerCase().startsWith(q));
  const contains = names.filter((n) => !n.toLowerCase().startsWith(q) && n.toLowerCase().includes(q));
  return [...starts, ...contains].filter((n) => n.toLowerCase() !== q).slice(0, limit);
}

// A link to a version someone sings it like: a YouTube video, a Spotify track,
// or a score page (Hymnary, Dil Beyti…).
export function isVersionLink(raw: string | null | undefined): boolean {
  return !!raw?.trim() && (!!parseRecordingLink(raw) || isScoreUrl(raw.trim()));
}

export type SongAddHints = {
  known_as?: KnownAs;
  // How the person says it starts: kept as the first line only once lyrics or a hymnal hold it.
  first_line?: string;
  // The answer's extra field: where a traditional song comes from, a hymn's
  // tune, the show it's from, or the community that sings a prayer or chant.
  origin?: string;
  hymn_tune?: string;
  show?: string;
  community?: string;
  // A version they sing it like (recording or score).
  version_url?: string;
  // Tag names of the jam the song was added for ("Christmas", "Christian").
  context?: string[];
  // Set by the server, never the client: added as another tune of a text we
  // hold, identified by the recording link given with it. The tune name is what
  // the person called it when it matched no tune we have.
  other_tune?: true;
  tune?: string;
};

// A tune name someone typed, or null when it's too short or long to be one.
export function cleanTuneName(input: unknown): string | null {
  const name = typeof input === "string" ? input.trim().replace(/\s+/g, " ") : "";
  return name.length >= 2 && name.length <= 80 ? name : null;
}

const KNOWN = new Set<string>(KNOWN_AS.map((k) => k.value));

const short = (v: unknown, max = 80): string | null => {
  const t = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  return t.length >= 2 && t.length <= max ? t : null;
};

export function parseAddHints(
  input: { known_as?: unknown; first_line_hint?: unknown; hint?: unknown; version_url?: unknown },
  context: string[] = []
): SongAddHints | null {
  const hints: SongAddHints = {};
  if (typeof input.known_as === "string" && KNOWN.has(input.known_as)) hints.known_as = input.known_as as KnownAs;
  const line = typeof input.first_line_hint === "string" ? input.first_line_hint.trim().replace(/\s+/g, " ") : "";
  if (line.length >= 3 && line.length <= 200) hints.first_line = line;
  // The extra field belongs to the answer given; the artist travels as the song's artist.
  const field = hints.known_as ? addHintField(hints.known_as) : null;
  const value = short(input.hint);
  if (field && field !== "artist" && value) hints[field] = value;
  if (typeof input.version_url === "string" && isVersionLink(input.version_url)) hints.version_url = input.version_url.trim();
  const ctx = [...new Set(context.map((c) => c.trim()).filter(Boolean))].slice(0, 8);
  if (ctx.length) hints.context = ctx;
  return Object.keys(hints).length ? hints : null;
}

// Spotify credits some tracks to "Traditional" or "Various Artists": a credit,
// not a performer, so it never becomes the song's recording artist.
const PLACEHOLDER_ARTISTS = /^(traditional|trad|anonymous|anon|unknown|unknown artists?|various|various artists|traditional (carol|folk|hymn|song))$/;
export function isPlaceholderArtist(name: string | null | undefined): boolean {
  return !!name && PLACEHOLDER_ARTISTS.test(name.trim().toLowerCase().replace(/\.$/, ""));
}

// Lines added to the enrichment prompt.
export function addHintLines(hints: SongAddHints | null | undefined, artist: string | null): string[] {
  if (!hints) return [];
  const cover = artist ? `; ${artist}'s recording is one version of it, so describe the song itself` : "";
  const lines: string[] = [];
  if (hints.known_as === "traditional") lines.push(`The person adding it says it's a traditional or folk song${cover}.`);
  if (hints.known_as === "hymn") lines.push(`The person adding it says it's a hymn, carol or worship song${cover}.`);
  if (hints.known_as === "show") lines.push(hints.show ? `The person adding it says it's from the show or film "${hints.show}" (check it).` : "The person adding it says it's from a stage show or film.");
  if (hints.known_as === "prayer")
    lines.push(`The person adding it says it's a prayer or chant${hints.community ? ` sung by the ${hints.community} community` : ""}; describe the liturgical or devotional text, not a pop recording.`);
  if (hints.origin) lines.push(`They say it comes from: ${hints.origin} (from memory, may be inexact).`);
  if (hints.hymn_tune) lines.push(`They sing it to the tune they call "${hints.hymn_tune}".`);
  if (hints.version_url) lines.push(`They sing it like this version: ${hints.version_url}`);
  if (hints.known_as === "recording" && artist) lines.push(`The person adding it knows it from ${artist}'s recording.`);
  if (hints.first_line) lines.push(`They say it starts: "${hints.first_line}" (from memory, may be inexact).`);
  if (hints.context?.length) lines.push(`It was added for an event tagged: ${hints.context.join(", ")}.`);
  if (hints.other_tune)
    lines.push(`These words are sung here to a different tune from the usual one${hints.tune ? ` (they call it "${hints.tune}")` : ""}; describe the words, not any one melody.`);
  return lines;
}

const norm = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'‘`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// The remembered first line counts once printed words hold it: the recording's
// lyrics, or a hymnal's first line that begins with it.
export function confirmedFirstLine(hint: string | undefined, lyrics: string | null, hymnalFirstLines: string[]): string | null {
  const h = hint ? norm(hint) : "";
  if (h.length < 12) return null;
  if (lyrics && ` ${norm(lyrics)} `.includes(` ${h} `)) return hint!;
  return hymnalFirstLines.some((l) => ` ${norm(l)} `.startsWith(` ${h} `) || ` ${h} `.startsWith(` ${norm(l)} `)) ? hint! : null;
}

export type SpellingNote = { tone: "info" | "warning"; text: string };

// What the add form says about spelling under "Is this the song?". `artist_known`
// is the lookup's word that Spotify or our library knows the artist.
export function addSongSpellingNote(
  typedArtist: string,
  match: { artist: string | null; artist_known?: boolean; spotify_url: string | null; existing: unknown },
): SpellingNote | null {
  const typed = typedArtist.trim();
  if (!typed || isPlaceholderArtist(typed) || match.existing) return null;
  if (match.artist_known === false)
    return { tone: "warning", text: `We couldn't find “${typed}” on Spotify or in our library. Check the spelling before adding.` };
  if (match.artist && !isSameArtistName(match.artist, typed)) return { tone: "info", text: `You typed “${typed}”.` };
  if (match.artist_known && !match.spotify_url)
    return { tone: "warning", text: "We couldn't find this song on Spotify. Check the title's spelling before adding." };
  return null;
}

// The names an extra field suggests as the person types: cultures, communities,
// shows or tunes we already hold. A name they type that isn't here still goes in as a hint.
export async function loadAddHintSuggestions(db: any, field: AddHintField): Promise<string[]> {
  if (field === "artist") return [];
  const rows = await fetchAllRows<{ name: string | null }>((from, to) => {
    if (field === "show") return db.from("productions").select("name").order("name").order("id").range(from, to);
    if (field === "hymn_tune") return db.from("tunes").select("name").not("name", "is", null).order("name").order("id").range(from, to);
    const type = field === "origin" ? "culture" : "community";
    return db.from("tags").select("name").eq("type", type).order("name").order("id").range(from, to);
  });
  return [...new Set(rows.map((r) => r.name).filter((n): n is string => !!n))];
}
