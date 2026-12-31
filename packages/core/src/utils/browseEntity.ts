import type { CardCredit, CardIdentity } from "./songSubtitle";
import {
  capitalizeFirst, formatScriptureRef, formatSourceRef, scriptureBookFromSlug, scriptureBookSlug, scriptureKey, scriptureReadUrl,
  songSourceRefs, sortSources, APOCRYPHA_BOOKS, NEW_TESTAMENT_BOOKS, TANAKH_BOOKS, type SourceRef,
} from "./scripture";
import { loadPrayerPage, TRADITION_LABEL } from "./prayers";
import { usesTuneNames } from "./songVocabulary";
import { TEXT_VERSION_COLUMNS, type TextVersion } from "./textVersions";
import { chapterCount, englishEquivalent, englishToHebrew } from "./versification";
import type { BrowseChip } from "./browseHub";
import { dataOrThrow, fetchAllRows, fetchAllRowsFor } from "./fetchAllRows";
import { browsePath, KIND_LABEL, SHOW_MEDIUM_LABEL, UNKNOWN_RECORDING_ARTIST, type BrowseKind } from "./browsePaths";
import type { TagType } from "./songTags";
import { formatYear } from "./yearDisplay";
import type { FilterableSong } from "./songFilters";

export const BROWSE_LIMIT = 200;

// A browse_songs row carries every filter field too, so a page filters its
// songs without asking for them again.
export type BrowseSongRow = FilterableSong & {
  song_id: string;
  title: string;
  slug: string | null;
  byline: string | null;
  card_identity?: CardIdentity;
  display_artist: string | null;
  composers: string[];
  cultures: string[];
  communities: string[];
  productions: string[];
  genres: string[];
  forms: string[];
  occasions: string[];
  languages: string[];
  recording_artists: { name: string; year: number | null }[] | null;
  production_credits: { name: string; year: number | null }[] | null;
  youtube_id: string | null;
  spotify_track_id: string | null;
  popularity: number;
};

// A chip linking another browse page: a tag, or (on scripture pages) a book or chapter.
export type LinkedTag = { name: string; slug: string; type: TagType | "scripture" | "prayer" };

export type BrowseFact = { label: string; groups: CardCredit[][] };

export type BrowseEntity = {
  kind: BrowseKind;
  // A person's or artist's own slug, when the page was opened by name.
  slug?: string;
  // Shown above the name in place of the kind ("Songwriter").
  label?: string;
  // Narrowed to its traditional songs; allSongCount is the page's full count.
  traditionalOnly?: boolean;
  allSongCount?: number;
  name: string;
  subtitle: string | null;
  // Tunes and texts: labelled lines under the name (Music or Words, Origin, Date,
  // Source, Meter, Language), each like a song page's credit lines: groups show
  // " · " apart, names in a group ", " apart.
  facts?: BrowseFact[];
  // A passage's page links out to read it.
  readUrl?: { href: string; site: string } | null;
  notes: string | null;
  parents: LinkedTag[];
  children: LinkedTag[];
  related: LinkedTag[];
  songIds: string[];
  // How each song relates to a passage ("After Psalm 90").
  roles: Map<string, string>;
  // A songwriter's songs they wrote only the words of.
  wordsOnly?: Set<string>;
  // A text's page: its words, other texts from the same chapter of scripture,
  // and whether its melodies go by tune names (Jewish ones don't).
  text?: { id: string; versions: TextVersion[]; samePassage: TextLink[]; tuneNames: boolean };
  // A tune's page, which takes other words sung to it.
  tune?: { id: string };
};

export type TextLink = { slug: string; title: string; passage: string };

// Song cards link writers and artists by name (names are unique), so a person
// or artist page takes either its slug or the name.
async function bySlugOrName(db: any, table: "people" | "artists", columns: string, key: string): Promise<any | null> {
  const bySlug = dataOrThrow(await db.from(table).select(columns).eq("slug", key).maybeSingle());
  return bySlug ?? dataOrThrow(await db.from(table).select(columns).eq("name", key).maybeSingle());
}

