import { fetchAllRows } from "./fetchAllRows";
import { browsePath, SHOW_MEDIUM_LABEL, UNKNOWN_RECORDING_ARTIST } from "./browsePaths";
import type { TagType } from "./songTags";
import { APOCRYPHA_BOOKS, NEW_TESTAMENT_BOOKS, TANAKH_BOOKS, scriptureBookSlug } from "./scripture";
import { loadPrayerIndex } from "./prayers";
import { bookPath } from "./songbooks";

export type BrowseChip = { href: string; label: string; count: number };
export type BrowseHub = {
  // chips: the top level (genres, occasions, communities) or everything; all: every tag with songs.
  sections: { type: TagType; title: string; chips: BrowseChip[]; all: BrowseChip[] }[];
  writers: BrowseChip[];
  writerTotal: number;
  artists: BrowseChip[];
  artistTotal: number;
  shows: { medium: string; label: string; chips: BrowseChip[] }[];
  // Cultures with their traditional songs (migration 213).
  traditional: BrowseChip[];
  // Books of scripture that songs' words set or paraphrase, in canonical order.
  scripture: BrowseChip[];
  // Prayers and parts of services songs sing, in service order (migration 297).
  prayers: BrowseChip[];
  // Words and melodies that more than one song shares.
  texts: BrowseChip[];
  textTotal: number;
  tunes: BrowseChip[];
  tuneTotal: number;
  // Songbooks, hymnals and other collections (migration 208) with at least one song linked.
  books: BrowseChip[];
  bookTotal: number;
};

// `family` narrows a type to the tags under one parent: maqams are modes, beside ragas and tones.
const SECTIONS: { type: TagType; title: string; topLevelOnly: boolean; family?: string }[] = [
  { type: "genre", title: "Genres", topLevelOnly: true },
  { type: "form", title: "Forms", topLevelOnly: false },
  { type: "occasion", title: "Occasions", topLevelOnly: true },
  { type: "community", title: "Communities", topLevelOnly: true },
  { type: "culture", title: "Cultures", topLevelOnly: false },
  { type: "language", title: "Languages", topLevelOnly: false },
  { type: "theme", title: "Themes", topLevelOnly: false },
  { type: "mode", title: "Maqams", topLevelOnly: false, family: "Maqam" },
];
const TOP_PEOPLE = 30;
const byCount = (a: BrowseChip, b: BrowseChip) => b.count - a.count || (a.label < b.label ? -1 : 1);

