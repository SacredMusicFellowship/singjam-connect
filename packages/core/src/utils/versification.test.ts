import { describe, expect, it } from "vitest";
import { TANAKH_BOOKS, formatSourceRef } from "./scripture";
import { chapterCount, englishEquivalent, englishToHebrew, hasEnglishNumbering, hebrewFromEnglish, hebrewToEnglish, verseCount } from "./versification";

const ref = (book: string, chapter_start: number, verse_start: number | null = null, verse_end: number | null = null, chapter_end: number | null = null) =>
  ({ book, chapter_start, verse_start, verse_end, chapter_end });

describe("Hebrew and English numbering", () => {
  it("matches well-known differences", () => {
    expect(englishToHebrew("Malachi", 4, 5)).toEqual({ chapter: 3, verse: 23 });
    expect(englishToHebrew("Joel", 2, 28)).toEqual({ chapter: 3, verse: 1 });
    expect(englishToHebrew("Psalms", 51, 1)).toEqual({ chapter: 51, verse: 3 });
    expect(englishToHebrew("Psalms", 3, 1)).toEqual({ chapter: 3, verse: 2 });
    expect(englishToHebrew("Genesis", 31, 55)).toEqual({ chapter: 32, verse: 1 });
    expect(englishToHebrew("Genesis", 32, 1)).toEqual({ chapter: 32, verse: 2 });
    expect(englishToHebrew("Isaiah", 9, 1)).toEqual({ chapter: 8, verse: 23 });
    expect(englishToHebrew("Isaiah", 9, 2)).toEqual({ chapter: 9, verse: 1 });
  });

  it("leaves the same numbers alone", () => {
    expect(englishToHebrew("Psalms", 23, 1)).toEqual({ chapter: 23, verse: 1 });
    expect(englishToHebrew("Psalms", 133, 1)).toEqual({ chapter: 133, verse: 1 });
    expect(englishToHebrew("Luke", 1, 46)).toEqual({ chapter: 1, verse: 46 });
    expect(hasEnglishNumbering("Luke")).toBe(false);
  });

  it("counts chapters and verses in each numbering", () => {
    expect(chapterCount("Malachi", "hebrew")).toBe(3);
    expect(chapterCount("Malachi", "english")).toBe(4);
    expect(verseCount("Psalms", 51, "hebrew")).toBe(21);
    expect(verseCount("Psalms", 51, "english")).toBe(19);
    expect(verseCount("Psalms", 119, "english")).toBe(176);
    expect(chapterCount("Baruch")).toBe(6);
  });

  it("says a psalm's title verse has no English number", () => {
    expect(hebrewToEnglish("Psalms", 51, 1)).toBeNull();
    expect(hebrewToEnglish("Psalms", 51, 2)).toBeNull();
    expect(hebrewToEnglish("Psalms", 3, 1)).toBeNull();
    expect(hebrewToEnglish("Psalms", 51, 3)).toEqual({ chapter: 51, verse: 1 });
  });

  it("round-trips every verse of the Hebrew Bible", () => {
    let titles = 0, englishOnly = 0;
    for (const book of TANAKH_BOOKS) {
      for (let c = 1; c <= chapterCount(book, "english"); c++) {
        for (let v = 1; v <= verseCount(book, c, "english")!; v++) {
          const h = englishToHebrew(book, c, v);
          if (!h) { englishOnly++; continue; }
          expect(h.verse).toBeLessThanOrEqual(verseCount(book, h.chapter, "hebrew")!);
          expect(hebrewToEnglish(book, h.chapter, h.verse)).toEqual({ chapter: c, verse: v });
        }
      }
      for (let c = 1; c <= chapterCount(book, "hebrew"); c++) {
        for (let v = 1; v <= verseCount(book, c, "hebrew")!; v++) {
          const e = hebrewToEnglish(book, c, v);
          if (!e) { titles++; continue; }
          expect(englishToHebrew(book, e.chapter, e.verse)).toEqual({ chapter: c, verse: v });
        }
      }
    }
    // Hebrew counts psalm titles as verses; English doesn't.
    expect(titles).toBeGreaterThan(60);
    // English numbers three verses Hebrew doesn't; each takes the Hebrew verse before it.
    expect(englishOnly).toBe(3);
    expect(englishToHebrew("Nehemiah", 7, 68)).toBeNull();
    expect(hebrewFromEnglish(ref("Nehemiah", 7, 68))).toMatchObject({ chapter_start: 7, verse_start: 67 });
    expect(hebrewFromEnglish(ref("Isaiah", 64, 1))).toMatchObject({ chapter_start: 63, verse_start: 19 });
    expect(hebrewFromEnglish(ref("Psalms", 13, 6))).toMatchObject({ chapter_start: 13, verse_start: 6 });
  });
});

describe("englishEquivalent", () => {
  it("gives the English numbers only where they differ", () => {
    expect(englishEquivalent(ref("Malachi", 3, 23))).toBe("4:5");
    expect(englishEquivalent(ref("Malachi", 3, 19, 24))).toBe("4:1–6");
    expect(englishEquivalent(ref("Psalms", 51, 3, 4))).toBe("51:1–2");
    expect(englishEquivalent(ref("Psalms", 51, 1))).toBe("title");
    expect(englishEquivalent(ref("Psalms", 133, 1))).toBeNull();
    expect(englishEquivalent(ref("Luke", 1, 46))).toBeNull();
  });
  it("handles whole chapters", () => {
    expect(englishEquivalent(ref("Psalms", 51))).toBeNull();
    expect(englishEquivalent(ref("Malachi", 3))).toBe("3–4");
    expect(englishEquivalent(ref("Joel", 3))).toBe("2:28–32");
    expect(englishEquivalent(ref("Joel", 4))).toBe("3");
    expect(englishEquivalent(ref("Psalms", 90))).toBeNull();
  });
  it("is shown wherever a source is", () => {
    expect(formatSourceRef({ ...ref("Malachi", 3, 23), relation: "quoted" })).toBe("Malachi 3:23 (English 4:5)");
    expect(formatSourceRef({ ...ref("Psalms", 51, 3, 4), relation: "paraphrase" })).toBe("after Psalm 51:3–4 (English 51:1–2)");
    expect(formatSourceRef({ ...ref("Psalms", 133, 1), relation: "quoted" })).toBe("Psalm 133:1");
  });
});

describe("hebrewFromEnglish", () => {
  it("stores a passage picked in English numbering in Hebrew numbering", () => {
    expect(hebrewFromEnglish(ref("Malachi", 4, 5))).toMatchObject({ chapter_start: 3, verse_start: 23, chapter_end: null, verse_end: null });
    expect(hebrewFromEnglish(ref("Psalms", 51, 1, 2))).toMatchObject({ chapter_start: 51, verse_start: 3, verse_end: 4 });
    expect(hebrewFromEnglish(ref("Genesis", 31, 55, 2, 32))).toMatchObject({ chapter_start: 32, verse_start: 1, chapter_end: null, verse_end: 3 });
  });
  it("keeps whole chapters whole where they are in Hebrew", () => {
    expect(hebrewFromEnglish(ref("Psalms", 51))).toMatchObject({ chapter_start: 51, verse_start: null });
    expect(hebrewFromEnglish(ref("Joel", 3))).toMatchObject({ chapter_start: 4, verse_start: null });
    expect(hebrewFromEnglish(ref("Malachi", 4))).toMatchObject({ chapter_start: 3, verse_start: 19, verse_end: 24 });
    expect(hebrewFromEnglish(ref("Luke", 1, 46, 55))).toEqual(ref("Luke", 1, 46, 55));
  });
});