// The songs and context for one browse page (migration 205). Public data; web
// reads it without a session, native with the app's client. `traditional`
// keeps only songs credited to "Traditional".
export async function loadBrowseEntity(db: any, kind: BrowseKind, slug: string, opts: { traditional?: boolean } = {}): Promise<BrowseEntity | null> {
  // Postgres refuses these (only scanners send them), so there is no such page.
  if (/[\u0000-\u001f]/.test(slug)) return null;
  const entity = await loadEntity(db, kind, slug);
  if (!entity || !opts.traditional) return entity;
  const trad = dataOrThrow<any>(await db.from("people").select("id").eq("name", "Traditional").maybeSingle());
  const tradIds = new Set<string>();
  if (trad) {
    const [composed, wrote] = await Promise.all([
      fetchAllRows<{ song_id: string }>((f: number, t: number) => db.from("song_composers").select("song_id").eq("person_id", trad.id).order("song_id").range(f, t)),
      fetchAllRows<{ song_id: string }>((f: number, t: number) => db.from("song_lyricists").select("song_id").eq("person_id", trad.id).order("song_id").range(f, t)),
    ]);
    for (const r of [...composed, ...wrote]) tradIds.add(r.song_id);
  }
  return { ...entity, traditionalOnly: true, allSongCount: entity.songIds.length, songIds: entity.songIds.filter((id) => tradIds.has(id)) };
}

// Other texts that set a chapter this one sets. An echo of scripture ("inspired") doesn't count.
async function textsFromSamePassage(db: any, textId: string, sources: SourceRef[]): Promise<TextLink[]> {
  const sets = (r: SourceRef) => !!r.book && r.chapter_start != null && r.relation !== "inspired";
  const chapters = new Set(sources.filter(sets).map((r) => `${r.book} ${r.chapter_start}`));
  if (!chapters.size) return [];
  const books = [...new Set(sources.filter(sets).map((r) => r.book!))];
  const rows = await fetchAllRows<SourceRef & { text_id: string; texts: { slug: string; title: string } | null }>((f: number, t: number) =>
    db.from("text_sources").select("id, text_id, corpus, book, chapter_start, verse_start, chapter_end, verse_end, relation, texts(slug, title)").in("book", books).order("id").range(f, t));
  const found = new Map<string, TextLink>();
  for (const r of rows) {
    if (r.text_id === textId || !r.texts || !sets(r) || !chapters.has(`${r.book} ${r.chapter_start}`) || found.has(r.text_id)) continue;
    found.set(r.text_id, { slug: r.texts.slug, title: r.texts.title, passage: formatScriptureRef(r) });
  }
  return [...found.values()].sort((a, b) => a.title.localeCompare(b.title));
}

