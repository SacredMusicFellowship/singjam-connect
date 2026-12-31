import { describe, expect, it, vi } from "vitest";
import { loadBrowseHub, loadBrowseIndex, loadBrowsePaths, loadScriptureIndex, sortBrowseHub } from "./browseHub";

// A minimal stand-in for the Supabase client: each table returns fixed rows.
function fakeDb(tables: Record<string, unknown[]>, rpc: Record<string, unknown>) {
  return {
    from(table: string) {
      const rows = tables[table] ?? [];
      const q: any = {
        select: () => q, order: () => q, eq: () => q, not: () => q, in: () => q,
        range: async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null }),
        then: (resolve: (v: unknown) => void) => resolve({ data: rows, error: null }),
      };
      return q;
    },
    rpc: (name: string) => {
      const rows = (rpc[name] ?? null) as unknown[] | null;
      const q: any = {
        order: () => q,
        range: async (from: number, to: number) => ({ data: rows?.slice(from, to + 1) ?? null, error: null }),
        then: (resolve: (v: unknown) => void) => resolve({ data: rows, error: null }),
      };
      return q;
    },
  };
}

// The database returns a limited number of rows a request: 1,000 locally, about 10,000 on the live site.
describe("lists longer than one request returns", () => {
  it("keeps every show and every tag, on Browse and in the sitemap", async () => {
    const n = 1001;
    const each = <T,>(row: (i: number) => T) => Array.from({ length: n }, (_, i) => row(i));
    const db = fakeDb(
      {
        productions: each((i) => ({ name: `Show ${i}`, slug: `show-${i}`, year: null, medium: "stage", song_productions: [{ count: 1 }] })),
        tags: each((i) => ({ id: `t${i}`, name: `Theme ${i}`, slug: `theme-${i}`, type: "theme", is_top_level: true })),
      },
      { tag_song_counts: each((i) => ({ tag_id: `t${i}`, songs: 1 })) },
    );
    expect((await loadBrowseHub(db)).shows.flatMap((g) => g.chips)).toHaveLength(n);
    const paths = await loadBrowsePaths(db);
    expect(paths).toContain("/shows/show-1000");
    expect(paths).toContain("/themes/theme-1000");
  });

  it("counts the tags once for the sitemap", async () => {
    const db = fakeDb({}, { tag_song_counts: [] });
    const rpc = vi.spyOn(db, "rpc");
    await loadBrowsePaths(db);
    expect(rpc.mock.calls.filter(([name]) => name === "tag_song_counts")).toHaveLength(1);
  });

  it("asks for the songs of hundreds of texts in batches, so the address isn't too long", async () => {
    const texts = Array.from({ length: 450 }, (_, i) => ({ text_id: `t${i}`, book: "Psalms", chapter_start: 23 }));
    const asked: number[] = [];
    const db = {
      from(table: string) {
        let rows: any[] = table === "text_sources" ? texts : table === "songs" ? texts.map((t, i) => ({ id: `s${i}`, text_id: t.text_id })) : [];
        const q: any = {
          select: () => q, order: () => q, not: () => q,
          in: (col: string, ids: string[]) => { asked.push(ids.length); rows = rows.filter((r) => ids.includes(r[col])); return q; },
          range: async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null }),
        };
        return q;
      },
    };
    const [{ books }] = await loadScriptureIndex(db);
    expect(books[0].chip.count).toBe(450);
    expect(Math.max(...asked)).toBe(100);
  });
});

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
    },
    {
      tag_song_counts: [{ tag_id: "folk", songs: 3 }, { tag_id: "dorian", songs: 1 }, { tag_id: "empty", songs: 0 }],
      traditional_culture_counts: [{ name: "Irish", slug: "irish", song_count: 3 }],
    }
  );

  it("lists every browse page that has songs, of every kind", async () => {
    expect((await loadBrowsePaths(db)).sort()).toEqual([
      "/artists/the-weavers",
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
