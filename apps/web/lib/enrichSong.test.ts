import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const answers = vi.hoisted(() => ({
  gpt: {} as Record<string, unknown>, claude: {} as Record<string, unknown>, claudeSchemas: [] as any[], claudePrompts: [] as string[], claudeSystems: [] as any[],
  gptPrompts: [] as string[], gptEfforts: [] as string[], gptCacheKeys: [] as (string | undefined)[], claudeNoJson: false,
}));

vi.mock("openai", () => ({
  default: class {
    chat = {
      completions: {
        create: async (req: any) => (answers.gptEfforts.push(req.reasoning_effort), answers.gptPrompts.push(req.messages?.[1]?.content ?? ""),
          answers.gptCacheKeys.push(req.prompt_cache_key),
          { model: "gpt", usage: {}, choices: [{ message: { content: JSON.stringify({ fields: answers.gpt }) } }] }),
      },
    };
  },
}));
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    beta = {
      messages: {
        create: async (req: any) => (answers.claudeSchemas.push(req.output_config?.format?.schema), answers.claudePrompts.push(req.messages?.[0]?.content ?? ""),
          answers.claudeSystems.push(req.system), {
          model: "claude",
          usage: { input_tokens: 0, output_tokens: 0 },
          stop_reason: "end_turn",
          content: [{ type: "text", text: answers.claudeNoJson && !req.output_config?.format ? "I don't know this song." : JSON.stringify({ fields: answers.claude }) }],
        }),
      },
    };
  },
}));

import { SONG_TAG_VOCABULARY } from "@singjam/core";
import { enrichSong } from "./songEnrichment";

type Row = Record<string, unknown>;
const hi = (v: unknown) => ({ v, c: "high" });
// The fields a prompt asks for ("Fill these fields: a, b.").
const fieldsAsked = (prompts: string[]) =>
  prompts.flatMap((p) => p.match(/Fill these fields: (.*)\./)?.[1].split(", ") ?? []);

// A song with everything filled in except its production and alternate titles.
const allTags = ["genre", "theme", "language", "culture", "form", "occasion", "community"].map((type) => ({ context: "general", tags: { type } }));

// The tags table: every name the enrichment vocabulary offers.
const catalogue = Object.values(SONG_TAG_VOCABULARY).flat();

function fakeDb(songTags: Row[] = allTags, over: Row = {}) {
  const writes: { table: string; row: Row | Row[] }[] = [];
  const song = {
    id: "song-1", title: "Cups (When I'm Gone)", display_artist: "Anna Kendrick", year_written: 1931, tonality: "Major", meter: "4", vibe: "Ballad",
    first_line: "x", hook: "y", song_composers: [{ count: 1 }], song_lyricists: [{ count: 1 }], song_tags: songTags,
    notes: null, genius_url: null, song_productions: [], song_alternate_titles: [],
    song_recording_artists: [{ artist_id: "a1", year: 2012, position: 0, artists: { name: "Anna Kendrick" } }],
    ...over,
  };
  const db = {
    from(table: string) {
      const q: any = {
        select: () => q,
        in: () => q,
        upsert: (row: Row | Row[]) => { writes.push({ table, row }); return Promise.resolve({ error: null }); },
        eq: () => q,
        neq: () => q,
        delete: () => { writes.push({ table, row: { deleted: true } }); return q; },
        ilike: () => q,
        order: () => q,
        limit: () => q,
        single: async () => ({ data: table === "songs" ? song : null }),
        maybeSingle: async () => ({ data: null }),
        update: (row: Row) => { writes.push({ table, row }); return q; },
        then: (resolve: (v: unknown) => void) =>
          resolve({ error: null, data: table === "tags" ? catalogue.map((name) => ({ id: `tag:${name}`, name, aliases: [] })) : null }),
        insert: (row: Row | Row[]) => {
          writes.push({ table, row });
          if (table === "productions") return { select: () => ({ single: async () => ({ data: { id: "p1" } }) }) };
          const id = Array.isArray(row) ? null : `${table}:${(row as Row).name ?? (row as Row).title ?? "new"}`;
          return Object.assign(Promise.resolve({ error: null }), { select: () => ({ single: async () => ({ data: { id }, error: null }) }) });
        },
      };
      return q;
    },
  };
  return { db: db as any, writes };
}

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "k");
  vi.stubEnv("ANTHROPIC_API_KEY", "k");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const newSong = { year_written: null, tonality: null, meter: null, vibe: null, first_line: null, hook: null, song_composers: [], song_lyricists: [] };

