import { describe, expect, it } from "vitest";
import { stanzasOf, stanzasShown, wordsTabs, type TextVersion } from "./textVersions";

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