async function loadEntity(db: any, kind: BrowseKind, slug: string): Promise<BrowseEntity | null> {
  if (kind === "person") {
    const person = await bySlugOrName(db, "people", "id, name, slug, notes", slug);
    if (!person) return null;
    const [composed, wrote, asArtist] = await Promise.all([
      fetchAllRows<{ song_id: string }>((f: number, t: number) => db.from("song_composers").select("song_id").eq("person_id", person.id).order("song_id").range(f, t)),
      fetchAllRows<{ song_id: string }>((f: number, t: number) => db.from("song_lyricists").select("song_id").eq("person_id", person.id).order("song_id").range(f, t)),
      db.from("artists").select("name, slug").eq("person_id", person.id).maybeSingle().then(dataOrThrow<any>),
    ]);
    const music = new Set(composed.map((r) => r.song_id)), words = new Set(wrote.map((r) => r.song_id));
    const songIds = [...new Set([...music, ...words])];
    if (person.name === "Traditional") {
      return {
        kind, slug: person.slug, label: "Browse", name: "Traditional songs", subtitle: "Songs passed down without a known writer",
        notes: person.notes ?? null, parents: [], children: [], related: [], songIds, roles: new Map(),
      };
    }
    return {
      kind, slug: person.slug, name: person.name, subtitle: null, facts: alsoFact("artist", asArtist), notes: person.notes ?? null, parents: [], children: [], related: [],
      songIds, roles: new Map(), wordsOnly: new Set([...words].filter((id) => !music.has(id))),
    };
  }
  if (kind === "artist") {
    // A duo or group credit ("Kenny Rogers & Dolly Parton", migration 259) names
    // its artists; each artist's page also lists the songs of the credits it's in.
    const artist = await bySlugOrName(db, "artists",
      "id, name, slug, person:people(name, slug), members:artist_members!artist_members_group_id_fkey(position, member:artists!artist_members_member_id_fkey(name, slug)), " +
      "member_of:artist_members!artist_members_member_id_fkey(group:artists!artist_members_group_id_fkey(id, name, slug))", slug);
    if (!artist || artist.name === UNKNOWN_RECORDING_ARTIST) return null;
    const groups = ((artist.member_of ?? []) as any[]).map((m) => m.group).filter(Boolean) as { id: string; name: string; slug: string }[];
    const recordings = (ids: string[]) => fetchAllRows<{ song_id: string }>((f: number, t: number) =>
      db.from("song_recording_artists").select("song_id").in("artist_id", ids).order("song_id").order("artist_id").range(f, t)
    );
    const [own, theirs] = await Promise.all([recordings([artist.id]), groups.length ? recordings(groups.map((g) => g.id)) : []]);
    const songIds = new Set([...own, ...theirs].map((r) => r.song_id));
    const members = [...((artist.members ?? []) as any[])].sort((a, b) => a.position - b.position).map((m) => m.member).filter(Boolean);
    const linked = (a: { name: string; slug: string }): CardCredit => ({ text: a.name, link: { kind: "artist", key: a.slug } });
    return {
      kind, slug: artist.slug, name: artist.name, subtitle: null,
      facts: [...labelled([["Artists", [members.map(linked)]], ["Also in", [groups.map(linked)]]]), ...alsoFact("person", artist.person)],
      notes: null, parents: [], children: [], related: [], songIds: [...songIds], roles: new Map(),
    };
  }
  if (kind === "show") {
    const show = dataOrThrow<any>(await db.from("productions").select("id, name, year, medium").eq("slug", slug).maybeSingle());
    if (!show) return null;
    const rows = await fetchAllRows<{ song_id: string }>((f: number, t: number) =>
      db.from("song_productions").select("song_id").eq("production_id", show.id).order("song_id").range(f, t)
    );
    const medium = show.medium ? SHOW_MEDIUM_LABEL[show.medium] ?? null : null;
    return {
      kind, name: show.name, subtitle: [medium, show.year].filter(Boolean).join(" · ") || null, notes: null,
      parents: [], children: [], related: [], songIds: rows.map((r) => r.song_id), roles: new Map(),
    };
  }

  if (kind === "tune") {
    const tune = dataOrThrow<any>(await db.from("tunes")
      .select("id, slug, tune_label, meter, year, year_precision, published_in, notes, tune_credits(role, people(name, slug)), tune_tags(tags(name, slug, type))")
      .eq("slug", slug).maybeSingle());
    if (!tune) return null;
    const songs = await fetchAllRows<{ id: string }>((f: number, t: number) => db.from("songs").select("id").eq("tune_id", tune.id).order("id").range(f, t));
    const tags = ((tune.tune_tags ?? []) as any[]).map((t) => t.tags).filter(Boolean) as LinkedTag[];
    const { origin, rest } = splitOrigin(tags);
    const credits = ((tune.tune_credits ?? []) as any[]).filter((c) => c.people && c.people.name !== tune.tune_label);
    return {
      kind, name: tune.tune_label, subtitle: null,
      facts: labelled([
        ["Music", [writerFacts(credits, { composer: "", arranger: "arr. ", adapter: "adapted by " })]],
        ...originFacts(origin),
        ["Date", dateGroups(formatYear(tune.year, tune.year_precision), tune.published_in)],
        ["Meter", [when(tune.meter)]],
      ]),
      notes: tune.notes ?? null, parents: [], children: [], related: rest,
      songIds: songs.map((r) => r.id), roles: new Map(), tune: { id: tune.id },
    };
  }
  if (kind === "text") {
    const text = dataOrThrow<any>(await db.from("texts")
      .select(`id, title, year, year_precision, notes, text_titles(title, kind), text_credits(role, people(name, slug)), text_sources(id, corpus, book, chapter_start, verse_start, chapter_end, verse_end, citation, relation, prayer_id, prayers(name, slug)), text_tags(tags(name, slug, type)), text_versions(${TEXT_VERSION_COLUMNS})`)
      .eq("slug", slug).maybeSingle());
    if (!text) return null;
    const [songs, samePassage] = await Promise.all([
      fetchAllRows<{ id: string }>((f: number, t: number) => db.from("songs").select("id").eq("text_id", text.id).order("id").range(f, t)),
      textsFromSamePassage(db, text.id, text.text_sources ?? []),
    ]);
    const tags = ((text.text_tags ?? []) as any[]).map((t) => t.tags).filter(Boolean) as LinkedTag[];
    const { origin, rest } = splitOrigin(tags);
    // "English" the culture already says "English" the language.
    const languages = rest.filter((t) => t.type === "language" && !origin.some((o) => o.name === t.name));
    const sources = sortSources((text.text_sources ?? []) as (SourceRef & { id: string })[]);
    return {
      // Its title in its own script ("שלום עליכם") under the one it's known by.
      kind, name: text.title, subtitle: ((text.text_titles ?? []) as { title: string; kind: string }[]).find((t) => t.kind === "original")?.title ?? null,
      facts: labelled([
        ["Words", [writerFacts(text.text_credits ?? [], { author: "", translator: "trans. ", adapter: "adapted by " })]],
        ...originFacts(origin),
        ["Date", [when(formatYear(text.year, text.year_precision))]],
        [sources.length > 1 ? "Sources" : "Source", sources.map((r) => [sourceFact(r)])],
        [languages.length > 1 ? "Languages" : "Language", [languages.map(tagFact)]],
      ]),
      notes: text.notes ?? null, parents: [], children: [], related: rest.filter((t) => t.type !== "language"),
      songIds: songs.map((r) => r.id), roles: new Map(),
      text: {
        id: text.id, versions: text.text_versions ?? [], samePassage,
        tuneNames: usesTuneNames(tags.filter((t) => t.type === "community").map((t) => t.name)),
      },
    };
  }
  if (kind === "prayer") {
    const page = await loadPrayerPage(db, slug);
    if (!page) return null;
    const { prayer } = page;
    return {
      kind, slug: prayer.slug, label: "Prayer", name: prayer.name,
      subtitle: TRADITION_LABEL[prayer.tradition], notes: prayer.notes,
      parents: page.parents, children: page.children, related: [],
      songIds: page.songIds, roles: page.roles,
    };
  }
  if (kind === "scripture") {
    const [bookSlug, chapterPart, extra] = slug.split("/");
    const book = scriptureBookFromSlug(bookSlug ?? "");
    if (!book || extra != null || (chapterPart && !/^\d+$/.test(chapterPart))) return null;
    let chapter = chapterPart ? Number(chapterPart) : null;
    // Passages are stored in Hebrew numbering, so a chapter only English Bibles have (Malachi 4) opens the one it's part of.
    if (chapter && chapter > chapterCount(book) && chapter <= chapterCount(book, "english")) chapter = englishToHebrew(book, chapter, 1)?.chapter ?? null;
    if (chapterPart && (!chapter || chapter > chapterCount(book))) return null;
    const columns = "corpus, book, chapter_start, verse_start, chapter_end, verse_end, relation";
    const [textRefs, ownRefs] = await Promise.all([
      fetchAllRows<SourceRef & { text_id: string }>((f: number, t: number) =>
        db.from("text_sources").select(`id, text_id, ${columns}`).eq("book", book).order("id").range(f, t)),
      fetchAllRows<SourceRef & { song_id: string }>((f: number, t: number) =>
        db.from("song_sources").select(`id, song_id, ${columns}`).eq("book", book).order("id").range(f, t)),
    ]);
    const refs: SourceRef[] = [...textRefs, ...ownRefs];
    const inChapter = (r: SourceRef) => chapter == null || (r.chapter_start != null && r.chapter_start <= chapter && chapter <= (r.chapter_end ?? r.chapter_start));
    const textHere = textRefs.filter(inChapter);
    const ownHere = ownRefs.filter(inChapter);
    const textIds = [...new Set(textHere.map((r) => r.text_id))];
    const ownSongIds = [...new Set(ownHere.map((r) => r.song_id))];
    const [byText, byOwn] = await Promise.all([
      fetchAllRowsFor<{ id: string; text_id: string | null; tune_id: string | null }>(textIds, (ids, f, t) => db.from("songs").select("id, text_id, tune_id").in("text_id", ids).order("id").range(f, t)),
      fetchAllRowsFor<{ id: string; text_id: string | null; tune_id: string | null }>(ownSongIds, (ids, f, t) => db.from("songs").select("id, text_id, tune_id").in("id", ids).order("id").range(f, t)),
    ]);
    const songs = [...new Map([...byText, ...byOwn].map((s) => [s.id, s])).values()].sort((a, b) => (a.id < b.id ? -1 : 1));
    // The passage each song sets here: its own, or its text's.
    const refBySong = new Map(songs.map((s) => [s.id, songSourceRefs(
      ownHere.filter((r) => r.song_id === s.id),
      textHere.filter((r) => r.text_id === s.text_id),
    )[0]]));
    // A song with no tune already shows its passage on its card (songCardIdentity).
    const roles = new Map(songs.filter((s) => s.tune_id || refBySong.get(s.id)!.relation === "inspired")
      .map((s) => [s.id, capitalizeFirst(formatSourceRef(refBySong.get(s.id)!))]));
    // Every chapter a passage covers, so Exodus 3–15 lists all thirteen, as the scripture index does.
    const chapters = Array.from({ length: chapterCount(book) }, (_, i) => i + 1)
      .filter((c) => refs.some((r) => r.chapter_start != null && r.chapter_start <= c && c <= (r.chapter_end ?? r.chapter_start)));
    const bookChip: LinkedTag = { name: book, slug: scriptureBookSlug(book), type: "scripture" };
    return {
      kind, slug: chapter ? `${bookChip.slug}/${chapter}` : bookChip.slug, label: "Scripture",
      name: chapter ? chapterName(book, chapter) : book,
      subtitle: TANAKH_BOOKS.includes(book) ? "Hebrew Bible" : NEW_TESTAMENT_BOOKS.includes(book) ? "New Testament" : APOCRYPHA_BOOKS.includes(book) ? "Apocrypha" : null,
      readUrl: chapter ? scriptureReadUrl({ book, chapter_start: chapter, verse_start: null }) : null,
      notes: null,
      parents: chapter ? [bookChip] : [],
      children: chapter ? [] : chapters.map((c) => ({ name: formatScriptureRef({ book, chapter_start: c, verse_start: null }), slug: `${bookChip.slug}/${c}`, type: "scripture" as const })),
      related: [], songIds: songs.map((s) => s.id), roles,
    };
  }

  // Tags open by slug, or by name (song cards link a culture by its name).
  const columns = "id, name, slug, type, description, aliases";
  const tag = dataOrThrow<any>(await db.from("tags").select(columns).eq("type", kind).eq("slug", slug).maybeSingle())
    ?? dataOrThrow<any>(await db.from("tags").select(columns).eq("type", kind).eq("name", slug).maybeSingle());
  if (!tag) return null;
  const [links, songIds] = await Promise.all([
    db.from("tag_relations")
      .select("kind, tag_id, related_tag_id, a:tags!tag_relations_tag_id_fkey(name, slug, type), b:tags!tag_relations_related_tag_id_fkey(name, slug, type)")
      .or(`tag_id.eq.${tag.id},related_tag_id.eq.${tag.id}`)
      .then(dataOrThrow<any[]>),
    tagSongIds(db, tag.id),
  ]);
  const parents: LinkedTag[] = [], children: LinkedTag[] = [], related: LinkedTag[] = [];
  for (const l of (links ?? []) as any[]) {
    const other = l.tag_id === tag.id ? l.b : l.a;
    if (!other) continue;
    if (l.kind === "parent") (l.tag_id === tag.id ? parents : children).push(other);
    else related.push(other);
  }
  const byName = (a: LinkedTag, b: LinkedTag) => (a.name < b.name ? -1 : 1);
  // A maqam's or usul's other names and spellings (Hijaz, Hicâz). Other tags' aliases only help search.
  const aliases: string[] = kind === "mode" || kind === "rhythm" ? tag.aliases ?? [] : [];
  return {
    kind, slug: tag.slug, name: tag.name, subtitle: null, notes: tag.description ?? null,
    facts: labelled([["Also known as", [aliases.map((a) => ({ text: a, link: null }))]]]),
    parents: parents.sort(byName), children: children.sort(byName), related: related.sort(byName),
    songIds, roles: new Map(),
  };
}

