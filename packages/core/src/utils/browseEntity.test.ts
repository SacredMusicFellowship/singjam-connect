import { describe, expect, it } from "vitest";
import { loadBrowseEntity, loadBrowseRelated, loadBrowseSongs, loadSongFilterMeta, tagSongIds, traditionalCultureChips } from "./browseEntity";

describe("loadBrowseRelated", () => {
  const rows = [
    { kind: "tag", type: "genre", name: "Rock", slug: "rock", songs: 73 },
    { kind: "tag", type: "genre", name: "Pop", slug: "pop", songs: 66 },
    { kind: "person", type: null, name: "John Lennon", slug: "john-lennon", songs: 74 },
    { kind: "person", type: null, name: "Paul McCartney", slug: "paul-mccartney", songs: 72 },
    { kind: "artist", type: null, name: "The Beatles", slug: "the-beatles", songs: 72 },
    { kind: "tag", type: "language", name: "English", slug: "english", songs: 74 },
  ];
  const db = { rpc: async () => ({ data: rows, error: null }) };

  it("groups what's common among the songs into links, leaving out the page itself", async () => {
    const groups = await loadBrowseRelated(db, ["s1"], { kind: "person", slug: "john-lennon" });
    expect(groups.map((g) => g.title)).toEqual(["Genres", "Songwriters", "Recording artists"]);
    expect(groups.find((g) => g.key === "person")?.chips).toEqual([{ href: "/people/paul-mccartney", label: "Paul McCartney", count: 72 }]);
    expect(groups[0].chips.map((c) => c.href)).toEqual(["/genres/rock", "/genres/pop"]);
  });

  it("returns nothing for a page without songs", async () => {
    expect(await loadBrowseRelated(db, [], { kind: "genre", slug: "rock" })).toEqual([]);
  });
});

describe("traditionalCultureChips", () => {
  it("counts each culture once per song, most songs first, linking to its traditional songs", () => {
    expect(traditionalCultureChips([{ cultures: ["Irish", "Scottish"] }, { cultures: ["Irish", "Irish"] }, { cultures: [] }])).toEqual([
      { label: "Irish", count: 2, href: "/cultures/Irish/traditional" },
      { label: "Scottish", count: 1, href: "/cultures/Scottish/traditional" },
    ]);
  });
});

// Each table answers with fixed rows; maybeSingle gives the first.
function fakeDb(tables: Record<string, any[]>) {
  return {
    from(table: string) {
      let rows = tables[table] ?? [];
      const q: any = {
        select: () => q, order: () => q, not: () => q,
        eq: (col: string, v: unknown) => { rows = rows.filter((r) => !(col in r) || r[col] === v); return q; },
        in: (col: string, vals: unknown[]) => { rows = rows.filter((r) => vals.includes(r[col])); return q; },
        range: async () => ({ data: rows, error: null }),
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
      };
      return q;
    },
    rpc: async () => ({ data: [], error: null }),
  };
}