describe("enrichSong — asking Claude", () => {
  it("asks about every field of a new song in one call, with the fixed rules in a cached system prompt", async () => {
    answers.claudeSchemas = [];
    answers.claudePrompts = [];
    answers.claudeSystems = [];
    answers.gpt = { alternate_titles: hi(["Cups"]) };
    answers.claude = { alternate_titles: hi(["Cups"]) };
    const { db, writes } = fakeDb([], newSong);

    await enrichSong(db, "song-1");

    const i = answers.claudePrompts.findIndex((p) => p.includes("Fill these fields"));
    expect(answers.claudePrompts.filter((p) => p.includes("Fill these fields"))).toHaveLength(1);
    expect(answers.claudeSchemas[i]).toBeUndefined();
    expect(answers.claudeSystems[i][0]).toMatchObject({ cache_control: { type: "ephemeral" } });
    expect(answers.claudeSystems[i][0].text).toContain("- genres: 1 to 3");
    expect(fieldsAsked(answers.claudePrompts)).toEqual(expect.arrayContaining(["genres", "communities", "notes", "alternate_titles"]));
    expect(writes).toContainEqual({ table: "song_alternate_titles", row: [{ song_id: "song-1", title: "Cups" }] });
  });

  it("asks again in parts small enough for Claude's schema when its reply holds no JSON, and uses every part's answers", async () => {
    answers.claudeSchemas = [];
    answers.claudeNoJson = true;
    answers.gpt = { alternate_titles: hi(["Cups"]) };
    answers.claude = { alternate_titles: hi(["Cups"]) };
    const { db, writes } = fakeDb([], newSong);

    await enrichSong(db, "song-1");
    answers.claudeNoJson = false;

    const fieldCalls = answers.claudeSchemas.filter((s) => s?.properties?.fields);
    const asked = fieldCalls.map((s) => s.properties.fields.required as string[]);
    expect(asked.length).toBeGreaterThan(1);
    expect(asked.every((f) => f.length <= 11)).toBe(true);
    expect(asked.flat()).toContain("alternate_titles");
    expect(writes).toContainEqual({ table: "song_alternate_titles", row: [{ song_id: "song-1", title: "Cups" }] });
  });

  it("asks GPT the song's fields without reasoning, and keeps reasoning for the recordings question", async () => {
    answers.gptEfforts = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb();

    await enrichSong(db, "song-1");

    expect(answers.gptEfforts[0]).toBe("none");
    expect(answers.gptEfforts.slice(1)).toEqual(["low"]);
  });

  it("gives GPT a cache key per kind, so fills of one kind share its cached rules", async () => {
    answers.gptCacheKeys = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb([], { ...newSong, add_hints: { known_as: "hymn" } });

    await enrichSong(db, "song-1");

    expect(answers.gptCacheKeys[0]).toBe("singjam-fill-hymn");
  });

  it("never asks GPT for notes, as only one model's notes are used", async () => {
    answers.gptPrompts = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb(allTags, { notes: null });

    await enrichSong(db, "song-1");

    expect(fieldsAsked(answers.gptPrompts)).not.toContain("notes");
    expect(fieldsAsked(answers.claudePrompts.slice(-3))).toContain("notes");
  });
});

