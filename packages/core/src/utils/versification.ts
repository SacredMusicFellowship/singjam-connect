import { ENGLISH_TO_HEBREW, VERSE_COUNTS } from "./versification.data";

// References are stored in Hebrew (Masoretic) numbering for the Hebrew Bible and
// English numbering elsewhere (the New Testament and Apocrypha number the same
// in both). English Bibles differ from the Hebrew mainly in psalm titles (Hebrew
// counts a title as verse 1) and in a few chapter breaks (Malachi 4 is Hebrew
// 3:19–24, Joel 2:28–32 is Hebrew 3).
export type Numbering = "hebrew" | "english";
type Verse = { chapter: number; verse: number };
type Ref = { book: string | null; chapter_start: number | null; verse_start: number | null; chapter_end?: number | null; verse_end?: number | null };

export function hasEnglishNumbering(book: string): boolean {
  return !!VERSE_COUNTS[book]?.hebrew;
}

function counts(book: string, numbering: Numbering): number[] {
  const c = VERSE_COUNTS[book];
  if (!c) return [];
  return numbering === "hebrew" ? c.hebrew ?? c.english : c.english;
}

export function chapterCount(book: string, numbering: Numbering = "hebrew"): number {
  return counts(book, numbering).length;
}

export function verseCount(book: string, chapter: number, numbering: Numbering = "hebrew"): number | null {
  return counts(book, numbering)[chapter - 1] ?? null;
}

const runs = (book: string) => ENGLISH_TO_HEBREW[book] ?? [];

// null when Hebrew doesn't number the English verse (see toHebrew).
export function englishToHebrew(book: string, chapter: number, verse: number): Verse | null {
  for (const [ec, from, to, hc, hv] of runs(book)) {
    if (ec === chapter && verse >= from && verse <= to) return { chapter: hc, verse: hv + verse - from };
  }
  // The same numbers, unless Hebrew uses that number for a different verse.
  for (const [, from, to, hc, hv] of runs(book)) {
    if (hc === chapter && verse >= hv && verse <= hv + to - from) return null;
  }
  return { chapter, verse };
}

// null when the Hebrew verse has no English number: it's part of a psalm's title.
export function hebrewToEnglish(book: string, chapter: number, verse: number): Verse | null {
  for (const [ec, from, to, hc, hv] of runs(book)) {
    if (hc === chapter && verse >= hv && verse <= hv + to - from) return { chapter: ec, verse: from + verse - hv };
  }
  // The same numbers, unless English uses that number for a different verse.
  const same = englishToHebrew(book, chapter, verse);
  return same && same.chapter === chapter && same.verse === verse ? { chapter, verse } : null;
}

// The first English-numbered verse at or after a Hebrew one (skipping a title).
function firstEnglish(book: string, chapter: number, verse: number): Verse | null {
  const max = verseCount(book, chapter, "hebrew") ?? verse;
  for (let v = verse; v <= max; v++) {
    const e = hebrewToEnglish(book, chapter, v);
    if (e) return e;
  }
  return null;
}

function span(a: Verse, b: Verse): string {
  if (a.chapter === b.chapter) return a.verse === b.verse ? `${a.chapter}:${a.verse}` : `${a.chapter}:${a.verse}–${b.verse}`;
  return `${a.chapter}:${a.verse}–${b.chapter}:${b.verse}`;
}

// How an English Bible numbers a stored (Hebrew-numbered) passage: "4:1–6" for
// Malachi 3:19–24, "3" for Joel 4, "title" for a psalm's title verse; null when
// the numbers are the same.
export function englishEquivalent(ref: Ref): string | null {
  const { book } = ref;
  if (!book || !hasEnglishNumbering(book) || !ref.chapter_start) return null;
  const startCh = ref.chapter_start;
  const endCh = ref.chapter_end ?? startCh;
  if (!ref.verse_start) {
    const a = firstEnglish(book, startCh, 1);
    const b = hebrewToEnglish(book, endCh, verseCount(book, endCh, "hebrew") ?? 1);
    if (!a || !b) return null;
    const whole = a.verse === 1 && b.verse === verseCount(book, b.chapter, "english");
    if (whole && a.chapter === startCh && b.chapter === endCh) return null;
    if (whole) return a.chapter === b.chapter ? `${a.chapter}` : `${a.chapter}–${b.chapter}`;
    return span(a, b);
  }
  const a = hebrewToEnglish(book, startCh, ref.verse_start);
  const b = hebrewToEnglish(book, endCh, ref.verse_end ?? ref.verse_start);
  if (!a && !b) return "title";
  if (!a) return `title–${b!.chapter}:${b!.verse}`;
  const end = b ?? a;
  const same = a.chapter === startCh && a.verse === ref.verse_start && end.chapter === endCh && end.verse === (ref.verse_end ?? ref.verse_start);
  return same ? null : span(a, end);
}

// The Hebrew of an English verse. The three English verses Hebrew doesn't number
// are part of the Hebrew verse before them (Psalm 13:6, Isaiah 64:1 is Hebrew
// 63:19) or missing from it (Nehemiah 7:68), so they take that verse's number.
function toHebrew(book: string, chapter: number, verse: number): Verse {
  for (let v = verse; v >= 1; v--) {
    const h = englishToHebrew(book, chapter, v);
    if (h) return h;
  }
  const previous = chapter > 1 ? verseCount(book, chapter - 1, "english") : null;
  return previous ? toHebrew(book, chapter - 1, previous) : { chapter, verse };
}

// A passage picked in English numbering, as it's stored (Hebrew numbering for the
// Hebrew Bible). A whole English chapter stays a whole chapter when it is one in Hebrew too.
export function hebrewFromEnglish<T extends Ref>(ref: T): T {
  const { book } = ref;
  if (!book || !hasEnglishNumbering(book) || !ref.chapter_start) return ref;
  const startCh = ref.chapter_start;
  const endCh = ref.chapter_end ?? startCh;
  if (!ref.verse_start) {
    const a = toHebrew(book, startCh, 1);
    const b = toHebrew(book, endCh, verseCount(book, endCh, "english") ?? 1);
    const wholeHebrew = b.verse === verseCount(book, b.chapter, "hebrew") && (a.verse === 1 || a.chapter === startCh);
    if (wholeHebrew) return { ...ref, chapter_start: a.chapter, chapter_end: b.chapter === a.chapter ? null : b.chapter, verse_start: null, verse_end: null };
    return { ...ref, chapter_start: a.chapter, verse_start: a.verse, chapter_end: b.chapter === a.chapter ? null : b.chapter, verse_end: b.verse };
  }
  const a = toHebrew(book, startCh, ref.verse_start);
  const b = ref.verse_end || ref.chapter_end ? toHebrew(book, endCh, ref.verse_end ?? ref.verse_start) : null;
  return {
    ...ref,
    chapter_start: a.chapter, verse_start: a.verse,
    chapter_end: b && b.chapter !== a.chapter ? b.chapter : null,
    verse_end: b ? b.verse : null,
  };
}
