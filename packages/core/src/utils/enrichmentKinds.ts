import { SONG_TAG_VOCABULARY, TAG_PARENTS, type VocabularyTagType } from "./songVocabulary";
import type { ModelAnswer } from "./songEnrichmentRules";
import { hintKinds, type SongAddHints } from "./songAddHints";

// What enrichment asks the models depends on what kind of song it is, from
// the add form's ticks ("prayer" is a faith community's song): a show tune is never asked about
// communities, a hymn is shown Christian communities only. A recording, or no
// answer, gets every field and every word list.

export type EnrichmentKind = "general" | "show" | "hymn" | "traditional" | "prayer";
export type EnrichmentField = Exclude<keyof ModelAnswer, "tune">;

// With several ticks, the narrowest kind wins: a show, then a hymn, then a
// faith community's song, then a traditional one.
export function enrichmentKind(hints: SongAddHints | null | undefined): EnrichmentKind {
  const kinds = hintKinds(hints);
  if (kinds.includes("show")) return "show";
  if (kinds.includes("hymn")) return "hymn";
  if (kinds.includes("community")) return "prayer";
  return kinds.includes("traditional") ? "traditional" : "general";
}

// Fields a kind never has: none of the songs added as hymns, traditional songs
// or prayers was written for a production, and no show tune in the catalogue
// carries a form or a faith community.
const NOT_ASKED: Record<EnrichmentKind, readonly EnrichmentField[]> = {
  general: [],
  show: ["forms", "communities", "scripture"],
  hymn: ["productions"],
  traditional: ["productions"],
  prayer: ["productions"],
};

export function kindFields<F extends EnrichmentField>(kind: EnrichmentKind, wanted: readonly F[]): F[] {
  return wanted.filter((f) => !NOT_ASKED[kind].includes(f));
}

// A tag is under `root` when `root` is one of its ancestors (or it is root).
function under(type: VocabularyTagType, name: string, root: string): boolean {
  if (name === root) return true;
  return (TAG_PARENTS[type][name] ?? []).some((p) => under(type, p, root));
}

const SACRED_FORMS = ["Anthem", "Call and response", "Carol", "Chant", "Hymn", "Ilahi", "Lament", "Lined hymn", "Liturgical setting", "Mantra",
  "Nigun", "Piyyut", "Psalm setting", "Round / Canon", "Worship song", "Zemer", "Zikr"];
const HYMN_FORMS = ["Action song", "Anthem", "Call and response", "Carol", "Chant", "Freedom song", "Hymn", "Lined hymn", "Liturgical setting",
  "Lullaby", "Psalm setting", "Round / Canon", "Worship song"];
const HYMN_GENRES = ["Americana", "Bluegrass", "Children's Music", "Folk"];
const JEWISH_OCCASIONS = ["Bar/Bat Mitzvah", "Baby naming", "Kumzitz", "Tisch"];

// Forms enrichment never picks: "Ballad" also means a slow love song, so it
// says too little to fill on its own (Ben, 2026-12-02). Editors can still tag it.
export const UNSUGGESTED_FORMS = ["Ballad"];

const keep = (type: VocabularyTagType, test: (name: string) => boolean) =>
  SONG_TAG_VOCABULARY[type].filter((n) => test(n) && !(type === "form" && UNSUGGESTED_FORMS.includes(n)));

// The word list a kind's prompt shows for one tag type.
export function kindVocabulary(kind: EnrichmentKind, type: VocabularyTagType): readonly string[] {
  const all = SONG_TAG_VOCABULARY[type];
  if (kind === "hymn") {
    if (type === "genre") return keep(type, (n) => (under(type, n, "Sacred") && !["Cantorial", "Contemporary Jewish", "Kirtan", "Qawwali"].includes(n)) || HYMN_GENRES.includes(n));
    if (type === "community") return keep(type, (n) => under(type, n, "Christian"));
    if (type === "form") return keep(type, (n) => HYMN_FORMS.includes(n));
    if (type === "occasion") return keep(type, (n) => !under(type, n, "Jewish holidays") && !under(type, n, "Shabbat") && !JEWISH_OCCASIONS.includes(n));
  }
  if (kind === "prayer") {
    if (type === "genre") return keep(type, (n) => under(type, n, "Sacred") || under(type, n, "Folk"));
    if (type === "form") return keep(type, (n) => SACRED_FORMS.includes(n));
  }
  return type === "form" ? keep(type, () => true) : all;
}

// A model's answer given as plain JSON text: the object itself, or wrapped in
// a code fence or a sentence. Null when there's no JSON object in it.
export function parseModelJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const json = JSON.parse(text.slice(start, end + 1));
    return json && typeof json === "object" && !Array.isArray(json) ? json : null;
  } catch {
    return null;
  }
}

const NUMBER_FIELDS: readonly string[] = ["year_written", "recording_year"];
const LIST_FIELDS: readonly string[] = ["composers", "lyricists", "genres", "themes", "languages", "cultures", "forms", "occasions", "communities",
  "productions", "alternate_titles"];
const CONFIDENCE = ["high", "medium", "low"];

// The fields of an answer given without a schema, in the shapes the rules
// expect: years as numbers, lists as lists of names, blanks as null. A field
// with no recognisable confidence is dropped rather than trusted.
export function coerceModelAnswer(raw: unknown): ModelAnswer | null {
  if (!raw || typeof raw !== "object") return null;
  const out: Record<string, unknown> = {};
  for (const [field, a] of Object.entries(raw as Record<string, any>)) {
    if (!a || typeof a !== "object" || !CONFIDENCE.includes(a.c)) continue;
    let v: unknown = a.v;
    if (NUMBER_FIELDS.includes(field)) v = typeof v === "string" && /^\d{3,4}$/.test(v.trim()) ? Number(v) : typeof v === "number" && v > 0 ? v : null;
    else if (LIST_FIELDS.includes(field)) {
      const list = (Array.isArray(v) ? v : typeof v === "string" ? [v] : []).filter((x): x is string => typeof x === "string" && !!x.trim());
      v = list.length ? list : null;
    } else v = typeof v === "string" && v.trim() ? v : typeof v === "number" ? String(v) : null;
    out[field] = { v, c: a.c };
  }
  return out as ModelAnswer;
}