describe("enrichSong — by kind", () => {
  it("asks a hymn about no production, and shows it Christian communities only", async () => {
    answers.claudePrompts = [];
    answers.claudeSystems = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb([], { ...newSong, add_hints: { known_as: "hymn" } });

    await enrichSong(db, "song-1");

    const i = answers.claudePrompts.findIndex((p) => p.includes("Fill these fields"));
    expect(fieldsAsked([answers.claudePrompts[i]])).not.toContain("productions");
    const system = answers.claudeSystems[i][0].text as string;
    expect(system).toMatch(/- communities: .*Methodist/);
    expect(system).not.toMatch(/- communities: .*Chabad/);
  });

  it("asks a show tune about no form or community", async () => {
    answers.claudePrompts = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb([], { ...newSong, add_hints: { known_as: "show", show: "Pitch Perfect" } });

    await enrichSong(db, "song-1");

    const asked = fieldsAsked(answers.claudePrompts);
    expect(asked).toContain("productions");
    expect(asked).not.toContain("forms");
    expect(asked).not.toContain("communities");
  });
});

describe("enrichSong — a traditional song's recording", () => {
  it("names the recording artist as one version rather than beside the title", async () => {
    answers.claudePrompts = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb(allTags, { title: "Harbour Carol", song_composers: [{ people: { name: "Traditional" } }], song_lyricists: [] });

    await enrichSong(db, "song-1");

    const fields = answers.claudePrompts.find((p) => p.includes("Fill these fields"))!;
    expect(fields).toContain('Song: "Harbour Carol"\n');
    expect(fields).toContain("Anna Kendrick's recording is one version of it, so describe the song itself.");
  });
});

describe("enrichSong — another tune of a text we hold", () => {
  it("asks nothing about the melody and looks for no other recordings", async () => {
    answers.claudePrompts = [];
    answers.gptEfforts = [];
    answers.gpt = {};
    answers.claude = {};
    const { db } = fakeDb([], {
      title: "Harbour Hymn", year_written: null, tonality: null, meter: null, vibe: null, notes: null,
      song_composers: [], song_lyricists: [], add_hints: { other_tune: true },
    });

    await enrichSong(db, "song-1");

    const asked = fieldsAsked(answers.claudePrompts);
    expect(asked).toContain("genres");
    for (const f of ["composers", "lyricists", "year_written", "tonality", "meter", "vibe", "notes"]) expect(asked).not.toContain(f);
    // Only the song's fields went to GPT: no landmark-recordings question.
    expect(answers.gptEfforts).toEqual(["none"]);
  });
});

describe("enrichSong — other words added on a tune", () => {
  it("asks who wrote the words and saves only them, keeping the tune's composer", async () => {
    answers.claudePrompts = [];
    answers.gpt = { composers: hi(["Traditional"]), lyricists: hi(["Ada Fenn"]) };
    answers.claude = { composers: hi(["Traditional"]), lyricists: hi(["Ada Fenn"]) };
    const { db, writes } = fakeDb([], {
      ...newSong, title: "Evening Lantern", tune_id: "u1",
      song_composers: [{ people: { name: "Josiah Pell" } }], song_lyricists: [], add_hints: { other_words: true, tune: "Fernhollow" },
    });

    await enrichSong(db, "song-1");

    const asked = fieldsAsked(answers.claudePrompts);
    expect(asked).toContain("lyricists");
    for (const f of ["tonality", "meter"]) expect(asked).not.toContain(f);
    expect(answers.claudePrompts.join("\n")).toContain('sung here to the tune "Fernhollow"');
    expect(writes.filter((w) => w.table === "song_composers")).toEqual([]);
    expect(writes).toContainEqual({ table: "song_lyricists", row: [{ song_id: "song-1", person_id: "people:Ada Fenn" }] });
  });
});

describe("enrichSong — productions and alternate titles", () => {
  it("adds what both models name, skipping the song's own title", async () => {
    answers.gpt = { productions: hi(["Pitch Perfect"]), alternate_titles: hi(["Cups"]) };
    answers.claude = { productions: hi(["Pitch Perfect"]), alternate_titles: hi(["Cups", "Cups (When I'm Gone)"]) };
    const { db, writes } = fakeDb();

    await enrichSong(db, "song-1");

    expect(writes).toContainEqual({ table: "productions", row: { name: "Pitch Perfect", year: null } });
    expect(writes).toContainEqual({ table: "song_productions", row: { song_id: "song-1", production_id: "p1" } });
    expect(writes).toContainEqual({ table: "song_alternate_titles", row: [{ song_id: "song-1", title: "Cups" }] });
  });

  it("adds nothing only one source names", async () => {
    answers.gpt = { productions: hi(["Glee"]), alternate_titles: hi(["Cups"]) };
    answers.claude = { productions: hi([]), alternate_titles: hi([]) };
    const { db, writes } = fakeDb();

    await enrichSong(db, "song-1");

    expect(writes.filter((w) => ["productions", "song_productions", "song_alternate_titles"].includes(w.table))).toEqual([]);
  });
});

