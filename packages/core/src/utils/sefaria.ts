// Sefaria (sefaria.org, free, no key) holds the siddur and the piyutim: what a
// prayer is called in Hebrew and where in the service it is said. Melodies are
// not in it, so it never says who wrote a tune.

// One of Sefaria's places a text is found, as its texts API reads it.
export type SefariaText = { ref: string; heRef: string; categories: string[] };

export type SefariaFacts = {
  url: string;
  hebrewTitle: string | null;
  // Where in the service the text is said ("Shabbat, Kabbalat Shabbat"), saved as a liturgy source.
  citation: string | null;
};

const SIDDURS = ["Siddur Ashkenaz", "Siddur Sefard", "Siddur Edot HaMizrach"];

// Transliterations spell one Hebrew word many ways (Lecha/Lekha, Aleichem/Alechem,
// Ma'oz/Maoz), so titles are compared by their consonants.
export function transliterationKey(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z ]/g, "").replace(/kh/g, "ch").replace(/tz/g, "ts")
    .replace(/(.)\1+/g, "$1").replace(/[aeiouy ]/g, "");
}

const lastPart = (ref: string) => ref.split(",").pop()!.trim();

export const hasHebrewScript = (s: string) => /[א-ת]/.test(s);

// Sefaria's refs named like the song, most useful first: a standard siddur's
// place for it, then the text standing alone, then any other book printing it.
export function sefariaCandidates(titles: string[], refs: string[]): string[] {
  const keys = titles.map(transliterationKey).filter((k) => k.length >= 3);
  const named = refs.filter((r, i) => refs.indexOf(r) === i && keys.includes(transliterationKey(lastPart(r))));
  const rank = (r: string) => {
    const siddur = SIDDURS.findIndex((s) => r.startsWith(`${s},`));
    return siddur >= 0 ? siddur : r.includes(",") ? SIDDURS.length + 1 : SIDDURS.length;
  };
  return named.sort((a, b) => rank(a) - rank(b));
}

// Only the prayer book and the piyutim; a commentary quoting a prayer is not it.
export const isLiturgy = (t: SefariaText) => t.categories[0] === "Liturgy" && ["Siddur", "Piyutim"].includes(t.categories[1]);

// The Hebrew title (vowel points dropped, as titles are typed) and, from a
// siddur, where in the service the text is said, without the siddur's name.
export function sefariaFacts(texts: SefariaText[]): SefariaFacts | null {
  const found = texts.filter(isLiturgy);
  if (!found.length) return null;
  const he = lastPart(found[0].heRef).replace(/[֑-ׇ]/g, "").trim();
  const siddur = found.find((t) => SIDDURS.some((s) => t.ref.startsWith(`${s},`)));
  return {
    url: `https://www.sefaria.org/${encodeURIComponent(found[0].ref.replace(/ /g, "_"))}`,
    hebrewTitle: hasHebrewScript(he) ? he : null,
    citation: siddur ? siddur.ref.split(",").slice(1, -1).map((p) => p.trim()).join(", ") || null : null,
  };
}

// ---- A quoted verse, confirmed by its Hebrew ----

// Letters as sounds, so a transliteration and the Hebrew can be compared:
// vowels, silent letters and vav/yod (vowels as often as consonants) drop out,
// and letters that sound alike share one class (bet and vav as "v", kaf and chet as "ch").
const HEBREW_SOUND: Record<string, string> = {
  ב: "B", ג: "G", ד: "D", ז: "Z", ח: "K", ט: "T", כ: "K", ך: "K", ל: "L", מ: "M", ם: "M", נ: "N", ן: "N",
  ס: "S", פ: "P", ף: "P", צ: "C", ץ: "C", ק: "K", ר: "R", ש: "S", ת: "T",
};
const LATIN_SOUND: [RegExp, string][] = [
  [/sch/g, "S"], [/sh/g, "S"], [/[ck]h/g, "K"], [/t[sz]/g, "C"], [/ph/g, "P"], [/th/g, "T"],
  [/[bvw]/g, "B"], [/g/g, "G"], [/d/g, "D"], [/z/g, "Z"], [/[kqc]/g, "K"], [/t/g, "T"], [/l/g, "L"],
  [/m/g, "M"], [/n/g, "N"], [/s/g, "S"], [/[pf]/g, "P"], [/r/g, "R"],
];
// The divine name (written YHWH or Adonai) is read aloud as a substitute, so it
// is left out of both.
const DIVINE_NAME = /\b(hashem|adonai|adonay|adonoy|adoshem)\b/g;

function collapse(s: string) {
  return s.replace(/(.)\1+/g, "$1");
}

export function hebrewSounds(hebrew: string): string {
  const letters = hebrew.replace(/<[^<>]*>|\u05BE/g, " ").replace(/[^א-ת\s]/g, "").replace(/יהוה|(^|\s)אדני(?=\s|$)/g, " ");
  return collapse([...letters].map((c) => HEBREW_SOUND[c] ?? "").join(""));
}

export function transliterationSounds(latin: string): string {
  let s = latin.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(DIVINE_NAME, "").replace(/[^a-z]/g, "");
  for (const [from, to] of LATIN_SOUND) s = s.replace(from, to);
  return collapse(s.replace(/[a-z]/g, ""));
}

// Edits needed to turn `needle` into some stretch of `hay`.
function distanceWithin(needle: string, hay: string): number {
  let prev = new Array(hay.length + 1).fill(0);
  for (let i = 1; i <= needle.length; i++) {
    const row = [i];
    for (let j = 1; j <= hay.length; j++)
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (needle[i - 1] === hay[j - 1] ? 0 : 1));
    prev = row;
  }
  return Math.min(...prev);
}

// Whether the verse's Hebrew holds the words a song is sung with (its first
// line, else its title), allowing for how loosely Hebrew is transliterated.
export function verseHoldsWords(verseHebrew: string, words: string[]): boolean {
  const verse = hebrewSounds(verseHebrew);
  return words.some((w) => {
    const sung = transliterationSounds(w);
    return sung.length >= 5 && distanceWithin(sung, verse) <= Math.floor(sung.length / 5);
  });
}

// Sefaria's name for a passage: "Psalms 133:1", "I Samuel 2:1–2".
export function sefariaPassageRef(p: { book: string; chapter_start: number | null; verse_start: number | null; verse_end?: number | null }): string {
  const book = p.book.replace(/^1 /, "I ").replace(/^2 /, "II ");
  const verses = p.verse_start ? `:${p.verse_start}${p.verse_end && p.verse_end !== p.verse_start ? `-${p.verse_end}` : ""}` : "";
  return `${book} ${p.chapter_start}${verses}`;
}
