import { describe, expect, it } from "vitest";
import { loadBrowseHub, loadBrowseIndex, loadBrowsePaths, loadScriptureIndex, sortBrowseHub } from "./browseHub";

// A minimal stand-in for the Supabase client: each table returns fixed rows.
function fakeDb(tables: Record<string, unknown[]>, rpc: Record<string, unknown>) {
  return {
    from(table: string) {
      const rows = tables[table] ?? [];
      const q: any = {
        select: () => q, order: () => q, eq: () => q, not: () => q, in: () => q,
        range: async () => ({ data: rows, error: null }),
        then: (resolve: (v: unknown) => void) => resolve({ data: rows, error: null }),
      };
      return q;
    },
    rpc: async (name: string) => ({ data: rpc[name] ?? null, error: null }),
  };
}

describe("loadBrowseHub", () => {
  const db = fakeDb(
    {
      tags: [
        { id: "rock", name: "Rock", slug: "rock", type: "genre", is_top_level: true },
        { id: "classic", name: "Classic Rock", slug: "classic-rock", type: "genre", is_top_level: false },
        { id: "folk", name: "Folk", slug: "folk", type: "genre", is_top_level: true },
        { id: "klezmer", name: "Klezmer", slug: "klezmer", type: "genre", is_top_level: true },
        { id: "hymn", name: "Hymn", slug: "hymn", type: "form", is_top_level: true },
        { id: "maqam", name: "Maqam", slug: "maqam", type: "mode", is_top_level: true },
        { id: "hicaz", name: "Hicaz", slug: "hicaz", type: "mode", is_top_level: false },
        { id: "rast", name: "Rast", slug: "rast", type: "mode", is_top_level: false },
        { id: "raga", name: "Raga", slug: "raga", type: "mode", is_top_level: true },
        { id: "yaman", name: "Yaman", slug: "yaman", type: "mode", is_top_level: false },
      ],
      tag_relations: [
        { tag_id: "hicaz", related_tag_id: "maqam" },
        { tag_id: "rast", related_tag_id: "maqam" },
        { tag_id: "yaman", related_tag_id: "raga" },
      ],
      people: [
        { name: "Traditional", slug: "traditional", song_composers: [{ count: 40 }], song_lyricists: [{ count: 30 }] },
        { name: "John Newton", slug: "john-newton", song_composers: [{ count: 0 }], song_lyricists: [{ count: 2 }] },
        { name: "One Song", slug: "one-song", song_composers: [{ count: 1 }], song_lyricists: [{ count: 1 }] },
      ],
      artists: [{ name: "The Weavers", slug: "the-weavers", song_recording_artists: [{ count: 3 }] }],
      productions: [
        { name: "Cinderella", slug: "cinderella-1950", year: 1950, medium: "animated", song_productions: [{ count: 1 }] },
        { name: "Victory", slug: "victory", year: null, medium: null, song_productions: [{ count: 0 }] },
      ],
      text_sources: [
        { text_id: "ps90", book: "Psalms", relation: "metrical" },
        { text_id: "ps133", book: "Psalms", relation: "quoted" },
        { text_id: "etz", book: "Proverbs", relation: "quoted" },
        { text_id: "etz", book: "Lamentations", relation: "quoted" },
        { text_id: "grace", book: "1 Chronicles", relation: "inspired" },
      ],
      songs: [
        { id: "s1", text_id: "ps90" }, { id: "s2", text_id: "ps133" }, { id: "s3", text_id: "ps133" },
        { id: "s4", text_id: "etz" }, { id: "s5", text_id: "grace" },
      ],
      // Songs that set scripture themselves, without a text.
      song_sources: [
        { song_id: "s2", book: "Psalms" },
        { song_id: "s6", book: "Psalms" },
        { song_id: "s7", book: "Sirach" },
      ],
    },
    {
      tag_song_counts: [{ tag_id: "rock", songs: 5 }, { tag_id: "classic", songs: 3 }, { tag_id: "folk", songs: 7 }, { tag_id: "hymn", songs: 2 },
        { tag_id: "maqam", songs: 20 }, { tag_id: "hicaz", songs: 16 }, { tag_id: "rast", songs: 4 }, { tag_id: "raga", songs: 1 }, { tag_id: "yaman", songs: 1 }],
      traditional_culture_counts: [{ name: "Irish", slug: "irish", song_count: 3 }, { name: "Scottish", slug: "scottish", song_count: 5 }],
    }
  );

  it("lists top-level genres with songs, most first, and every form with songs", async () => {
    const hub = await loadBrowseHub(db);
    expect(hub.sections.find((s) => s.type === "genre")?.chips).toEqual([
      { href: "/genres/folk", label: "Folk", count: 7 },
      { href: "/genres/rock", label: "Rock", count: 5 },
    ]);
    expect(hub.sections.find((s) => s.type === "form")?.chips.map((c) => c.label)).toEqual(["Hymn"]);
    expect(hub.sections.find((s) => s.type === "genre")?.all.map((c) => c.label)).toEqual(["Folk", "Rock", "Classic Rock"]);
  });

  it("lists the maqams with songs, most first, without the family itself or other modes", async () => {
    const hub = await loadBrowseHub(db);
    const maqams = hub.sections.find((s) => s.type === "mode");
    expect(maqams?.title).toBe("Maqams");
    expect(maqams?.chips).toEqual([
      { href: "/modes/hicaz", label: "Hicaz", count: 16 },
      { href: "/modes/rast", label: "Rast", count: 4 },
    ]);
  });

  it("lists books of scripture in canonical order, counting each song once, from its text or itself", async () => {
    const hub = await loadBrowseHub(db);
    expect(hub.scripture).toEqual([
      { href: "/scripture/1-chronicles", label: "1 Chronicles", count: 1 },
      { href: "/scripture/psalms", label: "Psalms", count: 4 },
      { href: "/scripture/proverbs", label: "Proverbs", count: 1 },
      { href: "/scripture/lamentations", label: "Lamentations", count: 1 },
      { href: "/scripture/sirach", label: "Sirach", count: 1 },
    ]);
  });

  it("leaves out Traditional and one-song writers, and shows without songs", async () => {
    const hub = await loadBrowseHub(db);
    expect(hub.writers).toEqual([{ href: "/people/john-newton", label: "John Newton", count: 2 }]);
    expect(hub.writerTotal).toBe(2);
    expect(hub.artists.map((a) => a.label)).toEqual(["The Weavers"]);
    expect(hub.shows).toEqual([{ medium: "animated", label: "Animated film", chips: [{ href: "/shows/cinderella-1950", label: "Cinderella (1950)", count: 1 }] }]);
  });

  it("lists each culture's traditional songs, most first", async () => {
    const hub = await loadBrowseHub(db);
    expect(hub.traditional).toEqual([
      { href: "/cultures/scottish/traditional", label: "Scottish", count: 5 },
      { href: "/cultures/irish/traditional", label: "Irish", count: 3 },
    ]);
  });
});