describe("loadBrowseEntity facts", () => {
  it("labels a tune's writers by role, origin, date with its first printing, and meter", async () => {
    const db = fakeDb({
      tunes: [{
        id: "t", slug: "kingsfold", tune_label: "Kingsfold", meter: "CMD", year: 1906, year_precision: "exact", published_in: "The English Hymnal", notes: null,
        tune_credits: [{ role: "arranger", people: { name: "Ralph Vaughan Williams", slug: "rvw" } }, { role: "composer", people: { name: "Traditional", slug: "traditional" } }],
        tune_tags: [{ tags: { name: "English", slug: "english", type: "culture" } }, { tags: { name: "Dorian", slug: "dorian", type: "mode" } }],
      }],
      songs: [{ id: "s1" }],
    });
    const e = await loadBrowseEntity(db, "tune", "kingsfold");
    expect(e?.facts).toEqual([
      { label: "Music", groups: [[{ text: "Traditional", link: { kind: "person", key: "traditional" } }, { lead: "arr. ", text: "Ralph Vaughan Williams", link: { kind: "person", key: "rvw" } }]] },
      { label: "Culture", groups: [[{ text: "English", link: { kind: "culture", key: "english" } }]] },
      { label: "Date", groups: [[{ text: "1906", link: null }], [{ lead: "first printed in ", text: "The English Hymnal", link: null }]] },
      { label: "Meter", groups: [[{ text: "CMD", link: null }]] },
    ]);
    expect(e?.related.map((t) => t.name)).toEqual(["Dorian"]);
  });

  it("lists a text's sources in order and drops a language the culture already names", async () => {
    const db = fakeDb({
      texts: [{
        id: "x", title: "Etz Chayim Hi", year: 1550, year_precision: "century", notes: null, text_credits: [],
        text_titles: [{ title: "Eitz Chayim Hi", kind: "transliteration" }, { title: "עץ חיים היא", kind: "original" }],
        text_sources: [
          { id: "c", corpus: "tanakh", book: "Lamentations", chapter_start: 5, verse_start: 21, relation: "quoted" },
          { id: "a", corpus: "tanakh", book: "Proverbs", chapter_start: 3, verse_start: 18, relation: "quoted" },
          { id: "b", corpus: "tanakh", book: "Proverbs", chapter_start: 3, verse_start: 17, relation: "quoted" },
        ],
        text_tags: [{ tags: { name: "Jewish", slug: "jewish", type: "community" } }, { tags: { name: "Hebrew", slug: "hebrew", type: "language" } }],
      }],
      songs: [{ id: "s1" }],
    });
    const e = await loadBrowseEntity(db, "text", "etz-chayim-hi");
    expect(e?.facts?.map((l) => `${l.label}: ${l.groups.map((g) => g.map((c) => c.text).join(", ")).join(" · ")}`)).toEqual([
      "Community: Jewish", "Date: 16th c.", "Sources: Proverbs 3:17 · Proverbs 3:18 · Lamentations 5:21", "Language: Hebrew",
    ]);
    expect(e?.facts?.[2].groups[0][0].link).toEqual({ kind: "scripture", key: "proverbs/3" });
    expect(e?.subtitle).toBe("עץ חיים היא");
  });
});

describe("loadBrowseEntity artists", () => {
  const db = fakeDb({
    artists: [
      { id: "duo", name: "Tobin Ashe & Lene Varga", slug: "tobin-ashe-lene-varga", member_of: [],
        members: [{ position: 1, member: { name: "Lene Varga", slug: "lene-varga" } }, { position: 0, member: { name: "Tobin Ashe", slug: "tobin-ashe" } }] },
      { id: "lene", name: "Lene Varga", slug: "lene-varga", members: [], member_of: [{ group: { id: "duo", name: "Tobin Ashe & Lene Varga", slug: "tobin-ashe-lene-varga" } }] },
    ],
    song_recording_artists: [
      { song_id: "solo", artist_id: "lene", year: 1975 },
      { song_id: "duet", artist_id: "duo", year: 1983 },
    ],
  });

  it("lists a duo's artists and its songs", async () => {
    const e = await loadBrowseEntity(db, "artist", "tobin-ashe-lene-varga");
    expect(e?.facts).toEqual([{ label: "Artists", groups: [[
      { text: "Tobin Ashe", link: { kind: "artist", key: "tobin-ashe" } }, { text: "Lene Varga", link: { kind: "artist", key: "lene-varga" } },
    ]] }]);
    expect(e?.songIds).toEqual(["duet"]);
  });

  it("lists an artist's own songs and the songs of the duos they're in", async () => {
    const e = await loadBrowseEntity(db, "artist", "lene-varga");
    expect(e?.songIds).toEqual(["solo", "duet"]);
    expect(e?.roles.size).toBe(0);
    expect(e?.facts).toEqual([{ label: "Also in", groups: [[{ text: "Tobin Ashe & Lene Varga", link: { kind: "artist", key: "tobin-ashe-lene-varga" } }]] }]);
  });
});