describe("enrichSong — forms, occasions and communities", () => {
  it("tags what both models name when the song has none of that type yet", async () => {
    answers.gpt = { forms: hi(["Hymn"]), communities: hi(["Christian", "Black Church (US)"]), occasions: hi(["Wedding"]) };
    answers.claude = { forms: hi(["Hymn"]), communities: hi(["Christian"]), occasions: hi(["Funeral and memorial"]) };
    const { db, writes } = fakeDb(allTags.filter((t) => !["form", "community", "occasion"].includes((t.tags as Row).type as string)));

    await enrichSong(db, "song-1");

    const tagged = writes.filter((w) => w.table === "song_tags").flatMap((w) => w.row as Row[]).map((r) => r.tag_id);
    expect(tagged).toEqual(["tag:Hymn", "tag:Christian"]);
  });
});

describe("enrichSong — notes", () => {
  const notesWrite = (writes: { table: string; row: Row | Row[] }[]) =>
    writes.find((w) => w.table === "songs" && "notes" in (w.row as Row))?.row as Row | undefined;

  it("fills empty notes from a model and marks them AI-written", async () => {
    answers.gpt = {};
    answers.claude = { notes: hi("Written for the film.") };
    const { db, writes } = fakeDb();

    await enrichSong(db, "song-1");

    expect(notesWrite(writes)).toMatchObject({ notes: "Written for the film.", notes_source: "ai" });
  });

  it("never replaces notes the song already has", async () => {
    answers.gpt = { notes: hi("Written for the film.") };
    answers.claude = {};
    const { db, writes } = fakeDb(allTags, { notes: "A person wrote this." });

    await enrichSong(db, "song-1");

    expect(notesWrite(writes)).toBeUndefined();
  });
});

describe("enrichSong — a hymn added in lower case", () => {
  const csv = (rows: string) => ({ ok: true, text: async () => rows });
  const hymnary = async (url: string) => {
    const u = new URL(url);
    const q = u.searchParams.get("qu") ?? "";
    if (u.hostname === "hymnary.org" && q.endsWith("in:texts")) return csv(TEXTS);
    if (u.hostname === "hymnary.org" && q.endsWith("in:tunes")) return csv(TUNES);
    throw new Error("offline");
  };
  const TEXTS = `displayTitle,firstLine,textTitle,refrainFirstLine,textAuthNumber,languages,authors,meter,textSources,totalInstances
"Harbour Canticle","Lights along the harbour, shining through the night","Harbour Canticle",,lights_along_the_harbour,English,"Ada Quillfeather",,,12
`;
  const TUNES = `tuneTitle,tuneAuthNumber,composers,tuneKey,incipit,meter,tuneSources,totalInstances
"STAR OF THE QUAY",star_of_the_quay,"Ada Quillfeather","e minor",1,Irregular,"Welsh melody",20
`;

  it("takes the hymnal's title casing, links its text and tune, and gives the tune its origin", async () => {
    vi.stubGlobal("fetch", vi.fn(hymnary));
    answers.gpt = { lyricists: hi(["Ada Quillfeather"]) };
    answers.claude = { lyricists: hi(["Ada Quillfeather"]) };
    const { db, writes } = fakeDb(allTags.filter((t) => (t.tags as Row).type !== "culture"), {
      title: "harbour canticle", display_artist: null, song_recording_artists: [], first_line: null, tonality: null,
      song_composers: [], song_lyricists: [], text_id: null, tune_id: null,
    });

    await enrichSong(db, "song-1");

    const songWrites = writes.filter((w) => w.table === "songs").map((w) => w.row as Row);
    expect(songWrites).toContainEqual(expect.objectContaining({ title: "Harbour Canticle", tonality: "Minor" }));
    expect(writes).toContainEqual({ table: "texts", row: { title: "Harbour Canticle", slug: "x", kind: "hymn", first_line: "Lights along the harbour, shining through the night" } });
    expect(writes).toContainEqual({ table: "tunes", row: { name: "Star of the Quay", slug: "x", meter: "Irregular" } });
    expect(writes).toContainEqual({ table: "tune_credits", row: [
      { tune_id: "tunes:Star of the Quay", person_id: "people:Traditional", role: "composer" },
      { tune_id: "tunes:Star of the Quay", person_id: "people:Ada Quillfeather", role: "arranger" },
    ] });
    expect(writes).toContainEqual({ table: "tune_tags", row: [{ tune_id: "tunes:Star of the Quay", tag_id: "tag:Welsh" }] });
    expect(songWrites).toContainEqual({ text_id: "texts:Harbour Canticle", tune_id: "tunes:Star of the Quay" });
    expect(writes).toContainEqual({ table: "song_tags", row: { song_id: "song-1", tag_id: "tag:Welsh", context: "music" } });
  });

  it("leaves a song that already has a tune as it is", async () => {
    vi.stubGlobal("fetch", vi.fn(hymnary));
    answers.gpt = { lyricists: hi(["Ada Quillfeather"]) };
    answers.claude = { lyricists: hi(["Ada Quillfeather"]) };
    const { db, writes } = fakeDb(allTags, { title: "Harbour Canticle", first_line: null, song_composers: [], song_lyricists: [], text_id: "t1", tune_id: "u1" });

    await enrichSong(db, "song-1");

    expect(writes.filter((w) => ["texts", "tunes", "tune_credits"].includes(w.table))).toEqual([]);
  });
});