// The songs that belong to a tag: tagged with it or any tag below it, on the
// song itself or on its tune or text (tag_song_pairs, migration 228; the same
// rule counts songs on the Browse hub).
export async function tagSongIds(db: any, tagId: string): Promise<string[]> {
  const rows = await fetchAllRows<{ song_id: string }>((f: number, t: number) =>
    db.rpc("tag_song_pairs", { p_tag_ids: [tagId] }).select("song_id").order("song_id").range(f, t)
  );
  return rows.map((r) => r.song_id);
}

export type SongFilterMeta = FilterableSong & { song_id: string };

// The filter fields (tags, vibe, key, meter, year) for these songs, or for
// every song when no ids are given.
export async function loadSongFilterMeta(db: any, songIds?: string[]): Promise<SongFilterMeta[]> {
  if (songIds && songIds.length === 0) return [];
  return fetchAllRows<SongFilterMeta>((f: number, t: number) =>
    db.rpc("song_filter_meta", songIds ? { p_song_ids: songIds } : {}).order("song_id").range(f, t)
  );
}

// The page's songs, most-known first, as the Song Library orders them: all of
// them, or the first `limit` for a page that shows them a page at a time
// (browse_songs returns at most 200 rows a call, so the pages load together).
// `countOptional` keeps the songs when only the member count fails. Web leaves it off, because it
// would cache the page without the count.
export async function loadBrowseSongs(db: any, songIds: string[], { limit = songIds.length, countOptional = false }: { limit?: number; countOptional?: boolean } = {}): Promise<{ songs: BrowseSongRow[]; members: number }> {
  if (songIds.length === 0) return { songs: [], members: 0 };
  const offsets: number[] = [];
  for (let offset = 0; offset < limit; offset += BROWSE_LIMIT) offsets.push(offset);
  const [pages, members] = await Promise.all([
    Promise.all(offsets.map(async (offset) => {
      const { data, error } = await db.rpc("browse_songs", { p_song_ids: songIds, p_limit: Math.min(BROWSE_LIMIT, limit - offset), p_offset: offset, p_sort: "popularity" });
      if (error) throw error;
      return (data ?? []) as BrowseSongRow[];
    })),
    db.rpc("members_knowing", { p_song_ids: songIds }).then((res: any) => (countOptional && res.error ? null : dataOrThrow<number>(res))),
  ]);
  return { songs: pages.flat(), members: members ?? 0 };
}