describe("loadBrowseEntity songwriter who also records", () => {
  const db = fakeDb({
    people: [
      { id: "p-tobin", name: "Tobin Ashe", slug: "tobin-ashe", notes: null },
      { id: "p-mara", name: "Mara Quill", slug: "mara-quill", notes: null },
    ],
    artists: [
      { id: "a-tobin", name: "Tobin Ashe", slug: "tobin-ashe", person_id: "p-tobin", person: { name: "Tobin Ashe", slug: "tobin-ashe" }, members: [], member_of: [] },
      { id: "a-lene", name: "Lene Varga", slug: "lene-varga", person_id: null, person: null, members: [], member_of: [] },
    ],
    song_composers: [{ song_id: "s1", person_id: "p-tobin" }, { song_id: "s2", person_id: "p-mara" }],
    song_lyricists: [],
    song_recording_artists: [{ song_id: "s1", artist_id: "a-tobin", year: 1990 }],
  });

  it("links a songwriter's page to their recording artist page", async () => {
    const e = await loadBrowseEntity(db, "person", "tobin-ashe");
    expect(e?.facts).toEqual([{ label: "Also", groups: [[{ text: "Recording artist", link: { kind: "artist", key: "tobin-ashe" } }]] }]);
  });

  it("links a recording artist's page to their songwriter page", async () => {
    const e = await loadBrowseEntity(db, "artist", "tobin-ashe");
    expect(e?.facts).toEqual([{ label: "Also", groups: [[{ text: "Songwriter", link: { kind: "person", key: "tobin-ashe" } }]] }]);
  });

  it("adds no link when the other page doesn't exist", async () => {
    expect((await loadBrowseEntity(db, "person", "mara-quill"))?.facts).toEqual([]);
    expect((await loadBrowseEntity(db, "artist", "lene-varga"))?.facts).toEqual([]);
  });
});

describe("loadBrowseEntity scripture", () => {
  const db = fakeDb({
    text_sources: [
      { id: "1", text_id: "watts", corpus: "tanakh", book: "Psalms", chapter_start: 90, verse_start: null, relation: "metrical" },
      { id: "2", text_id: "hinei", corpus: "tanakh", book: "Psalms", chapter_start: 133, verse_start: 1, relation: "quoted" },
    ],
    song_sources: [
      { id: "3", song_id: "s3", corpus: "tanakh", book: "Psalms", chapter_start: 90, verse_start: 12, relation: "quoted" },
      { id: "4", song_id: "s4", corpus: "tanakh", book: "Psalms", chapter_start: 121, verse_start: 1, relation: "quoted" },
      { id: "5", song_id: "s5", corpus: "apocrypha", book: "Sirach", chapter_start: 44, verse_start: 1, relation: "quoted" },
    ],
    songs: [
      { id: "s1", text_id: "watts", tune_id: "st-anne" }, { id: "s2", text_id: "hinei", tune_id: null },
      { id: "s3", text_id: "watts", tune_id: "st-anne" }, { id: "s4", text_id: null, tune_id: null }, { id: "s5", text_id: null, tune_id: null },
    ],
  });
  it("lists a chapter's settings with a link to read it", async () => {
    const e = await loadBrowseEntity(db, "scripture", "psalms/90");
    expect(e?.name).toBe("Psalm 90");
    expect(e?.songIds).toEqual(["s1", "s3"]);
    expect(e?.roles.get("s1")).toBe("After Psalm 90");
    // A song's own quotation of the psalm leads over its text's metrical version.
    expect(e?.roles.get("s3")).toBe("Psalm 90:12");
    expect(e?.readUrl?.href).toBe("https://www.sefaria.org/Psalms.90?lang=bi");
    expect(e?.parents).toEqual([{ name: "Psalms", slug: "psalms", type: "scripture" }]);
  });
  it("lists a book's chapters and leaves the passage off cards that already show it", async () => {
    const e = await loadBrowseEntity(db, "scripture", "psalms");
    expect(e?.children.map((c) => c.slug)).toEqual(["psalms/90", "psalms/121", "psalms/133"]);
    expect(e?.songIds).toEqual(["s1", "s2", "s3", "s4"]);
    expect(e?.roles.has("s2")).toBe(false);
    expect(e?.roles.has("s4")).toBe(false);
    expect(await loadBrowseEntity(db, "scripture", "masnavi")).toBeNull();
  });
  it("finds no chapter a book doesn't have, in either numbering", async () => {
    for (const slug of ["psalms/151", "psalms/0", "psalms/-1", "psalms/1.5", "psalms/x", "psalms/1e2", "psalms/0x10", "psalms/90/extra", "malachi/5"])
      expect(await loadBrowseEntity(db, "scripture", slug)).toBeNull();
    for (const slug of ["psalms/150", "joel/4"])
      expect((await loadBrowseEntity(db, "scripture", slug))?.slug).toBe(slug);
  });
  it("gives one address to each book and chapter, however it was typed", async () => {
    expect((await loadBrowseEntity(db, "scripture", "PSALMS/090"))?.slug).toBe("psalms/90");
    expect((await loadBrowseEntity(db, "scripture", "Psalms"))?.slug).toBe("psalms");
  });
  it("opens Malachi 4, which only English Bibles have, at the Hebrew chapter its songs are listed under", async () => {
    const e = await loadBrowseEntity(db, "scripture", "malachi/4");
    expect(e).toMatchObject({ slug: "malachi/3", name: "Malachi 3 (English 3–4)" });
    expect(e?.readUrl?.href).toBe("https://www.sefaria.org/Malachi.3?lang=bi");
  });
  it("lists every chapter a passage covers on its book's page, up to the book's last", async () => {
    const sources = [
      { id: "1", text_id: "sea", corpus: "tanakh", book: "Exodus", chapter_start: 3, chapter_end: 5, relation: "quoted" },
      { id: "2", text_id: "sea", corpus: "tanakh", book: "Exodus", chapter_start: 40, chapter_end: 41, relation: "quoted" },
    ];
    const e = await loadBrowseEntity(fakeDb({ text_sources: sources }), "scripture", "exodus");
    expect(e?.children.map((c) => c.slug)).toEqual(["exodus/3", "exodus/4", "exodus/5", "exodus/40"]);
  });
  it("gives a chapter's English numbers in its title where they differ", async () => {
    expect((await loadBrowseEntity(db, "scripture", "joel/3"))?.name).toBe("Joel 3 (English 2:28–32)");
    expect((await loadBrowseEntity(db, "scripture", "malachi/3"))?.name).toBe("Malachi 3 (English 3–4)");
    expect((await loadBrowseEntity(db, "scripture", "psalms/90"))?.name).toBe("Psalm 90");
  });
  it("opens a book of the Apocrypha", async () => {
    const e = await loadBrowseEntity(db, "scripture", "sirach");
    expect(e?.subtitle).toBe("Apocrypha");
    expect(e?.songIds).toEqual(["s5"]);
  });
});

