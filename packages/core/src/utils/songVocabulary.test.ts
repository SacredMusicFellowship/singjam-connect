import { describe, expect, it } from "vitest";
import { findTagByName, SONG_TAG_VOCABULARY, specificTags, TAG_HEADINGS, TAG_PARENTS, usesTuneNames } from "./songVocabulary";

describe("specificTags", () => {
  it("drops a parent when its child is chosen", () => {
    expect(specificTags("genre", ["Motown", "Soul", "R&B"])).toEqual(["Motown", "Soul"]);
    expect(specificTags("community", ["Christian", "Pentecostal/Charismatic"])).toEqual(["Pentecostal/Charismatic"]);
    expect(specificTags("form", ["Shanty", "Sea song", "Work song"])).toEqual(["Shanty"]);
    expect(specificTags("culture", ["Irish", "Celtic"])).toEqual(["Irish"]);
  });

  it("drops every ancestor, not only the direct parent", () => {
    expect(specificTags("community", ["Chabad", "Hasidic", "Jewish"])).toEqual(["Chabad"]);
    expect(specificTags("community", ["Jewish", "Rising Song (Hadar)"])).toEqual(["Rising Song (Hadar)"]);
  });

  it("keeps a parent chosen on its own, and tags that aren't related", () => {
    expect(specificTags("genre", ["R&B"])).toEqual(["R&B"]);
    expect(specificTags("genre", ["Folk", "Spiritual"])).toEqual(["Folk", "Spiritual"]);
  });

  it("drops names that aren't in the vocabulary, headings among them, and repeats", () => {
    expect(specificTags("genre", ["Film", "Israeli Folk", "Gospel", "Stage & Screen", "Folk", "Folk"])).toEqual(["Folk"]);
  });
});

describe("the vocabulary", () => {
  it("never offers a heading", () => {
    for (const [type, headings] of Object.entries(TAG_HEADINGS))
      for (const heading of headings) expect(SONG_TAG_VOCABULARY[type as keyof typeof TAG_HEADINGS]).not.toContain(heading);
  });

  it("names only tags it holds, or headings, as parents", () => {
    for (const [type, parents] of Object.entries(TAG_PARENTS)) {
      const known = [...SONG_TAG_VOCABULARY[type as keyof typeof TAG_PARENTS], ...TAG_HEADINGS[type as keyof typeof TAG_PARENTS]];
      for (const [child, ps] of Object.entries(parents)) {
        expect(known).toContain(child);
        for (const p of ps) expect(known).toContain(p);
      }
    }
  });
});

describe("findTagByName", () => {
  const tags = [
    { id: "1", name: "Filipino", aliases: ["Tagalog"] },
    { id: "2", name: "Nordic", aliases: ["Scandinavian"] },
    { id: "3", name: "Tagalog Folk", aliases: null },
  ];

  it("finds a tag by its name, ignoring case and spaces", () => {
    expect(findTagByName(tags, " filipino ")?.id).toBe("1");
  });

  it("finds a tag by an alias", () => {
    expect(findTagByName(tags, "Tagalog")?.id).toBe("1");
    expect(findTagByName(tags, "scandinavian")?.id).toBe("2");
  });

  it("prefers a tag's own name over another tag's alias", () => {
    expect(findTagByName([{ name: "Tagalog", aliases: [] }, ...tags], "Tagalog")?.name).toBe("Tagalog");
  });

  it("finds nothing for an unknown name", () => {
    expect(findTagByName(tags, "Tagalo")).toBeUndefined();
  });
});

describe("usesTuneNames", () => {
  it("is false only for a song of Jewish communities alone", () => {
    expect(usesTuneNames(["Jewish"])).toBe(false);
    expect(usesTuneNames(["Moroccan"])).toBe(false);
    expect(usesTuneNames(["Chabad", "Renewal"])).toBe(false);
    expect(usesTuneNames(["Christian"])).toBe(true);
    expect(usesTuneNames(["Christian", "Jewish"])).toBe(true);
    expect(usesTuneNames([])).toBe(true);
  });
});