describe("sortBrowseHub", () => {
  const hub = {
    sections: [{ type: "genre" as const, title: "Genres", chips: [{ href: "/g/rock", label: "Rock", count: 9 }, { href: "/g/folk", label: "Folk", count: 3 }], all: [{ href: "/g/rock", label: "Rock", count: 9 }, { href: "/g/folk", label: "Folk", count: 3 }] }],
    writers: [{ href: "/p/z", label: "Zed", count: 5 }, { href: "/p/a", label: "Ann", count: 2 }],
    writerTotal: 2, artists: [], artistTotal: 0,
    shows: [{ medium: "film", label: "Film", chips: [{ href: "/s/b", label: "Beta", count: 4 }, { href: "/s/a", label: "Alpha", count: 1 }] }],
    traditional: [{ href: "/c/s", label: "Scottish", count: 9 }, { href: "/c/i", label: "Irish", count: 2 }],
    scripture: [], prayers: [],
    texts: [{ href: "/t/o", label: "Oseh Shalom", count: 4 }, { href: "/t/a", label: "Adon Olam", count: 2 }], textTotal: 2,
    tunes: [{ href: "/u/s", label: "Slane", count: 3 }, { href: "/u/a", label: "Ash Grove", count: 2 }], tuneTotal: 2,
    books: [{ href: "/books/umh", label: "UMH", count: 6 }, { href: "/books/gtg", label: "GTG", count: 4 }], bookTotal: 2,
  };
  it("keeps the loaded most-songs order", () => {
    expect(sortBrowseHub(hub, "count")).toBe(hub);
  });
  it("lists every section A–Z", () => {
    const az = sortBrowseHub(hub, "az");
    expect(az.sections[0].chips.map((c) => c.label)).toEqual(["Folk", "Rock"]);
    expect(az.sections[0].all.map((c) => c.label)).toEqual(["Folk", "Rock"]);
    expect(az.writers.map((c) => c.label)).toEqual(["Ann", "Zed"]);
    expect(az.shows[0].chips.map((c) => c.label)).toEqual(["Alpha", "Beta"]);
    expect(az.traditional.map((c) => c.label)).toEqual(["Irish", "Scottish"]);
    expect(az.texts.map((c) => c.label)).toEqual(["Adon Olam", "Oseh Shalom"]);
    expect(az.tunes.map((c) => c.label)).toEqual(["Ash Grove", "Slane"]);
    expect(az.books.map((c) => c.label)).toEqual(["GTG", "UMH"]);
  });
});