// An rpc call that records its arguments and pages its rows by range.
function rpcDb(rows: Record<string, any[] | ((args: any) => any[])>) {
  const calls: { fn: string; args: any }[] = [];
  return {
    calls,
    rpc(fn: string, args: any) {
      calls.push({ fn, args });
      const all = typeof rows[fn] === "function" ? (rows[fn] as (a: any) => any[])(args) : (rows[fn] as any[]) ?? [];
      const q: any = {
        select: () => q, order: () => q,
        range: async (f: number, t: number) => ({ data: all.slice(f, t + 1), error: null }),
        then: (res: any, rej: any) => Promise.resolve({ data: all, error: null }).then(res, rej),
      };
      return q;
    },
  };
}

describe("tagSongIds", () => {
  it("asks tag_song_pairs for the tag and pages through every song", async () => {
    const ids = Array.from({ length: 1500 }, (_, i) => ({ song_id: `s${i}` }));
    const db = rpcDb({ tag_song_pairs: ids });
    const out = await tagSongIds(db, "t1");
    expect(out).toHaveLength(1500);
    expect(db.calls.map((c) => c.args)).toEqual([{ p_tag_ids: ["t1"] }, { p_tag_ids: ["t1"] }]);
  });
});

describe("loadSongFilterMeta", () => {
  it("asks for just these songs, or every song when none are given", async () => {
    const db = rpcDb({ song_filter_meta: [{ song_id: "a" }] });
    await loadSongFilterMeta(db, ["a", "b"]);
    await loadSongFilterMeta(db);
    expect(db.calls.map((c) => c.args)).toEqual([{ p_song_ids: ["a", "b"] }, {}]);
  });

  it("skips the call for an empty list", async () => {
    const db = rpcDb({});
    expect(await loadSongFilterMeta(db, [])).toEqual([]);
    expect(db.calls).toEqual([]);
  });
});