describe("enrichSong — a prayer's Hebrew title and place in the siddur", () => {
  const sefaria = async (url: string) => {
    const u = new URL(url);
    if (u.hostname !== "www.sefaria.org") throw new Error("offline");
    if (u.pathname.startsWith("/api/name/"))
      return { ok: true, json: async () => ({ completion_objects: [
        { type: "ref", title: "Olat Reiyah, Yedid Nefesh" },
        { type: "ref", title: "Siddur Ashkenaz, Shabbat, Kabbalat Shabbat, Yedid Nefesh" },
      ] }) };
    const ref = decodeURIComponent(u.pathname.replace("/api/v3/texts/", "")).replace(/_/g, " ");
    return { ok: true, json: async () => ref.startsWith("Siddur")
      ? { ref, heRef: "סידור אשכנז, שבת, קבלת שבת, יְדִיד נֶפֶשׁ", categories: ["Liturgy", "Siddur"] }
      : { ref, heRef: "עולת ראיה, ידיד נפש", categories: ["Jewish Thought", "Modern"] } };
  };
  const prayer = { title: "Yedid Nefesh", display_artist: null, song_recording_artists: [], song_sources: [], add_hints: { known_as: "prayer", community: "Jewish" } };

  it("adds the Hebrew title and the siddur source to a song added as a prayer", async () => {
    vi.stubGlobal("fetch", vi.fn(sefaria));
    answers.gpt = {};
    answers.claude = {};
    const { db, writes } = fakeDb(allTags, prayer);

    await enrichSong(db, "song-1");

    expect(writes).toContainEqual({ table: "song_alternate_titles", row: { song_id: "song-1", title: "ידיד נפש" } });
    expect(writes).toContainEqual({ table: "song_sources", row: [{ song_id: "song-1", corpus: "liturgy", citation: "Shabbat, Kabbalat Shabbat", relation: "quoted" }] });
  });

  it("keeps a Hebrew title and source the song already has", async () => {
    vi.stubGlobal("fetch", vi.fn(sefaria));
    const { db, writes } = fakeDb(allTags, { ...prayer, song_alternate_titles: [{ title: "ידיד נפש" }], song_sources: [{ id: "s1" }] });

    await enrichSong(db, "song-1");

    expect(writes.filter((w) => ["song_alternate_titles", "song_sources"].includes(w.table))).toEqual([]);
    expect((fetch as any).mock.calls.filter(([u]: [string]) => u.includes("sefaria"))).toEqual([]);
  });

  it("never looks up an English song", async () => {
    vi.stubGlobal("fetch", vi.fn(sefaria));
    const { db, writes } = fakeDb(allTags, { ...prayer, add_hints: null });

    await enrichSong(db, "song-1");

    expect(writes.filter((w) => w.table === "song_sources")).toEqual([]);
    expect((fetch as any).mock.calls.filter(([u]: [string]) => u.includes("sefaria"))).toEqual([]);
  });
});