describe("loadBrowseIndex artists", () => {
  it("counts the songs of the duos an artist is in, and leaves out artists with none", async () => {
    const db = fakeDb({
      artists: [
        { name: "Lene Varga", slug: "lene-varga", song_recording_artists: [{ count: 2 }], member_of: [{ group: { song_recording_artists: [{ count: 1 }] } }] },
        { name: "Tobin Ashe", slug: "tobin-ashe", song_recording_artists: [{ count: 0 }], member_of: [{ group: { song_recording_artists: [{ count: 1 }] } }] },
        { name: "Nobody Yet", slug: "nobody-yet", song_recording_artists: [{ count: 0 }], member_of: [] },
      ],
    }, {});
    expect(await loadBrowseIndex(db, "artist")).toEqual([
      { href: "/artists/lene-varga", label: "Lene Varga", count: 3 },
      { href: "/artists/tobin-ashe", label: "Tobin Ashe", count: 1 },
    ]);
  });
});

describe("texts and tunes", () => {
  const db = fakeDb({
    texts: [
      { title: "Oseh Shalom", slug: "oseh-shalom", songs: [{ count: 4 }] },
      { title: "Adon Olam", slug: "adon-olam", songs: [{ count: 1 }] },
      { title: "Not Sung Yet", slug: "not-sung-yet", songs: [{ count: 0 }] },
    ],
    tunes: [
      { name: "Slane", slug: "slane", songs: [{ count: 2 }] },
      { name: "Beecher", slug: "beecher", songs: [{ count: 1 }] },
      { name: null, slug: "tune-1", songs: [{ count: 3 }] },
    ],
  }, {});

  it("lists every one with songs A–Z, leaving out tunes with no name", async () => {
    expect(await loadBrowseIndex(db, "text")).toEqual([
      { href: "/texts/adon-olam", label: "Adon Olam", count: 1 },
      { href: "/texts/oseh-shalom", label: "Oseh Shalom", count: 4 },
    ]);
    expect((await loadBrowseIndex(db, "tune")).map((c) => c.label)).toEqual(["Beecher", "Slane"]);
  });

  it("shows the shared ones on the hub, and counts them all", async () => {
    const hub = await loadBrowseHub(db);
    expect(hub.texts.map((c) => c.label)).toEqual(["Oseh Shalom"]);
    expect(hub.textTotal).toBe(2);
    expect(hub.tunes.map((c) => c.label)).toEqual(["Slane"]);
    expect(hub.tuneTotal).toBe(2);
  });
});

describe("books", () => {
  const db = fakeDb({
    collections: [
      { id: "gtg", slug: "glory-to-god", name: "Glory to God", edition: null },
      { id: "umh", slug: "the-united-methodist-hymnal", name: "The United Methodist Hymnal", edition: null },
      { id: "barberpole", slug: "barberpole-cat-songbook-vol-i", name: "Barberpole Cat Songbook", edition: "Vol. I" },
      { id: "empty", slug: "empty-book", name: "Empty Book", edition: null },
    ],
    collection_entries: [
      // A hymn printed twice in the same book still counts once.
      { collection_id: "gtg", song_id: "s1" },
      { collection_id: "gtg", song_id: "s1" },
      { collection_id: "gtg", song_id: "s2" },
      { collection_id: "umh", song_id: "s3" },
      { collection_id: "barberpole", song_id: "s4" },
      // A text-only entry (no song matched yet) doesn't count.
      { collection_id: "umh", song_id: null },
    ],
  }, {});

  it("lists every book with a song A-Z, naming one by its edition, leaving out books with none", async () => {
    expect(await loadBrowseIndex(db, "book")).toEqual([
      { href: "/books/barberpole-cat-songbook-vol-i", label: "Barberpole Cat Songbook, Vol. I", count: 1 },
      { href: "/books/glory-to-god", label: "Glory to God", count: 2 },
      { href: "/books/the-united-methodist-hymnal", label: "The United Methodist Hymnal", count: 1 },
    ]);
  });

  it("shows them on the hub, most songs first (ties A-Z), and counts them all", async () => {
    const hub = await loadBrowseHub(db);
    expect(hub.books).toEqual([
      { href: "/books/glory-to-god", label: "Glory to God", count: 2 },
      { href: "/books/barberpole-cat-songbook-vol-i", label: "Barberpole Cat Songbook, Vol. I", count: 1 },
      { href: "/books/the-united-methodist-hymnal", label: "The United Methodist Hymnal", count: 1 },
    ]);
    expect(hub.bookTotal).toBe(3);
  });
});

