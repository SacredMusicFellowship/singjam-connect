import { APOCRYPHA_BOOKS, NEW_TESTAMENT_BOOKS, TANAKH_BOOKS } from "./scripture";
import { chapterCount, verseCount, type Numbering } from "./versification";

const BOOKS = [...TANAKH_BOOKS, ...NEW_TESTAMENT_BOOKS, ...APOCRYPHA_BOOKS];

// Other names and abbreviations people type, including Hebrew book names.
const ALIASES: Record<string, string[]> = {
  Genesis: ["gen", "gn", "bereshit", "bereishit"], Exodus: ["ex", "exod", "shemot"], Leviticus: ["lev", "lv", "vayikra"],
  Numbers: ["num", "nm", "bamidbar"], Deuteronomy: ["deut", "dt", "devarim"], Joshua: ["josh", "jos", "yehoshua"],
  Judges: ["judg", "jdg", "shoftim"], "1 Samuel": ["1 sam", "1 sm", "i samuel", "1 shmuel"], "2 Samuel": ["2 sam", "2 sm", "ii samuel", "2 shmuel"],
  "1 Kings": ["1 kgs", "1 ki", "i kings", "1 melachim"], "2 Kings": ["2 kgs", "2 ki", "ii kings", "2 melachim"],
  "1 Chronicles": ["1 chr", "1 chron", "i chronicles"], "2 Chronicles": ["2 chr", "2 chron", "ii chronicles"],
  Ezra: ["ezr"], Nehemiah: ["neh"], Esther: ["esth", "est"], Psalms: ["psalm", "ps", "psa", "pss", "tehillim"],
  Proverbs: ["prov", "prv", "mishlei"], Ecclesiastes: ["eccl", "eccles", "qoh", "qoheleth", "kohelet"],
  "Song of Songs": ["song of solomon", "song", "sos", "canticles", "shir hashirim"], Isaiah: ["isa", "is", "yeshayahu"],
  Jeremiah: ["jer", "yirmiyahu"], Lamentations: ["lam", "eicha", "eichah"], Ezekiel: ["ezek", "ezk", "yechezkel"],
  Daniel: ["dan", "dn"], Hosea: ["hos"], Joel: ["jl"], Amos: ["am"], Obadiah: ["obad", "ob"], Jonah: ["jon", "jnh"],
  Micah: ["mic"], Nahum: ["nah"], Habakkuk: ["hab"], Zephaniah: ["zeph", "zep"], Haggai: ["hag"], Zechariah: ["zech", "zec"],
  Malachi: ["mal"], Matthew: ["matt", "mt"], Mark: ["mk", "mrk"], Luke: ["lk", "luk"], John: ["jn", "jhn"],
  Acts: ["act"], Romans: ["rom"], "1 Corinthians": ["1 cor", "i corinthians"], "2 Corinthians": ["2 cor", "ii corinthians"],
  Galatians: ["gal"], Ephesians: ["eph"], Philippians: ["phil", "php"], Colossians: ["col"],
  "1 Thessalonians": ["1 thess", "1 thes", "i thessalonians"], "2 Thessalonians": ["2 thess", "2 thes", "ii thessalonians"],
  "1 Timothy": ["1 tim", "i timothy"], "2 Timothy": ["2 tim", "ii timothy"], Titus: ["tit"], Philemon: ["phlm", "phm"],
  Hebrews: ["heb"], James: ["jas", "jms"], "1 Peter": ["1 pet", "1 pt", "i peter"], "2 Peter": ["2 pet", "2 pt", "ii peter"],
  "1 John": ["1 jn", "i john"], "2 John": ["2 jn", "ii john"], "3 John": ["3 jn", "iii john"], Jude: ["jud"],
  Revelation: ["rev", "apocalypse", "revelations"], Tobit: ["tob", "tb"], Judith: ["jdt"], "Wisdom of Solomon": ["wisdom", "wis"],
  Sirach: ["sir", "ecclesiasticus", "ben sira"], Baruch: ["bar"], "1 Maccabees": ["1 macc", "i maccabees"], "2 Maccabees": ["2 macc", "ii maccabees"],
};

const squash = (s: string) => s.toLowerCase().replace(/[.\s]+/g, "");
const NAMES: [string, string][] = BOOKS.flatMap((b) => [[squash(b), b], ...(ALIASES[b] ?? []).map((a): [string, string] => [squash(a), b])]);

