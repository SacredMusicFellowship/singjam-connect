import { isSameArtistName } from "./sameSong";
import { parseRecordingLink } from "./recordingLink";
import { isScoreUrl } from "./chordCharts";
import { fetchAllRows } from "./fetchAllRows";

// What the person adding a song can tell us beyond its title and artist. All
// optional; each is a hint to enrichment, never a fact on its own.

// The recording artist and writers are always asked. Under them, "Is it any of
// these?" can be ticked several times, and each tick brings up its own field.
export const KNOWN_AS = [
  { value: "traditional", label: "Traditional or folk", field: "origin" },
  { value: "hymn", label: "A hymn", field: "hymn_tune" },
  { value: "show", label: "From a show or film", field: "show" },
  { value: "community", label: "From a faith community", field: "community" },
] as const;

export type KnownAs = (typeof KNOWN_AS)[number]["value"];
export type AddHintField = "artist" | (typeof KNOWN_AS)[number]["field"];
// Fields that take only a tag we already hold.
export const LIST_ONLY_FIELDS = ["origin", "community"] as const;
export type ListOnlyField = (typeof LIST_ONLY_FIELDS)[number];

export const ADD_HINT_FIELDS: Record<AddHintField, { label: string; placeholder: string }> = {
  artist: { label: "Recording artist", placeholder: "Who sings it, e.g. Creedence Clearwater Revival" },
  origin: { label: "Which culture?", placeholder: "Start typing, e.g. Irish, Appalachian, Mexican" },
  hymn_tune: { label: "Tune name", placeholder: "e.g. New Britain, Old Hundredth" },
  show: { label: "Which show or film?", placeholder: "e.g. Fiddler on the Roof" },
  community: { label: "Which tradition?", placeholder: "Start typing, e.g. Jewish, Sufi, Sikh" },
};
export const WRITERS_FIELD = { label: "Songwriters or composers", placeholder: "Who wrote it, e.g. Dolly Parton" };

// The field a tick brings up.
export function addHintField(knownAs: KnownAs): AddHintField {
  return KNOWN_AS.find((k) => k.value === knownAs)!.field;
}

// A list-only answer as we hold it, or null when it isn't one of ours.
export function listedName(names: readonly string[], typed: string | null | undefined): string | null {
  const t = typed?.trim().toLowerCase();
  return (t && names.find((n) => n.toLowerCase() === t)) || null;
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
  // The ticks. Songs added before ticks could be combined hold one `known_as`
  // ("prayer" was the community tick, "recording" no tick): read both with hintKinds.
  kinds?: KnownAs[];
  known_as?: string;
  // Who they say wrote it: checked against MusicBrainz, Wikidata or the NLI, never saved on its own.
  writers?: string;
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
  // Set by the server: added from a tune's page as other words sung to that
  // tune (named in tune), so the music is the tune's and only the words are looked up.
  other_words?: true;
};

// A tune name someone typed, or null when it's too short or long to be one.
export function cleanTuneName(input: unknown): string | null {
  const name = typeof input === "string" ? input.trim().replace(/\s+/g, " ") : "";
  return name.length >= 2 && name.length <= 80 ? name : null;
}

const KNOWN = new Set<string>(KNOWN_AS.map((k) => k.value));
const LEGACY_KIND: Record<string, KnownAs> = { prayer: "community" };

export function hintKinds(hints: SongAddHints | null | undefined): KnownAs[] {
  if (!hints) return [];
  if (hints.kinds) return hints.kinds;
  const k = hints.known_as ? LEGACY_KIND[hints.known_as] ?? hints.known_as : null;
  return k && KNOWN.has(k) ? [k as KnownAs] : [];
}

const short = (v: unknown, max = 80): string | null => {
  const t = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  return t.length >= 2 && t.length <= max ? t : null;
};

