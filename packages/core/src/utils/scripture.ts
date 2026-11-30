// Scripture references on texts and songs (text_sources, migration 208;
// song_sources, migration 260) are stored in
// Hebrew (Masoretic) numbering. Greek/Latin numbering — the Septuagint and the
// Vulgate, still used in Orthodox and some Catholic books — numbers most psalms
// one lower: Hebrew 9–10 are one psalm (9), 114–115 are one (113), 116 and 147
// are each split in two.

export type ScriptureRef = {
  book: string | null;
  chapter_start: number | null;
  verse_start: number | null;
  chapter_end?: number | null;
  verse_end?: number | null;
  citation?: string | null;
};

// "Psalms 133:1", "1 Chronicles 17:16–17", "Psalms 23", or the citation for a
// non-scripture source ("Masnavi I.1").
export function formatScriptureRef(r: ScriptureRef): string {
  if (!r.book) return r.citation ?? "";
  const book = r.book === "Psalms" && r.chapter_start && !r.chapter_end ? "Psalm" : r.book;
  if (!r.chapter_start) return book;
  let out = `${book} ${r.chapter_start}`;
  if (r.verse_start) out += `:${r.verse_start}`;
  if (r.chapter_end && r.chapter_end !== r.chapter_start) out += `–${r.chapter_end}${r.verse_end ? `:${r.verse_end}` : ""}`;
  else if (r.verse_end && r.verse_end !== r.verse_start) out += `–${r.verse_end}`;
  return out;
}

// A Hebrew-numbered psalm in Greek/Latin numbering.
export function psalmToGreekNumbering(hebrew: number): number {
  if (hebrew <= 8 || hebrew >= 148) return hebrew;
  if (hebrew <= 10) return 9;
  if (hebrew <= 113) return hebrew - 1;
  if (hebrew <= 115) return 113;
  if (hebrew === 116) return 114; // 116:1–9 is Greek 114, 116:10–19 is 115
  if (hebrew <= 146) return hebrew - 1;
  return 146; // 147:1–11 is Greek 146, 147:12–20 is 147
}

// Book names for the scripture picker (English names, Hebrew Bible then New Testament).
export const TANAKH_BOOKS = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
  "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
  "Ecclesiastes", "Song of Songs", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
  "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
];
export const NEW_TESTAMENT_BOOKS = [
  "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians",
  "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon",
  "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation",
];

export const APOCRYPHA_BOOKS = ["Tobit", "Judith", "Wisdom of Solomon", "Sirach", "Baruch", "1 Maccabees", "2 Maccabees"];

// Chapters in each book, in the numbering references are stored in: Hebrew for
// the Hebrew Bible (Joel has 4, Malachi 3; English Bibles have 3 and 4).
// Baruch counts the Letter of Jeremiah as its chapter 6.
export const BOOK_CHAPTERS: Record<string, number> = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34, Joshua: 24, Judges: 21, Ruth: 4,
  "1 Samuel": 31, "2 Samuel": 24, "1 Kings": 22, "2 Kings": 25, "1 Chronicles": 29, "2 Chronicles": 36,
  Ezra: 10, Nehemiah: 13, Esther: 10, Job: 42, Psalms: 150, Proverbs: 31, Ecclesiastes: 12, "Song of Songs": 8,
  Isaiah: 66, Jeremiah: 52, Lamentations: 5, Ezekiel: 48, Daniel: 12, Hosea: 14, Joel: 4, Amos: 9, Obadiah: 1,
  Jonah: 4, Micah: 7, Nahum: 3, Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 3,
  Matthew: 28, Mark: 16, Luke: 24, John: 21, Acts: 28, Romans: 16, "1 Corinthians": 16, "2 Corinthians": 13,
  Galatians: 6, Ephesians: 6, Philippians: 4, Colossians: 4, "1 Thessalonians": 5, "2 Thessalonians": 3,
  "1 Timothy": 6, "2 Timothy": 4, Titus: 3, Philemon: 1, Hebrews: 13, James: 5, "1 Peter": 5, "2 Peter": 3,
  "1 John": 5, "2 John": 1, "3 John": 1, Jude: 1, Revelation: 22,
  Tobit: 14, Judith: 16, "Wisdom of Solomon": 19, Sirach: 51, Baruch: 6, "1 Maccabees": 16, "2 Maccabees": 15,
};

// Which part of the Bible a book is in, as text_sources.corpus stores it.
export function scriptureCorpus(book: string): "tanakh" | "new_testament" | "apocrypha" | null {
  if (TANAKH_BOOKS.includes(book)) return "tanakh";
  if (NEW_TESTAMENT_BOOKS.includes(book)) return "new_testament";
  if (APOCRYPHA_BOOKS.includes(book)) return "apocrypha";
  return null;
}