describe("enrichSong — the verse a Hebrew song quotes", () => {
  const PSALM_133_1 = "שִׁ֥יר הַֽמַּעֲל֗וֹת לְדָ֫וִ֥ד הִנֵּ֣ה מַה־טּ֭וֹב וּמַה־נָּעִ֑ים שֶׁ֖בֶת אַחִ֣ים גַּם־יָֽחַד׃";
  const sefaria = async (url: string) => {
    const u = new URL(url);
    if (u.hostname !== "www.sefaria.org") throw new Error("offline");
    if (u.pathname.startsWith("/api/name/")) return { ok: true, json: async () => ({ completion_objects: [] }) };
    const ref = decodeURIComponent(u.pathname.replace("/api/v3/texts/", "")).replace(/_/g, " ");
    return { ok: true, json: async () => ({ ref, heRef: "x", versions: [{ language: "he", text: ref === "Psalms 133:1" ? PSALM_133_1 : "אֶשָּׂ֣א עֵ֭ינַי אֶל־הֶהָרִ֑ים" }] }) };
  };
  const song = {
    title: "Hinei Ma Tov", display_artist: null, song_recording_artists: [], song_sources: [], first_line: "Hinei ma tov uma na'im shevet achim gam yachad",
    add_hints: { known_as: "prayer", community: "Jewish" }, song_alternate_titles: [{ title: "הנה מה טוב" }],
  };
  const sourceWrites = (writes: { table: string; row: Row | Row[] }[]) => writes.filter((w) => w.table === "song_sources").map((w) => w.row);

  it("saves the verse a model names once Sefaria's Hebrew of it holds the song's first line", async () => {
    vi.stubGlobal("fetch", vi.fn(sefaria));
    answers.gpt = { scripture: hi("Psalms 121:1") };
    answers.claude = { scripture: hi("Psalm 133:1") };
    const { db, writes } = fakeDb(allTags, song);

    await enrichSong(db, "song-1");

    expect(sourceWrites(writes)).toEqual([[{
      song_id: "song-1", corpus: "tanakh", book: "Psalms", chapter_start: 133, verse_start: 1, chapter_end: null, verse_end: null, relation: "quoted",
    }]]);
  });

  it("saves both the verse and the siddur place when Sefaria has both", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const u = new URL(url);
      if (u.pathname.startsWith("/api/name/"))
        return { ok: true, json: async () => ({ completion_objects: [{ type: "ref", title: "Siddur Ashkenaz, Shabbat, Zemirot, Hinei Ma Tov" }] }) };
      if (u.pathname.includes("Siddur"))
        return { ok: true, json: async () => ({ ref: "Siddur Ashkenaz, Shabbat, Zemirot, Hinei Ma Tov", heRef: "סידור אשכנז, שבת, זמירות, הנה מה טוב", categories: ["Liturgy", "Siddur"] }) };
      return sefaria(url);
    }));
    answers.gpt = { scripture: hi("Psalms 133:1") };
    answers.claude = { scripture: hi("Psalms 133:1") };
    const { db, writes } = fakeDb(allTags, song);

    await enrichSong(db, "song-1");

    expect((sourceWrites(writes)[0] as Row[]).map((r) => r.corpus)).toEqual(["tanakh", "liturgy"]);
  });

  it("saves no verse the Hebrew doesn't confirm", async () => {
    vi.stubGlobal("fetch", vi.fn(sefaria));
    answers.gpt = { scripture: hi("Psalms 121:1") };
    answers.claude = { scripture: hi("Psalms 121:1") };
    const { db, writes } = fakeDb(allTags, song);

    await enrichSong(db, "song-1");

    expect(sourceWrites(writes)).toEqual([]);
  });
});