// What the add form sends: `kinds` (the ticks) and `hints` (each tick's field),
// or from an app built before ticks, one `known_as` and its `hint`. A list-only
// field keeps only a name in `lists`, in our spelling.
export function parseAddHints(
  input: { kinds?: unknown; hints?: unknown; known_as?: unknown; hint?: unknown; writers_hint?: unknown; first_line_hint?: unknown; version_url?: unknown },
  context: string[] = [],
  lists: Partial<Record<ListOnlyField, readonly string[]>> = {},
): SongAddHints | null {
  const hints: SongAddHints = {};
  const sentKinds = Array.isArray(input.kinds) ? input.kinds : typeof input.known_as === "string" ? [LEGACY_KIND[input.known_as] ?? input.known_as] : [];
  const kinds = KNOWN_AS.map((k) => k.value).filter((k) => sentKinds.includes(k));
  if (kinds.length) hints.kinds = kinds;
  const values: Record<string, unknown> =
    input.hints && typeof input.hints === "object" ? (input.hints as Record<string, unknown>)
    : kinds.length === 1 && !Array.isArray(input.kinds) ? { [addHintField(kinds[0])]: input.hint } : {};
  for (const kind of kinds) {
    const field = addHintField(kind) as Exclude<AddHintField, "artist">;
    const value = short(values[field]);
    const listed = (LIST_ONLY_FIELDS as readonly string[]).includes(field) ? listedName(lists[field as ListOnlyField] ?? [], value) : value;
    if (listed) hints[field] = listed;
  }
  const writers = short(input.writers_hint, 160);
  if (writers) hints.writers = writers;
  const line = typeof input.first_line_hint === "string" ? input.first_line_hint.trim().replace(/\s+/g, " ") : "";
  if (line.length >= 3 && line.length <= 200) hints.first_line = line;
  if (typeof input.version_url === "string" && isVersionLink(input.version_url)) hints.version_url = input.version_url.trim();
  const ctx = [...new Set(context.map((c) => c.trim()).filter(Boolean))].slice(0, 8);
  if (ctx.length) hints.context = ctx;
  return Object.keys(hints).length ? hints : null;
}

// The writers someone typed, as names: "A, B and C" or "A & B".
export function hintWriters(hints: SongAddHints | null | undefined): string[] {
  return (hints?.writers ?? "").replace(/\s+/g, " ").split(/,|;| & | and /i).map((n) => n.trim()).filter((n) => n.length >= 2);
}

// Spotify credits some tracks to "Traditional" or "Various Artists": a credit,
// not a performer, so it never becomes the song's recording artist.
const PLACEHOLDER_ARTISTS = /^(traditional|trad|anonymous|anon|unknown|unknown artists?|various|various artists|traditional (carol|folk|hymn|song))$/;
export function isPlaceholderArtist(name: string | null | undefined): boolean {
  return !!name && PLACEHOLDER_ARTISTS.test(name.trim().toLowerCase().replace(/\.$/, ""));
}

// Lines added to the enrichment prompt. The writers are left out: two models
// repeating them back would count as agreement, so only sources check them.
export function addHintLines(hints: SongAddHints | null | undefined, artist: string | null): string[] {
  if (!hints) return [];
  const kinds = hintKinds(hints);
  const cover = artist ? `; ${artist}'s recording is one version of it, so describe the song itself` : "";
  const lines: string[] = [];
  if (kinds.includes("traditional")) lines.push(`The person adding it says it's a traditional or folk song${cover}.`);
  if (kinds.includes("hymn")) lines.push(`The person adding it says it's a hymn${cover}.`);
  if (kinds.includes("show")) lines.push(hints.show ? `The person adding it says it's from the show or film "${hints.show}" (check it).` : "The person adding it says it's from a stage show or film.");
  if (kinds.includes("community"))
    lines.push(`The person adding it says it's sung in a faith community${hints.community ? `: the ${hints.community} tradition` : ""}.`);
  if (hints.origin) lines.push(`They say it comes from the ${hints.origin} culture (from memory, may be inexact).`);
  if (hints.hymn_tune) lines.push(`They sing it to the tune they call "${hints.hymn_tune}".`);
  if (hints.version_url) lines.push(`They sing it like this version: ${hints.version_url}`);
  if (hints.known_as === "recording" && artist) lines.push(`The person adding it knows it from ${artist}'s recording.`);
  if (hints.first_line) lines.push(`They say it starts: "${hints.first_line}" (from memory, may be inexact).`);
  if (hints.context?.length) lines.push(`It was added for an event tagged: ${hints.context.join(", ")}.`);
  if (hints.other_words)
    lines.push(`These words are sung here to the tune ${hints.tune ? `"${hints.tune}"` : "the person chose"}, which may not be the usual one; describe the words, not any one melody.`);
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