// The books a typed name could be: an exact name or abbreviation, else every
// book whose name or abbreviation starts with it, in canonical order.
export function matchScriptureBooks(typed: string): string[] {
  const t = squash(typed);
  if (!t) return [];
  const exact = NAMES.find(([n]) => n === t);
  if (exact) return [exact[1]];
  return BOOKS.filter((b) => NAMES.some(([n, book]) => book === b && n.startsWith(t)));
}

// Longer than any real reference; keeps every check on the input cheap.
const MAX_INPUT = 80;

export type ParsedPassage = {
  book: string; chapter_start: number | null; verse_start: number | null; chapter_end: number | null; verse_end: number | null;
};
export type ScriptureParse =
  | { kind: "empty" }
  | { kind: "books"; books: string[] }
  | { kind: "error"; message: string; books: string[] }
  | { kind: "passage"; passage: ParsedPassage };

// "Psalm 51:1-2", "ps 51", "1 cor 13:4–7", "Psalms 113-118", "Jude 3", in the
// given numbering. Book alone lists the books it could be; a passage is checked
// against the book's chapter and verse counts.
export function parseScriptureRef(input: string, numbering: Numbering = "hebrew"): ScriptureParse {
  let text = input.slice(0, MAX_INPUT).trim().replace(/[–—]/g, "-");
  // A trailing ":" or "-" is a reference still being typed.
  while (text && /[\s:.-]/.test(text[text.length - 1])) text = text.slice(0, -1);
  if (!text) return { kind: "empty" };
  // The book is everything before the first digit that follows a letter: "1 cor 13:4" → "1 cor".
  const letter = text.search(/[a-z]/i);
  const digit = letter < 0 ? -1 : text.slice(letter).search(/\d/);
  const bookPart = digit < 0 ? text : text.slice(0, letter + digit);
  const numbers = digit < 0 ? "" : text.slice(letter + digit).replace(/\s+/g, "");
  const books = matchScriptureBooks(bookPart);
  if (books.length === 0) return { kind: "error", message: `No book of the Bible matches “${text}”.`, books: [] };
  if (!numbers) return books.length === 1 ? { kind: "passage", passage: { book: books[0], chapter_start: null, verse_start: null, chapter_end: null, verse_end: null } } : { kind: "books", books };
  if (books.length > 1) return { kind: "error", message: `Which book? ${books.join(" · ")}`, books };
  const m = /^(\d+)(?:[:.](\d+))?(?:-(\d+)(?:[:.](\d+))?)?$/.exec(numbers);
  if (!m) return { kind: "error", message: `Couldn’t read “${numbers}” as a chapter and verse — try one like 51:1–2.`, books };

  const book = books[0];
  const chapters = chapterCount(book, numbering);
  let [c1, v1, n2, v2] = [Number(m[1]), m[2] ? Number(m[2]) : null, m[3] ? Number(m[3]) : null, m[4] ? Number(m[4]) : null];
  // A one-chapter book's numbers are verses: "Jude 3", "Obadiah 1-4".
  if (chapters === 1 && v1 == null) [c1, v1, n2, v2] = [1, c1, n2, null];
  // "51:1-2" ends at a verse of the same chapter; "113-118" and "51:1-52:3" end at a chapter.
  let c2: number | null = null;
  if (n2 != null) {
    if (v1 != null && v2 == null) v2 = n2;
    else c2 = n2;
  }
  const fail = (message: string): ScriptureParse => ({ kind: "error", message, books });
  const label = book === "Psalms" ? "Psalm" : book;
  if (c1 < 1 || c1 > chapters) return fail(`${book} has ${chapters} chapter${chapters === 1 ? "" : "s"}${numbering === "english" ? " in English Bibles" : ""}.`);
  if (c2 != null && (c2 < c1 || c2 > chapters)) return fail(`${book} has ${chapters} chapters; the range has to end after chapter ${c1}.`);
  const checkVerse = (c: number, v: number | null) => {
    const max = verseCount(book, c, numbering) ?? 0;
    return v == null || (v >= 1 && v <= max) ? null : `${label} ${c} has ${max} verses${numbering === "english" ? " in English Bibles" : ""}.`;
  };
  const bad = checkVerse(c1, v1) ?? checkVerse(c2 ?? c1, v2);
  if (bad) return fail(bad);
  if (c2 == null && v1 != null && v2 != null && v2 < v1) return fail("The range has to end after it starts.");
  return {
    kind: "passage",
    passage: { book, chapter_start: c1, verse_start: v1, chapter_end: c2 != null && c2 !== c1 ? c2 : null, verse_end: v2 },
  };
}