describe("enrichSong — the verse an English song's notes name", () => {
  const song = {
    title: "Harbour Visions", display_artist: null, song_recording_artists: [], song_sources: [], first_line: null,
    add_hints: null, song_alternate_titles: [],
  };
  const sefaria = (english: string) => vi.fn(async (url: string) => {
    const u = new URL(url);
    if (u.hostname !== "www.sefaria.org") throw new Error("offline");
    const versions = u.search.includes("english")
      ? [{ language: "en", text: [`<span>${english}</span>`] }]
      : [{ language: "he", text: "וְהָיָה אַחֲרֵי־כֵן" }];
    return { ok: true, json: async () => ({ versions }) };
  });

  it("saves a verse only the notes name once an English translation holds the song's words", async () => {
    vi.stubGlobal("fetch", sefaria("your young men shall see visions by the harbour"));
    answers.gpt = {};
    answers.claude = { notes: hi("The title echoes Joel 3:1 (Joel 2:28 in English Bibles).") };
    const { db, writes } = fakeDb(allTags, song);

    await enrichSong(db, "song-1");

    expect(writes.filter((w) => w.table === "song_sources").map((w) => w.row)).toEqual([[{
      song_id: "song-1", corpus: "tanakh", book: "Joel", chapter_start: 3, verse_start: 1, chapter_end: null, verse_end: null, relation: "quoted",
    }]]);
  });

  it("saves nothing when the translation doesn't hold the words", async () => {
    vi.stubGlobal("fetch", sefaria("I will pour out my spirit on all flesh"));
    answers.gpt = {};
    answers.claude = { notes: hi("The title echoes Joel 3:1.") };
    const { db, writes } = fakeDb(allTags, song);

    await enrichSong(db, "song-1");

    expect(writes.filter((w) => w.table === "song_sources")).toEqual([]);
  });
});

describe("enrichSong — a composer the National Library of Israel credits", () => {
  const nli = async (url: string) => {
    const u = new URL(url);
    if (u.hostname !== "api.nli.org.il") throw new Error("offline");
    const DC = "http://purl.org/dc/elements/1.1/";
    return { ok: true, json: async () => [
      { [`${DC}title`]: [{ "@value": "עושה שלום" }], [`${DC}creator`]: [{ "@value": "הירש, נורית, 1942- מלחין$$Qהירש, נורית, 1942-" }] },
    ] };
  };
  const jewishTags = allTags.map((t) => ((t.tags as Row).type === "community" ? { ...t, tags: { type: "community", name: "Jewish" } } : t));
  const song = { ...newSong, title: "Oseh Shalom", display_artist: null, song_recording_artists: [], song_sources: [{ id: "s1" }] };
  const composerWrites = (writes: { table: string; row: Row | Row[] }[]) => writes.filter((w) => w.table === "song_composers").flatMap((w) => w.row as Row[]);

  it("settles the models' disagreement with the library's credit", async () => {
    vi.stubEnv("NLI_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn(nli));
    answers.gpt = { composers: hi(["Nurit Hirsh"]) };
    answers.claude = { composers: hi(["Debbie Friedman"]) };
    const { db, writes } = fakeDb(jewishTags, song);

    await enrichSong(db, "song-1");

    expect(composerWrites(writes)).toEqual([{ song_id: "song-1", person_id: "people:Nurit Hirsh" }]);
  });

  it("asks the library nothing without a key", async () => {
    vi.stubGlobal("fetch", vi.fn(nli));
    answers.gpt = { composers: hi(["Nurit Hirsh"]) };
    answers.claude = { composers: hi(["Debbie Friedman"]) };
    const { db, writes } = fakeDb(jewishTags, song);

    await enrichSong(db, "song-1");

    expect(composerWrites(writes)).toEqual([]);
    expect((fetch as any).mock.calls.filter(([u]: [string]) => u.includes("nli.org.il"))).toEqual([]);
  });
});
