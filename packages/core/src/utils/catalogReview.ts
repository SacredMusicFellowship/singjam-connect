import { samePerson, trimTrailing } from "./hymnary";
import { normalizeSearch } from "./normalizeSearch";
import type { Confidence, ModelField } from "./songEnrichmentRules";

// "Suggest improvements" for a text, tune or prayer in the song editor's
// catalogue pages. As for songs, a value two sources agree on is offered
// pre-ticked; one source's value is still offered, unticked, naming the source
// (or "unconfirmed" when it's one model's answer) for a person to judge.

export type CatalogKind = "text" | "tune" | "prayer";

export const CATALOG_FIELDS = {
  text: ["original_title", "first_line", "year", "kind", "authors", "notes"],
  tune: ["meter", "year", "composers", "published_in", "notes"],
  prayer: ["aliases", "notes"],
} as const satisfies Record<CatalogKind, readonly string[]>;

export type CatalogField = (typeof CATALOG_FIELDS)[CatalogKind][number];
export type CatalogValue = string | number | string[];
export type CatalogAnswer = Partial<Record<CatalogField, ModelField<CatalogValue>>>;

export const TEXT_KINDS = ["hymn", "scripture", "liturgy", "poem", "lyric"] as const;

export type CatalogSources = {
  gpt: CatalogAnswer | null;
  claude: CatalogAnswer | null;
  // Hymnary's text with this title, or its tune with this name.
  hymnaryText?: { firstLine: string; authors: string[]; url: string } | null;
  hymnaryTune?: { composers: string[]; meter?: string; published_in?: string; year?: number; url: string } | null;
  sefaria?: { hebrewTitle: string | null; url: string } | null;
  wikipedia?: { notes: string | null; alternate_titles: string[]; title: string; url: string } | null;
};

export type SuggestionSource = { name: string; url: string } | "unconfirmed" | null;
export type CatalogSuggestion = { field: CatalogField; value: CatalogValue; agreed: boolean; source: SuggestionSource };

const HIGH: Confidence[] = ["high"];
const SURE: Confidence[] = ["high", "medium"];

const value = <T>(f: ModelField<T> | undefined, levels: Confidence[]): T | null =>
  f && f.v !== null && f.v !== undefined && (!Array.isArray(f.v) || f.v.length) && levels.includes(f.c) ? f.v : null;

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const names = (v: unknown) => (Array.isArray(v) ? v.filter((n): n is string => typeof n === "string" && !!n.trim()).map((n) => n.trim()) : null);
const year = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 && v <= new Date().getFullYear() ? v : null);
// Letters and digits in any script, without accents or vowel points: "שָׁלוֹם" is "שלום".
const key = (s: string) => normalizeSearch(trimTrailing(s, ",;:.")).replace(/\s+/g, " ").trim();
const meterKey = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]+/g, "");
const samePeople = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.some((y) => samePerson(x, y)));

type Vote<T> = { value: T; source: SuggestionSource };

// The first value two votes share, else the first vote (the free sources are
// listed first, so a named source beats an unconfirmed model).
function decide<T extends CatalogValue>(field: CatalogField, votes: (Vote<T> | null)[], same: (a: T, b: T) => boolean): CatalogSuggestion | null {
  const cast = votes.filter((v): v is Vote<T> => !!v);
  for (const v of cast) {
    if (cast.some((w) => w !== v && same(v.value, w.value))) return { field, value: v.value, agreed: true, source: null };
  }
  return cast[0] ? { field, value: cast[0].value, agreed: false, source: cast[0].source } : null;
}

// Items at least two lists name, else the first non-empty list.
function decideList(field: CatalogField, lists: Vote<string[]>[]): CatalogSuggestion | null {
  const all = lists.flatMap((l) => l.value).filter((x, i, arr) => arr.findIndex((y) => key(y) === key(x)) === i);
  const shared = all.filter((x) => lists.filter((l) => l.value.some((y) => key(y) === key(x))).length >= 2);
  if (shared.length) return { field, value: shared, agreed: true, source: null };
  const first = lists.find((l) => l.value.length);
  return first ? { field, value: first.value, agreed: false, source: first.source } : null;
}

