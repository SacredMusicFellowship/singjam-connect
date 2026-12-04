import { hasHebrewScript, hebrewSounds, transliterationKey, transliterationSounds } from "./sefaria";
import { samePerson } from "./hymnary";
import type { ModelAnswer } from "./songEnrichmentRules";
import { SONG_TAG_VOCABULARY, TAG_PARENTS } from "./songVocabulary";

// The National Library of Israel's catalogue (its Open Library search API)
// holds song sheets, scores and recordings of Jewish and Israeli music, with
// who composed each. It confirms a composer a model names; it never names one.

// One catalogue record: its title and its creator and contributor entries as
// the API gives them ("הירש, נורית, 1942- מלחין$$Qהירש, נורית, 1942-").
export type NliRecord = { title: string; people: string[] };

const COMPOSER_ROLE = /\bcomposer\b|מלחין/;

// A credited composer's name, given name first: "Nurit Hirsh" or "נורית הירש".
export function nliComposer(entry: string): string | null {
  const [shown, heading] = entry.split("$$Q");
  if (!heading || !COMPOSER_ROLE.test(shown)) return null;
  const [surname, given] = heading.split(",").map((p) => p.trim());
  return given && !/^\d/.test(given) ? `${given} ${surname}` : surname || null;
}

// The titles a record goes by: "Eight candles for Chanukah = Ocho kandelikas :
// for solo voice … / by Flory Jagoda" is both titles, without subtitle or credit.
function recordTitles(title: string): string[] {
  return title.split(" / ")[0].replace(/\.?\[[^[\]]*\]\.?/g, "").split(" = ")
    .map((t) => withoutTrailingDots(t.split(" : ")[0]).trim()).filter(Boolean);
}

function withoutTrailingDots(s: string): string {
  let end = s.length;
  while (end && (s[end - 1] === "." || s[end - 1] === " ")) end--;
  return s.slice(0, end);
}

function sameTitle(recordTitle: string, song: string): boolean {
  if (hasHebrewScript(recordTitle)) {
    const sounds = hebrewSounds(recordTitle);
    return sounds.length >= 3 && sounds === transliterationSounds(song);
  }
  return transliterationKey(recordTitle) === transliterationKey(song);
}

export function sameComposer(modelName: string, nliName: string): boolean {
  if (!hasHebrewScript(nliName)) return samePerson(modelName, nliName);
  const sounds = hebrewSounds(nliName);
  return sounds.length >= 4 && sounds === transliterationSounds(modelName);
}

// The composers credited on records of the song itself, not of albums or
// books that include it.
export function nliComposers(records: NliRecord[], title: string): string[] {
  const names = records
    .filter((r) => recordTitles(r.title).some((t) => sameTitle(t, title)))
    .flatMap((r) => r.people.map(nliComposer).filter((n): n is string => !!n));
  return names.filter((n, i) => names.indexOf(n) === i);
}

const JEWISH_LANGUAGES = ["Hebrew", "Yiddish", "Ladino", "Aramaic"];
const JEWISH_GENRES = ["Cantorial", "Contemporary Jewish", "Klezmer", "Mizrahi"];
const isJewish = (name: string): boolean => name === "Jewish" || (TAG_PARENTS.community[name] ?? []).some(isJewish);
const JEWISH_COMMUNITIES = SONG_TAG_VOCABULARY.community.filter(isJewish);

// The composers worth checking: any a model names, however sure (the library
// must still credit that exact person), for a song tagged, or placed by either
// model, in Jewish or Israeli music.
export function nliCandidates(gpt: ModelAnswer | null, claude: ModelAnswer | null, tags: string[] = [], typedWriters: string[] = []): string[] {
  const answers = [gpt, claude].filter((a): a is ModelAnswer => !!a);
  const listed = (field: "languages" | "genres" | "communities", within: readonly string[]) =>
    answers.some((a) => (a[field]?.v ?? []).some((x) => within.includes(x)));
  const placed = listed("languages", JEWISH_LANGUAGES) || listed("genres", JEWISH_GENRES) || listed("communities", JEWISH_COMMUNITIES)
    || answers.some((a) => (a.cultures?.v ?? []).includes("Israeli"))
    || tags.some((t) => t === "Israeli" || [...JEWISH_LANGUAGES, ...JEWISH_GENRES, ...JEWISH_COMMUNITIES].includes(t));
  if (!placed) return [];
  const names = [...answers.flatMap((a) => a.composers?.v ?? []), ...typedWriters]
    .filter((n) => !/^traditional$/i.test(n));
  return names.filter((n, i) => names.findIndex((m) => samePerson(m, n)) === i);
}