export type BrowseRelatedChip = { href: string; label: string; count: number };
export type BrowseRelatedGroup = { key: string; title: string; chips: BrowseRelatedChip[] };

const RELATED_GROUPS: { key: string; kind: string; type: string | null; title: string }[] = [
  { key: "genre", kind: "tag", type: "genre", title: "Genres" },
  { key: "form", kind: "tag", type: "form", title: "Forms" },
  { key: "occasion", kind: "tag", type: "occasion", title: "Occasions" },
  { key: "community", kind: "tag", type: "community", title: "Communities" },
  { key: "person", kind: "person", type: null, title: "Songwriters" },
  { key: "artist", kind: "artist", type: null, title: "Recording artists" },
  { key: "show", kind: "show", type: null, title: "Shows" },
  { key: "culture", kind: "tag", type: "culture", title: "Cultures" },
  { key: "theme", kind: "tag", type: "theme", title: "Themes" },
];

// What's most common among a page's songs (browse_related, migration 207), as
// links onward: a songwriter's genres and co-writers, a genre's songwriters…
// The page's own entry is left out.
export async function loadBrowseRelated(db: any, songIds: string[], self: { kind: BrowseKind; slug: string }): Promise<BrowseRelatedGroup[]> {
  if (songIds.length === 0) return [];
  const rows = (dataOrThrow(await db.rpc("browse_related", { p_song_ids: songIds, p_limit: 8 })) ?? []) as { kind: string; type: string | null; name: string; slug: string; songs: number }[];
  return RELATED_GROUPS.map((g) => ({
    key: g.key,
    title: g.title,
    chips: rows
      .filter((r) => r.kind === g.kind && r.type === g.type)
      .map((r) => {
        const kind = (r.kind === "tag" ? r.type : r.kind) as BrowseKind;
        return { kind, href: browsePath(kind, r.slug), label: r.name, count: r.songs, slug: r.slug };
      })
      .filter((c) => !(c.kind === self.kind && c.slug === self.slug))
      .map(({ href, label, count }) => ({ href, label, count })),
  })).filter((g) => g.chips.length > 0);
}