// A text's source as stored (text_sources): where the words come from and how
// they use it. `corpus` is null for sources entered before it was read.
export type SourceRef = ScriptureRef & { corpus?: string | null; relation?: string | null };

const BOOKS = [...TANAKH_BOOKS, ...NEW_TESTAMENT_BOOKS, ...APOCRYPHA_BOOKS];
const RELATION_ORDER = ["quoted", "metrical", "paraphrase", "inspired"];

// A song's scripture: its own references and those of the words it sets
// (song_sources and text_sources, migration 260), in the order views list them;
// on a tie the song's own comes first.
export function songSourceRefs<A extends SourceRef, B extends SourceRef>(own: A[] | null | undefined, fromText: B[] | null | undefined): (A | B)[] {
  const rank = (r: SourceRef) => RELATION_ORDER.indexOf(r.relation ?? "quoted");
  return [...sortSources<A | B>(own ?? []), ...sortSources<A | B>(fromText ?? [])].sort((a, b) => rank(a) - rank(b));
}

// The words a reference can be searched by: "Psalms 90", "Psalm 90", "Psalm 90:1".
export function scriptureSearchText(refs: SourceRef[]): string {
  return refs.flatMap((r) => [formatScriptureRef(r), r.book ?? "", r.book && r.chapter_start ? `${r.book} ${r.chapter_start}` : ""]).filter(Boolean).join(" ");
}
export const scriptureBookSlug = (book: string) => book.toLowerCase().replace(/\s+/g, "-");
export function scriptureBookFromSlug(slug: string): string | null {
  return BOOKS.find((b) => scriptureBookSlug(b) === slug.toLowerCase()) ?? null;
}

// Every view says how the words use their source: quoted words show the
// passage ("Psalm 133:1"), a paraphrase or metrical version is "after" it
// ("after Psalm 90"), and inspiration is only "inspired by" (never shown as the
// source on a song or card).
export function formatSourceRef(r: SourceRef): string {
  const ref = formatScriptureRef(r);
  if (!ref || !r.book) return ref;
  if (r.relation === "paraphrase" || r.relation === "metrical") return `after ${ref}`;
  if (r.relation === "inspired") return `inspired by ${ref}`;
  return ref;
}

export const capitalizeFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// The browse key of a passage's page: "psalms/90", or the book ("psalms").
export function scriptureKey(r: { book: string | null; chapter_start?: number | null }): string | null {
  if (!r.book || !scriptureBookFromSlug(scriptureBookSlug(r.book))) return null;
  return r.chapter_start ? `${scriptureBookSlug(r.book)}/${r.chapter_start}` : scriptureBookSlug(r.book);
}

// Where to read a passage: Sefaria for the Hebrew Bible (Hebrew and English),
// Bible Gateway (NRSVue, which includes the Apocrypha) for the rest.
export function scriptureReadUrl(r: SourceRef): { href: string; site: string } | null {
  if (!r.book) return null;
  const hebrew = r.corpus ? r.corpus === "tanakh" : TANAKH_BOOKS.includes(r.book);
  const ch = r.chapter_start;
  if (hebrew) {
    let ref = r.book.replace(/\s+/g, "_");
    if (ch) {
      ref += `.${ch}`;
      if (r.verse_start) ref += `.${r.verse_start}`;
      if (r.chapter_end && r.chapter_end !== ch) ref += `-${r.chapter_end}${r.verse_end ? `.${r.verse_end}` : ""}`;
      else if (r.verse_end && r.verse_end !== r.verse_start) ref += `-${r.verse_end}`;
    }
    return { href: `https://www.sefaria.org/${encodeURI(ref)}?lang=bi`, site: "Sefaria" };
  }
  if (r.corpus && !["new_testament", "apocrypha"].includes(r.corpus)) return null;
  const search = formatScriptureRef({ ...r, book: r.book }).replace(/^Psalm /, "Psalms ").replace(/–/g, "-");
  return { href: `https://www.biblegateway.com/passage/?search=${encodeURIComponent(search)}&version=NRSVUE`, site: "Bible Gateway" };
}

// A text's sources in the order every view lists them: quoted, then metrical and
// paraphrase, then inspiration; scripture in canonical order, then citations.
export function sortSources<T extends SourceRef>(refs: T[]): T[] {
  const rank = (r: SourceRef) => RELATION_ORDER.indexOf(r.relation ?? "quoted");
  const book = (r: SourceRef) => (r.book && BOOKS.includes(r.book) ? BOOKS.indexOf(r.book) : BOOKS.length);
  return [...refs].sort((a, b) =>
    rank(a) - rank(b) || book(a) - book(b) || (a.chapter_start ?? 0) - (b.chapter_start ?? 0) || (a.verse_start ?? 0) - (b.verse_start ?? 0)
    || (a.citation ?? "").localeCompare(b.citation ?? ""));
}
