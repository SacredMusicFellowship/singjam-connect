import { describe, expect, it } from "vitest";
import { coerceModelAnswer, enrichmentKind, kindFields, kindVocabulary, parseModelJson } from "./enrichmentKinds";
import { SONG_TAG_VOCABULARY } from "./songVocabulary";

describe("enrichmentKind", () => {
  it("follows the add form's ticks, the narrowest first, and treats no tick as general", () => {
    expect(enrichmentKind({ kinds: ["hymn"] })).toBe("hymn");
    expect(enrichmentKind({ kinds: ["community"], community: "Sufi" })).toBe("prayer");
    expect(enrichmentKind({ kinds: ["traditional", "community"] })).toBe("prayer");
    expect(enrichmentKind({ kinds: ["community", "show"] })).toBe("show");
    expect(enrichmentKind({ kinds: [] })).toBe("general");
    expect(enrichmentKind(null)).toBe("general");
  });
  it("reads a song saved before ticks", () => {
    expect(enrichmentKind({ known_as: "prayer" })).toBe("prayer");
    expect(enrichmentKind({ known_as: "recording" })).toBe("general");
  });
});

describe("kindFields", () => {
  const all = ["genres", "forms", "communities", "productions", "notes"] as const;
  it("leaves out the fields a kind never has", () => {
    expect(kindFields("show", all)).toEqual(["genres", "productions", "notes"]);
    expect(kindFields("hymn", all)).toEqual(["genres", "forms", "communities", "notes"]);
    expect(kindFields("general", all)).toEqual([...all]);
  });
});

describe("kindVocabulary", () => {
  it("shows a hymn Christian communities only", () => {
    const c = kindVocabulary("hymn", "community");
    expect(c).toContain("Methodist");
    expect(c).toContain("Black Church (US)");
    expect(c).not.toContain("Chabad");
    expect(c).not.toContain("Sufi");
  });
  it("shows a hymn sacred and folk genres, not Jewish or pop ones", () => {
    const g = kindVocabulary("hymn", "genre");
    expect(g).toEqual(expect.arrayContaining(["Sacred", "Traditional Gospel", "Spiritual", "Contemporary Christian", "Folk"]));
    expect(g).not.toContain("Pop");
    expect(g).not.toContain("Cantorial");
  });
  it("leaves the Jewish holidays out of a hymn's occasions", () => {
    const o = kindVocabulary("hymn", "occasion");
    expect(o).toContain("Christmas");
    expect(o).not.toContain("Hanukkah");
    expect(o).not.toContain("Shabbat table (zemirot)");
  });
  it("shows a prayer sacred and folk genres and devotional forms, with every community", () => {
    expect(kindVocabulary("prayer", "genre")).toEqual(expect.arrayContaining(["Sacred", "Cantorial", "Klezmer", "Folk"]));
    expect(kindVocabulary("prayer", "genre")).not.toContain("Rock");
    expect(kindVocabulary("prayer", "form")).toEqual(expect.arrayContaining(["Nigun", "Ilahi", "Zikr"]));
    expect(kindVocabulary("prayer", "community")).toEqual(SONG_TAG_VOCABULARY.community);
  });
  it("gives a general song every list, less the forms enrichment never picks", () => {
    for (const type of ["genre", "community", "occasion"] as const) expect(kindVocabulary("general", type)).toEqual(SONG_TAG_VOCABULARY[type]);
    expect(kindVocabulary("general", "form")).toEqual(SONG_TAG_VOCABULARY.form.filter((f) => f !== "Ballad"));
    for (const kind of ["general", "show", "hymn", "traditional", "prayer"] as const) expect(kindVocabulary(kind, "form")).not.toContain("Ballad");
  });
  it("only ever offers names the vocabulary holds", () => {
    for (const kind of ["show", "hymn", "traditional", "prayer"] as const)
      for (const type of ["genre", "community", "form", "occasion"] as const)
        expect(kindVocabulary(kind, type).every((n) => SONG_TAG_VOCABULARY[type].includes(n))).toBe(true);
  });
});

describe("parseModelJson", () => {
  it("reads a bare object, one in a code fence, or one after a sentence", () => {
    expect(parseModelJson('{"fields":{}}')).toEqual({ fields: {} });
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseModelJson('Here you go: {"a":1}')).toEqual({ a: 1 });
  });
  it("is null without a JSON object", () => {
    expect(parseModelJson("I don't know this song.")).toBeNull();
    expect(parseModelJson('{"a":')).toBeNull();
    expect(parseModelJson("[1,2]")).toBeNull();
  });
});

describe("coerceModelAnswer", () => {
  it("turns years into numbers, single names into lists and blanks into null", () => {
    expect(coerceModelAnswer({
      year_written: { v: "1971", c: "high" },
      composers: { v: "Dolly Parton", c: "high" },
      genres: { v: [], c: "low" },
      meter: { v: 4, c: "medium" },
      hook: { v: "", c: "low" },
    })).toEqual({
      year_written: { v: 1971, c: "high" },
      composers: { v: ["Dolly Parton"], c: "high" },
      genres: { v: null, c: "low" },
      meter: { v: "4", c: "medium" },
      hook: { v: null, c: "low" },
    });
  });
  it("drops a field with no confidence, and a year that isn't one", () => {
    expect(coerceModelAnswer({ tonality: { v: "Major" }, year_written: { v: "around 1900", c: "low" } })).toEqual({ year_written: { v: null, c: "low" } });
  });
});
