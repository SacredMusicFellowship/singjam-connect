import { describe, expect, it } from "vitest";
import { settingTitle, stanzasOf, stanzasShown, wordsTabs, type TextVersion } from "./textVersions";

const v = (o: Partial<TextVersion>): TextVersion => ({ kind: "original", language: "en", body: "a", license: "public_domain", source: null, source_url: null, ...o });

describe("wordsTabs", () => {
  it("puts the transliteration first and marks right-to-left scripts", () => {
    const tabs = wordsTabs([
      v({ kind: "translation", language: "en", license: "cc_by", source: "The Blue Book" }),
      v({ language: "he" }),
      v({ kind: "transliteration", language: "he", license: "singjam" }),
    ]);
    expect(tabs.map((t) => [t.label, t.rtl, t.lang])).toEqual([["Transliteration", false, "he-Latn"], ["Hebrew", true, "he"], ["English", false, "en"]]);
    expect(tabs.map((t) => t.credit)).toEqual(["Transliterated by SingJam", "Public domain", "The Blue Book · CC BY"]);
  });
  it("is empty for a text with no words saved", () => {
    expect(wordsTabs(null)).toEqual([]);
  });
});

describe("stanzas", () => {
  it("splits on blank lines", () => {
    expect(stanzasOf("a\nb\r\n\r\nc\n \n\nd")).toEqual([["a", "b"], ["c"], ["d"]]);
  });
  it("shows whole stanzas, and everything when little would be hidden", () => {
    const four = ["1", "2", "3", "4"];
    expect(stanzasShown([four, four, four])).toBe(2);
    expect(stanzasShown([[...four, ...four, "9"], four])).toBe(1);
    expect(stanzasShown([four, four, ["1", "2"]])).toBe(3);
    expect(stanzasShown([])).toBe(0);
  });
});

describe("settingTitle", () => {
  const recordings = [{ name: "Harbour Choir", year: 1999 }];
  it("leads with the tune, then who wrote it", () => {
    expect(settingTitle({ card_identity: { tune: "Saltmarsh", music: ["Ada Fenn"] }, display_artist: null, recording_artists: recordings })).toEqual({
      heading: "Saltmarsh",
      by: [{ text: "Ada Fenn", link: { kind: "person", key: "Ada Fenn" } }],
      line: [{ text: "Harbour Choir", suffix: " (1999)", link: { kind: "artist", key: "Harbour Choir" } }],
    });
  });
  it("leads with the composer when the melody has no name, without repeating them as the artist", () => {
    const s = settingTitle({ card_identity: { music: ["Ada Fenn"] }, display_artist: "Ada Fenn", recording_artists: [{ name: "Ada Fenn", year: null }] });
    expect(s).toEqual({ heading: "Ada Fenn", by: [], line: [] });
  });
  it("names a traditional melody's tradition", () => {
    expect(settingTitle({ card_identity: { music: ["Traditional"], origin: "Jewish (Moroccan)" }, display_artist: null, recording_artists: null })?.heading).toBe("Traditional Jewish (Moroccan)");
  });
  it("falls back to the recording, and to nothing", () => {
    expect(settingTitle({ display_artist: null, recording_artists: recordings })?.heading).toBe("Harbour Choir");
    expect(settingTitle({ display_artist: null, recording_artists: [{ name: "Unknown recording artist", year: null }] })).toBeNull();
  });
});

describe("settingTitle with the tune's own credits", () => {
  it("credits an arranger as the tune's page does", () => {
    const row = { display_artist: null, recording_artists: [], card_identity: { tune: "Kingsfold", tune_slug: "kingsfold", music: ["Ralph Vaughan Williams", "Traditional"], origin: "English" } };
    const tuneWriters = { kingsfold: [
      { text: "Traditional", link: { kind: "person" as const, key: "traditional" } },
      { lead: "arr. ", text: "Ralph Vaughan Williams", link: { kind: "person" as const, key: "ralph-vaughan-williams" } },
    ] };
    expect(settingTitle(row, tuneWriters)?.by.map((c) => `${c.lead ?? ""}${c.text}`)).toEqual(["Traditional English", "arr. Ralph Vaughan Williams"]);
    expect(settingTitle(row)?.by.map((c) => c.text)).toEqual(["Ralph Vaughan Williams", "Traditional English"]);
  });
});