// Everything the /browse hub lists, with song counts (a tag counts what's below
// it too, via tag_song_counts in migration 206). Only entries with songs appear.
export async function loadBrowseHub(db: any): Promise<BrowseHub> {
  const [tags, parentLinks, { data: counts }, people, artists, { data: shows }, { data: tradCounts }, books, allTexts, allTunes, allBooks] = await Promise.all([
    fetchAllRows<{ id: string; name: string; slug: string; type: TagType; is_top_level: boolean }>((f, t) =>
      db.from("tags").select("id, name, slug, type, is_top_level").order("id").range(f, t)
    ),
    fetchAllRows<{ tag_id: string; related_tag_id: string }>((f, t) =>
      db.from("tag_relations").select("tag_id, related_tag_id").eq("kind", "parent").order("tag_id").order("related_tag_id").range(f, t)
    ),
    db.rpc("tag_song_counts"),
    fetchAllRows<{ name: string; slug: string; song_composers: { count: number }[]; song_lyricists: { count: number }[] }>((f, t) =>
      db.from("people").select("name, slug, song_composers(count), song_lyricists(count)").order("id").range(f, t)
    ),
    fetchAllRows<{ name: string; slug: string; song_recording_artists: { count: number }[] }>((f, t) =>
      db.from("artists").select(ARTIST_COLUMNS).order("id").range(f, t)
    ),
    db.from("productions").select("name, slug, year, medium, song_productions(count)").order("name").order("id"),
    db.rpc("traditional_culture_counts"),
    scriptureBooks(db),
    textChips(db),
    tuneChips(db),
    bookChips(db),
  ]);
  const prayerIndex = await loadPrayerIndex(db);
  const songCount = new Map(((counts ?? []) as { tag_id: string; songs: number }[]).map((c) => [c.tag_id, c.songs]));

  const sections = SECTIONS.map((s) => {
    const family = s.family && tags.find((t) => t.type === s.type && t.name === s.family)?.id;
    const inFamily = new Set(parentLinks.filter((r) => r.related_tag_id === family).map((r) => r.tag_id));
    const withSongs = tags.filter((t) => t.type === s.type && (songCount.get(t.id) ?? 0) > 0 && (!s.family || inFamily.has(t.id)));
    const chip = (t: (typeof tags)[number]) => ({ href: browsePath(t.type, t.slug), label: t.name, count: songCount.get(t.id) ?? 0 });
    return {
      type: s.type,
      title: s.title,
      chips: withSongs.filter((t) => !s.topLevelOnly || t.is_top_level).map(chip).sort(byCount),
      all: withSongs.map(chip).sort(byCount),
    };
  }).filter((s) => s.all.length > 0);

  const allWriters = writerChips(people);
  const allArtists = artistChips(artists);
  const top = (chips: BrowseChip[]) => chips.filter((c) => c.count > 1).sort(byCount).slice(0, TOP_PEOPLE);
  // A handful of books so far: show every one with a song, not just the most-used.
  const topBooks = (chips: BrowseChip[]) => chips.sort(byCount).slice(0, TOP_PEOPLE);
  const byMedium = new Map<string, BrowseChip[]>();
  for (const s of (shows ?? []) as any[]) {
    const count = s.song_productions?.[0]?.count ?? 0;
    if (!count) continue;
    const key = s.medium ?? "other";
    byMedium.set(key, [...(byMedium.get(key) ?? []), { href: browsePath("show", s.slug), label: s.year ? `${s.name} (${s.year})` : s.name, count }]);
  }
  return {
    sections,
    writers: top(allWriters),
    writerTotal: allWriters.length,
    artists: top(allArtists),
    artistTotal: allArtists.length,
    shows: [...byMedium].map(([medium, chips]) => ({ medium, label: SHOW_MEDIUM_LABEL[medium] ?? "Other", chips: chips.sort(byCount) })),
    traditional: ((tradCounts ?? []) as { name: string; slug: string; song_count: number }[])
      .map((c) => ({ href: browsePath("culture", c.slug, { traditional: true }), label: c.name, count: Number(c.song_count) }))
      .sort(byCount),
    scripture: books.map((b) => b.chip),
    prayers: prayerIndex.flatMap((t) => t.groups.flatMap((g) => (g.prayers.length ? g.prayers : [g.chip]))),
    texts: top(allTexts),
    textTotal: allTexts.length,
    tunes: top(allTunes),
    tuneTotal: allTunes.length,
    books: topBooks(allBooks),
    bookTotal: allBooks.length,
  };
}

type Passage = { book: string | null; chapter_start?: number | null; chapter_end?: number | null };

const CANON = [...TANAKH_BOOKS, ...NEW_TESTAMENT_BOOKS, ...APOCRYPHA_BOOKS];

type ScriptureBook = { chip: BrowseChip; chapters: BrowseChip[] };

// Each book, and each chapter, counts its songs once, however many of its
// passages they set, whether the song sets it itself or through its text.
async function scriptureBooks(db: any): Promise<ScriptureBook[]> {
  const [sources, songSources] = await Promise.all([
    fetchAllRows<Passage & { text_id: string }>((f, t) =>
      db.from("text_sources").select("text_id, book, chapter_start, chapter_end").not("book", "is", null).order("id").range(f, t)),
    fetchAllRows<Passage & { song_id: string }>((f, t) =>
      db.from("song_sources").select("song_id, book, chapter_start, chapter_end").not("book", "is", null).order("id").range(f, t)),
  ]);
  const textIds = [...new Set(sources.map((s) => s.text_id))];
  const songs = textIds.length
    ? await fetchAllRows<{ id: string; text_id: string }>((f, t) =>
      db.from("songs").select("id, text_id").in("text_id", textIds).order("id").range(f, t))
    : [];
  const songsByText = new Map<string, string[]>();
  for (const s of songs) songsByText.set(s.text_id, [...(songsByText.get(s.text_id) ?? []), s.id]);
  const byBook = new Map<string, { songs: Set<string>; chapters: Map<number, Set<string>> }>();
  const add = ({ book, chapter_start: first, chapter_end: last }: Passage, ids: string[]) => {
    if (!book || !CANON.includes(book) || !ids.length) return;
    const entry = byBook.get(book) ?? { songs: new Set<string>(), chapters: new Map<number, Set<string>>() };
    byBook.set(book, entry);
    for (const id of ids) entry.songs.add(id);
    if (first == null) return;
    for (let c = first; c <= (last ?? first); c++) {
      entry.chapters.set(c, new Set([...(entry.chapters.get(c) ?? []), ...ids]));
    }
  };
  for (const s of sources) add(s, songsByText.get(s.text_id) ?? []);
  for (const s of songSources) add(s, [s.song_id]);
  return CANON.filter((b) => byBook.has(b)).map((book) => {
    const { songs: ids, chapters } = byBook.get(book)!;
    return {
      chip: { href: browsePath("scripture", scriptureBookSlug(book)), label: book, count: ids.size },
      chapters: [...chapters].sort(([a], [b]) => a - b)
        .map(([c, set]) => ({ href: browsePath("scripture", `${scriptureBookSlug(book)}/${c}`), label: String(c), count: set.size })),
    };
  });
}