describe("loadScriptureIndex", () => {
  it("groups books by part of the Bible, with the chapters songs set, each song counted once", async () => {
    const db = fakeDb({
      text_sources: [
        { text_id: "t1", book: "Psalms", chapter_start: 133, chapter_end: null },
        { text_id: "t1", book: "Psalms", chapter_start: 9, chapter_end: 10 },
        { text_id: "unsung", book: "Ruth", chapter_start: 1, chapter_end: null },
      ],
      songs: [{ id: "s1", text_id: "t1" }, { id: "s2", text_id: "t1" }],
      song_sources: [
        { song_id: "s1", book: "Psalms", chapter_start: 133, chapter_end: null },
        { song_id: "s3", book: "Luke", chapter_start: null, chapter_end: null },
      ],
    }, {});
    expect(await loadScriptureIndex(db)).toEqual([
      { title: "Hebrew Bible", books: [{
        chip: { href: "/scripture/psalms", label: "Psalms", count: 2 },
        chapters: [9, 10, 133].map((c) => ({ href: `/scripture/psalms/${c}`, label: String(c), count: 2 })),
      }] },
      { title: "New Testament", books: [{ chip: { href: "/scripture/luke", label: "Luke", count: 1 }, chapters: [] }] },
    ]);
  });
});

describe("loadBrowsePaths", () => {
  const db = fakeDb(
    {
      tags: [
        { id: "folk", name: "Folk", slug: "folk", type: "genre", is_top_level: true },
        { id: "empty", name: "Empty", slug: "empty", type: "genre", is_top_level: true },
        { id: "dorian", name: "Dorian", slug: "dorian", type: "mode", is_top_level: true },
      ],
      people: [
        { name: "Traditional", slug: "traditional", song_composers: [{ count: 4 }], song_lyricists: [{ count: 4 }] },
        { name: "John Newton", slug: "john-newton", song_composers: [{ count: 0 }], song_lyricists: [{ count: 2 }] },
        { name: "No Songs", slug: "no-songs", song_composers: [{ count: 0 }], song_lyricists: [{ count: 0 }] },
      ],
      artists: [{ name: "The Weavers", slug: "the-weavers", song_recording_artists: [{ count: 3 }] }],
      productions: [{ name: "Cinderella", slug: "cinderella-1950", year: 1950, medium: "animated", song_productions: [{ count: 1 }] }],
      tunes: [{ slug: "new-britain", songs: [{ count: 2 }] }, { slug: "unused", songs: [{ count: 0 }] }],
      texts: [{ slug: "amazing-grace", songs: [{ count: 1 }] }, { slug: null, songs: [{ count: 1 }] }],
      text_sources: [{ text_id: "ps23", book: "Psalms" }],
      songs: [{ id: "s1", text_id: "ps23" }],
      song_sources: [],
      collections: [
        { id: "gtg", slug: "glory-to-god", name: "Glory to God", edition: null },
        { id: "empty", slug: "empty-book", name: "Empty Book", edition: null },
      ],
      collection_entries: [{ collection_id: "gtg", song_id: "s1" }],
    },
    {
      tag_song_counts: [{ tag_id: "folk", songs: 3 }, { tag_id: "dorian", songs: 1 }, { tag_id: "empty", songs: 0 }],
      traditional_culture_counts: [{ name: "Irish", slug: "irish", song_count: 3 }],
    }
  );

  it("lists every browse page that has songs, of every kind", async () => {
    expect((await loadBrowsePaths(db)).sort()).toEqual([
      "/artists/the-weavers",
      "/books/glory-to-god",
      "/cultures/irish/traditional",
      "/genres/folk",
      "/modes/dorian",
      "/people/john-newton",
      "/scripture/psalms",
      "/shows/cinderella-1950",
      "/texts/amazing-grace",
      "/tunes/new-britain",
    ]);
  });
});