// The cultures among a page's songs, most songs first, each linking to that
// culture's traditional songs: the Traditional page's "By culture" row.
export function traditionalCultureChips(meta: { cultures: string[] }[]): BrowseChip[] {
  const counts = new Map<string, number>();
  for (const m of meta) for (const c of new Set(m.cultures)) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts]
    .map(([label, count]) => ({ label, count, href: browsePath("culture", label, { traditional: true }) }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

// A songwriter who also records (migration 299): "Also: Recording artist", linking their other page.
function alsoFact(kind: "person" | "artist", other: { name: string; slug: string | null } | null | undefined): BrowseFact[] {
  return other ? [{ label: "Also", groups: [[{ text: KIND_LABEL[kind], link: { kind, key: other.slug ?? other.name } }]] }] : [];
}

const ORIGIN_TYPES = new Set(["culture", "community"]);
// Drops empty lines and empty groups.
function labelled(lines: [string, CardCredit[][]][]): BrowseFact[] {
  return lines.map(([label, groups]) => ({ label, groups: groups.filter((g) => g.length) })).filter((l) => l.groups.length);
}

// "1844 · first printed in Cyfaill y Cantorion"
function dateGroups(year: string | null, publishedIn: string | null | undefined): CardCredit[][] {
  const printed: CardCredit[] = publishedIn ? [{ lead: year ? "first printed in " : "First printed in ", text: publishedIn, link: null }] : [];
  return [when(year), printed];
}

const when = (v: string | number | null | undefined): CardCredit[] => (v == null || v === "" ? [] : [{ text: String(v), link: null }]);
const tagFact = (t: LinkedTag): CardCredit => ({ text: t.name, link: { kind: t.type, key: t.slug } });

// Labelled as on a song page: "Community: Jewish", "Culture: English".
function originFacts(origin: LinkedTag[]): [string, CardCredit[][]][] {
  return (["community", "culture"] as const).map((type) => {
    const tags = origin.filter((t) => t.type === type);
    const label = type === "community" ? (tags.length > 1 ? "Communities" : "Community") : tags.length > 1 ? "Cultures" : "Culture";
    return [label, [tags.map(tagFact)]];
  });
}

// Where a tune or text comes from leads its facts; other tags stay as chips.
function splitOrigin(tags: LinkedTag[]) {
  const sorted = [...tags].sort((a, b) => (a.name < b.name ? -1 : 1));
  return { origin: sorted.filter((t) => ORIGIN_TYPES.has(t.type)), rest: sorted.filter((t) => !ORIGIN_TYPES.has(t.type)) };
}

function sourceFact(r: SourceRef): CardCredit {
  const key = scriptureKey(r);
  return { text: formatSourceRef(r), link: key ? { kind: "scripture", key } : null };
}

// Writers by role, "Traditional" first: "Traditional, arr. Ralph Vaughan Williams".
function writerFacts(credits: any[], prefix: Record<string, string>): CardCredit[] {
  const order = Object.keys(prefix);
  const trad = (c: any) => (c.people.name.toLowerCase() === "traditional" ? 0 : 1);
  return [...credits]
    .filter((c) => c.people)
    .sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || trad(a) - trad(b))
    .map((c): CardCredit => ({
      ...(prefix[c.role] ? { lead: prefix[c.role] } : {}),
      text: c.people.name,
      link: { kind: "person", key: c.people.slug ?? c.people.name },
    }));
}

// "Joel 3 (English 2:28–32)": a chapter's title, with its English numbers where they differ.
function chapterName(book: string, chapter: number): string {
  const ref = { book, chapter_start: chapter, verse_start: null };
  const english = englishEquivalent(ref);
  return english ? `${formatScriptureRef(ref)} (English ${english})` : formatScriptureRef(ref);
}