export type ScriptureIndexGroup = { title: string; books: ScriptureBook[] };

// The /scripture index: every book songs set, with its chapters, by part of the Bible.
export async function loadScriptureIndex(db: any): Promise<ScriptureIndexGroup[]> {
  const books = await scriptureBooks(db);
  return [
    { title: "Hebrew Bible", names: TANAKH_BOOKS },
    { title: "New Testament", names: NEW_TESTAMENT_BOOKS },
    { title: "Apocrypha", names: APOCRYPHA_BOOKS },
  ].map(({ title, names }) => ({ title, books: books.filter((b) => names.includes(b.chip.label)) }))
    .filter((g) => g.books.length > 0);
}

type Titled = { slug: string | null; songs: { count: number }[] };
const titledChips = (kind: "text" | "tune", rows: (Titled & { label: string | null })[]): BrowseChip[] => rows
  .filter((r) => r.slug && r.label?.trim())
  .map((r) => ({ href: browsePath(kind, r.slug!), label: r.label!.trim(), count: r.songs[0]?.count ?? 0 }))
  .filter((c) => c.count > 0);

async function textChips(db: any): Promise<BrowseChip[]> {
  const rows = await fetchAllRows<Titled & { title: string }>((f, t) => db.from("texts").select("title, slug, songs(count)").order("id").range(f, t));
  return titledChips("text", rows.map((r) => ({ ...r, label: r.title })));
}

// A tune nobody has named has no name to list it by.
async function tuneChips(db: any): Promise<BrowseChip[]> {
  const rows = await fetchAllRows<Titled & { name: string | null }>((f, t) => db.from("tunes").select("name, slug, songs(count)").order("id").range(f, t));
  return titledChips("tune", rows.map((r) => ({ ...r, label: r.name })));
}

// Every songbook, hymnal or other collection with at least one song-linked
// entry, counting each song once (a hymn printed twice in one book still
// counts as one song in it).
async function bookChips(db: any): Promise<BrowseChip[]> {
  const [collections, entries] = await Promise.all([
    fetchAllRows<{ id: string; slug: string; name: string; edition: string | null }>((f, t) =>
      db.from("collections").select("id, slug, name, edition").order("id").range(f, t)),
    fetchAllRows<{ collection_id: string; song_id: string | null }>((f, t) =>
      db.from("collection_entries").select("collection_id, song_id").not("song_id", "is", null).order("id").range(f, t)),
  ]);
  const songsByCollection = new Map<string, Set<string>>();
  for (const e of entries) {
    if (!e.song_id) continue;
    const set = songsByCollection.get(e.collection_id) ?? new Set<string>();
    set.add(e.song_id);
    songsByCollection.set(e.collection_id, set);
  }
  return collections
    .map((c) => ({ href: bookPath(c.slug), label: c.edition ? `${c.name}, ${c.edition}` : c.name, count: songsByCollection.get(c.id)?.size ?? 0 }))
    .filter((c) => c.count > 0);
}

type PersonRow = { name: string; slug: string; song_composers: { count: number }[]; song_lyricists: { count: number }[] };
type ArtistRow = {
  name: string; slug: string; song_recording_artists: { count: number }[];
  // The duo and group credits the artist is in (migration 259); their songs count as the artist's.
  member_of?: { group: { song_recording_artists: { count: number }[] } | null }[];
};
const ARTIST_COLUMNS = "name, slug, song_recording_artists(count), member_of:artist_members!artist_members_member_id_fkey(group:artists!artist_members_group_id_fkey(song_recording_artists(count)))";

// A writer counts each song once even when credited for both music and words.
function writerChips(people: PersonRow[]): BrowseChip[] {
  return people
    .filter((p) => p.name.toLowerCase() !== "traditional")
    .map((p) => ({ href: browsePath("person", p.slug), label: p.name, count: Math.max(p.song_composers[0]?.count ?? 0, p.song_lyricists[0]?.count ?? 0) }))
    .filter((c) => c.count > 0);
}