export function reviewCatalog(kind: CatalogKind, src: CatalogSources): CatalogSuggestion[] {
  const g = src.gpt ?? {}, c = src.claude ?? {};
  const model = <T>(f: CatalogField, levels: Confidence[], as: (v: unknown) => T | null): Vote<T>[] =>
    [g, c].map((a) => as(value(a[f], levels))).filter((v): v is T => v !== null).map((v) => ({ value: v, source: "unconfirmed" as const }));
  const named = <T>(v: T | null | undefined, name: string, url: string | undefined): Vote<T> | null =>
    v !== null && v !== undefined && url ? { value: v, source: { name, url } } : null;
  const sameText = (a: string, b: string) => key(a) === key(b);
  const { hymnaryText: ht, hymnaryTune: hu, sefaria, wikipedia: wiki } = src;

  const out: (CatalogSuggestion | null)[] = [];
  for (const field of CATALOG_FIELDS[kind] as readonly CatalogField[]) {
    switch (field) {
      case "original_title":
        out.push(decide(field, [named(sefaria?.hebrewTitle, "Sefaria", sefaria?.url), ...model(field, SURE, text)], sameText));
        break;
      case "first_line":
        out.push(decide(field, [named(ht?.firstLine ? trimTrailing(ht.firstLine) : null, "Hymnary", ht?.url), ...model(field, SURE, text)], sameText));
        break;
      case "year":
        out.push(decide(field, [named(kind === "tune" ? hu?.year : null, "Hymnary", hu?.url), ...model(field, HIGH, year)], (a, b) => a === b));
        break;
      case "kind":
        out.push(decide(field, model(field, SURE, (v) => (TEXT_KINDS as readonly unknown[]).includes(v) ? (v as string) : null), (a, b) => a === b));
        break;
      case "authors":
        out.push(decide(field, [named(ht?.authors.length ? ht.authors : null, "Hymnary", ht?.url), ...model(field, HIGH, names)], samePeople));
        break;
      case "composers":
        out.push(decide(field, [named(hu?.composers.length ? hu.composers : null, "Hymnary", hu?.url), ...model(field, HIGH, names)], samePeople));
        break;
      case "meter":
        out.push(decide(field, [named(hu?.meter, "Hymnary", hu?.url), ...model(field, SURE, text)], (a, b) => meterKey(a) === meterKey(b)));
        break;
      case "published_in":
        out.push(decide(field, [named(hu?.published_in, "Hymnary", hu?.url), ...model(field, SURE, text)], (a, b) => key(a).includes(key(b)) || key(b).includes(key(a))));
        break;
      case "aliases": {
        const lists: Vote<string[]>[] = [
          ...(wiki ? [{ value: wiki.alternate_titles, source: { name: "Wikipedia", url: wiki.url } }] : []),
          ...(sefaria?.hebrewTitle ? [{ value: [sefaria.hebrewTitle], source: { name: "Sefaria", url: sefaria.url } }] : []),
          ...model(field, SURE, names),
        ];
        out.push(decideList(field, lists));
        break;
      }
      case "notes":
        // Prose never agrees word for word: the article's own notes, else one model's.
        out.push(decide(field, [named(wiki?.notes, "Wikipedia", wiki?.url), ...model(field, SURE, text)], () => false));
        break;
    }
  }
  return out.filter((s): s is CatalogSuggestion => !!s);
}

// Hymnary's note on where a tune first appeared ("Wyeth's <i>Repository of
// Sacred Music, Part Second, </i>1813"): the collection and its year. A folk
// melody's note ("Irish melody") names no collection.
export function hymnaryTunePublication(sources: string | undefined): { published_in?: string; year?: number } {
  // Tags dropped by keeping only what follows each "<" up to its ">", and any
  // stray bracket with them, so no markup can survive.
  const plain = (sources ?? "").split("<").map((part, i) => (i === 0 ? part : part.slice(part.indexOf(">") + 1))).join("").replace(/>/g, "").replace(/\s+/g, " ").trim();
  if (!plain || /\b(melody|traditional|trad\.|folk|carol|air)\b/i.test(plain)) return {};
  // A year ending the note, not the end of a longer number.
  const m = /(1[4-9]\d\d|20\d\d)\)?\.?$/.exec(plain);
  const year = m && !/\d/.test(plain.charAt(m.index - 1)) ? m : null;
  const published = trimTrailing((year ? plain.slice(0, year.index) : plain).trim(), " ,;:.(").trim();
  return { ...(published ? { published_in: published } : {}), ...(year ? { year: Number(year[1]) } : {}) };
}

// Only suggestions that would change something: a list keeps the items not
// already there; a value equal to the current one is dropped.
export function catalogChanges(suggestions: CatalogSuggestion[], current: Partial<Record<CatalogField, CatalogValue | null>>): CatalogSuggestion[] {
  return suggestions.flatMap((s) => {
    const now = current[s.field];
    if (s.field === "aliases" && Array.isArray(s.value)) {
      const have = Array.isArray(now) ? now.map(key) : [];
      const fresh = s.value.filter((v) => !have.includes(key(v)));
      return fresh.length ? [{ ...s, value: fresh }] : [];
    }
    if (Array.isArray(s.value)) return Array.isArray(now) && samePeople(s.value, now) ? [] : [s];
    if (s.field === "meter" && typeof now === "string" && meterKey(now) === meterKey(String(s.value))) return [];
    if (typeof s.value === "string" && typeof now === "string" && key(now) === key(s.value)) return [];
    return now === s.value ? [] : [s];
  });
}

// The fields a model is asked, with what each should hold.
export const CATALOG_FIELD_RULES: Record<CatalogField, string> = {
  original_title: "original_title (string): the title in the script and language the words were first written in (Hebrew in Hebrew letters, Arabic in Arabic, Greek in Greek), without vowel points or diacritics. Null when it was first written in English or another Latin-script language.",
  first_line: "first_line (string): the first line of the words as usually printed, in the language of the title.",
  year: "year (number): the year the words were written or first published. Only when you know it; high confidence only for a documented year.",
  kind: `kind (one of ${TEXT_KINDS.join(", ")}): scripture for words taken from a scriptural book, liturgy for a fixed prayer of a service, hymn for a congregational hymn text, poem for a poem later set to music, lyric for words written as a song.`,
  authors: "authors (array of names): who wrote the words, full names as usually credited. [\"Traditional\"] when no author is known; leave out translators.",
  composers: "composers (array of names): who composed the tune, full names as usually credited. [\"Traditional\"] for a folk or traditional melody.",
  meter: "meter (string): the hymn meter as hymnals print it (\"8.7.8.7 D\", \"L.M.\", \"C.M.\"). Only for a hymn tune.",
  published_in: "published_in (string): the collection or hymnal the tune was first published in.",
  notes: "notes (string): two or three plain sentences on what it is, where it comes from and how it is used. Facts only, no praise.",
  aliases: "aliases (array of strings): other names it is commonly known by, including its name in its own language and script.",
};