describe("loadBrowseSongs", () => {
  it("asks for every 200-song page at once and keeps them in order", async () => {
    const ids = Array.from({ length: 450 }, (_, i) => `s${i}`);
    const db = rpcDb({
      browse_songs: (a) => ids.slice(a.p_offset, a.p_offset + a.p_limit).map((song_id) => ({ song_id })),
      members_knowing: () => 7 as any,
    });
    const { songs, members } = await loadBrowseSongs(db, ids);
    expect(songs.map((s) => s.song_id)).toEqual(ids);
    expect(members).toBe(7);
    expect(db.calls.filter((c) => c.fn === "browse_songs").map((c) => c.args.p_offset)).toEqual([0, 200, 400]);
  });

  it("asks for only the first songs when given a limit", async () => {
    const db = rpcDb({ browse_songs: () => [], members_knowing: () => 0 as any });
    await loadBrowseSongs(db, Array.from({ length: 450 }, (_, i) => `s${i}`), { limit: 20 });
    expect(db.calls.filter((c) => c.fn === "browse_songs").map((c) => [c.args.p_offset, c.args.p_limit])).toEqual([[0, 20]]);
  });
});

describe("loadBrowseEntity tags", () => {
  const tagDb = (tag: Record<string, unknown>) => {
    const q: any = {
      select: () => q, eq: () => q, or: async () => ({ data: [], error: null }), order: () => q,
      range: async () => ({ data: [], error: null }),
      maybeSingle: async () => ({ data: tag, error: null }),
    };
    return { from: () => q, rpc: () => q };
  };

  it("names a maqam's other names and spellings", async () => {
    const e = await loadBrowseEntity(tagDb({ id: "h", name: "Hicaz", slug: "hicaz", type: "mode", description: null, aliases: ["Hijaz", "Hicâz"] }), "mode", "hicaz");
    expect(e?.facts).toEqual([{ label: "Also known as", groups: [[{ text: "Hijaz", link: null }, { text: "Hicâz", link: null }]] }]);
  });

  it("names an usul's other spellings", async () => {
    const e = await loadBrowseEntity(tagDb({ id: "d", name: "Düyek", slug: "duyek", type: "rhythm", description: null, aliases: ["Duyek"] }), "rhythm", "duyek");
    expect(e?.facts).toEqual([{ label: "Also known as", groups: [[{ text: "Duyek", link: null }]] }]);
  });

  it("leaves out the aliases of other tags, which only help search", async () => {
    const e = await loadBrowseEntity(tagDb({ id: "r", name: "R&B", slug: "r-and-b", type: "genre", description: null, aliases: ["Rhythm and blues"] }), "genre", "r-and-b");
    expect(e?.facts).toEqual([]);
  });

  it("adds nothing for a maqam without other names", async () => {
    const e = await loadBrowseEntity(tagDb({ id: "r", name: "Rast", slug: "rast", type: "mode", description: null, aliases: [] }), "mode", "rast");
    expect(e?.facts).toEqual([]);
  });
});

// Web caches these pages until their content changes, so a failed read must never look like an empty one.
describe("a failed read", () => {
  const error = new Error("canceling statement due to statement timeout");
  const failing = () => {
    const q: any = new Proxy({}, { get: (_, key) => (key === "then" ? (done: any) => Promise.resolve({ data: null, error }).then(done) : key === "maybeSingle" || key === "range" ? async () => ({ data: null, error }) : () => q) });
    return { from: () => q, rpc: async () => ({ data: null, error }) };
  };

  it.each(["person", "artist", "show", "tune", "text", "prayer", "scripture", "genre"] as const)("throws instead of saying there's no such %s", async (kind) => {
    await expect(loadBrowseEntity(failing(), kind, kind === "scripture" ? "psalms" : "x")).rejects.toBe(error);
  });

  it("finds nothing at an address the database would refuse", async () => {
    expect(await loadBrowseEntity(failing(), "person", "x\u0000")).toBeNull();
  });

  it("keeps the songs when only the member count fails, if asked to", async () => {
    const db = { rpc: async (name: string) => (name === "browse_songs" ? { data: [{ song_id: "s1" }], error: null } : { data: null, error }) };
    expect(await loadBrowseSongs(db, ["s1"], { countOptional: true })).toEqual({ songs: [{ song_id: "s1" }], members: 0 });
    await expect(loadBrowseSongs(db, ["s1"])).rejects.toBe(error);
  });

  it("throws instead of leaving out the related links", async () => {
    await expect(loadBrowseRelated(failing(), ["s1"], { kind: "genre", slug: "x" })).rejects.toBe(error);
  });
});