function artistChips(artists: ArtistRow[]): BrowseChip[] {
  return artists
    .filter((a) => a.name !== UNKNOWN_RECORDING_ARTIST)
    .map((a) => ({
      href: browsePath("artist", a.slug), label: a.name,
      count: (a.song_recording_artists[0]?.count ?? 0) + (a.member_of ?? []).reduce((n, m) => n + (m.group?.song_recording_artists[0]?.count ?? 0), 0),
    }))
    .filter((c) => c.count > 0);
}

export type BrowseIndexKind = "person" | "artist" | "text" | "tune" | "book";

export const BROWSE_INDEX: Record<BrowseIndexKind, { title: string; one: string; about?: string }> = {
  person: { title: "Songwriters", one: "songwriter" },
  artist: { title: "Recording artists", one: "recording artist" },
  text: { title: "Texts", one: "text", about: "The words of hymns, prayers and poems. Open one to see every melody it's sung to." },
  tune: { title: "Tunes", one: "tune", about: "Melodies known by a name of their own, such as hymn tunes. Open one to see every song that uses it." },
  book: { title: "Songbooks", one: "songbook", about: "Hymnals, songbooks and other collections. Open one to see its songs in the book's own order." },
};

// Every songwriter, recording artist, text, named tune or book with songs,
// A–Z: the /people, /artists, /texts, /tunes and /books index pages.
export async function loadBrowseIndex(db: any, kind: BrowseIndexKind): Promise<BrowseChip[]> {
  const chips = kind === "text" ? await textChips(db) : kind === "tune" ? await tuneChips(db) : kind === "book" ? await bookChips(db) : kind === "person"
    ? writerChips(await fetchAllRows<PersonRow>((f, t) => db.from("people").select("name, slug, song_composers(count), song_lyricists(count)").order("id").range(f, t)))
    : artistChips(await fetchAllRows<ArtistRow>((f, t) => db.from("artists").select(ARTIST_COLUMNS).order("id").range(f, t)));
  return chips.sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
}

export type BrowseHubOrder = "count" | "az";

// The hub as listed: most songs first (as loaded), or A–Z.
export function sortBrowseHub(hub: BrowseHub, order: BrowseHubOrder): BrowseHub {
  if (order === "count") return hub;
  const az = (chips: BrowseChip[]) => [...chips].sort((a, b) => a.label.localeCompare(b.label));
  return {
    ...hub,
    sections: hub.sections.map((s) => ({ ...s, chips: az(s.chips), all: az(s.all) })),
    writers: az(hub.writers),
    artists: az(hub.artists),
    shows: hub.shows.map((g) => ({ ...g, chips: az(g.chips) })),
    traditional: az(hub.traditional),
    texts: az(hub.texts),
    tunes: az(hub.tunes),
    books: az(hub.books),
  };
}

// Every browse page with songs, for the sitemap: every tag, writer, artist,
// show, tune, text, songbook, book of scripture and culture's traditional songs.
export async function loadBrowsePaths(db: any): Promise<string[]> {
  const withSongs = (table: "tunes" | "texts") =>
    fetchAllRows<{ slug: string | null; songs: { count: number }[] }>((f, t) =>
      db.from(table).select("slug, songs(count)").order("id").range(f, t));
  const [hub, writers, artists, tags, { data: counts }, tunes, texts, books] = await Promise.all([
    loadBrowseHub(db),
    loadBrowseIndex(db, "person"),
    loadBrowseIndex(db, "artist"),
    fetchAllRows<{ id: string; slug: string; type: TagType }>((f, t) => db.from("tags").select("id, slug, type").order("id").range(f, t)),
    db.rpc("tag_song_counts"),
    withSongs("tunes"),
    withSongs("texts"),
    loadBrowseIndex(db, "book"),
  ]);
  const tagged = new Set(((counts ?? []) as { tag_id: string; songs: number }[]).filter((c) => c.songs > 0).map((c) => c.tag_id));
  const linked = (rows: { slug: string | null; songs: { count: number }[] }[], kind: "tune" | "text") =>
    rows.filter((r) => r.slug && (r.songs[0]?.count ?? 0) > 0).map((r) => browsePath(kind, r.slug!));
  return [...new Set([
    ...tags.filter((t) => tagged.has(t.id)).map((t) => browsePath(t.type, t.slug)),
    ...writers.map((c) => c.href),
    ...artists.map((c) => c.href),
    ...hub.shows.flatMap((g) => g.chips.map((c) => c.href)),
    ...hub.traditional.map((c) => c.href),
    ...hub.scripture.map((c) => c.href),
    ...(await loadPrayerIndex(db)).flatMap((t) => t.groups.flatMap((g) => [g.chip.href, ...g.prayers.map((p) => p.href)])),
    ...linked(tunes, "tune"),
    ...linked(texts, "text"),
    ...books.map((c) => c.href),
  ])];
}
