import { SONG_GENRES } from "./songVocabulary";
import { sameArtist } from "./landmarkRecordings";
import { samePerson } from "./hymnary";

// Item types that are a song itself, not a recording, single, album or
// arrangement of one: musical work, song, lyrics, piyyut, hymns, carols, folk,
// children's songs, nursery rhymes, shanties, nigunim, lullabies.
export const WIKIDATA_SONG_TYPES = [
  "Q105543609", "Q7366", "Q602446", "Q781402", "Q484692", "Q856713", "Q21848887", "Q503354",
  "Q943929", "Q493169", "Q1123037", "Q1195253", "Q1989725", "Q193605",
];

// One Wikidata item, its references already read as English labels.
export type WikidataItem = {
  id: string;
  names: string[];
  types: string[];
  performers: string[];
  composers: string[];
  lyricists: string[];
  inception: number[];
  published: number[];
  languages: string[];
  genres: string[];
};

export type WikidataFacts = {
  url: string;
  composers: string[];
  lyricists: string[];
  yearWritten: number | null;
  recordingYear: number | null;
  languages: string[];
  genres: string[];
};

const norm = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[’'‘`]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");

const LANGUAGE_NAMES: Record<string, string> = { "judaeo spanish": "Ladino", "modern hebrew": "Hebrew" };
const GENRE_NAMES: Record<string, string> = {
  "rhythm and blues": "R&B",
  "contemporary worship": "Contemporary Christian",
  "childrens song": "Children's Music",
};

// Wikidata's genre labels ("pop music", "folk rock") as the catalogue's genres; others are dropped.
export function wikidataGenres(labels: string[]): string[] {
  const out = labels.map((label) => {
    const key = norm(label).replace(/ music$/, "");
    return GENRE_NAMES[key] ?? SONG_GENRES.find((g) => norm(g) === key);
  });
  return out.filter((g, i): g is string => !!g && out.indexOf(g) === i);
}

// The same people, whatever middle names or initials each list uses.
export const sameWriters = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.some((y) => samePerson(x, y))) && b.every((y) => a.some((x) => samePerson(x, y)));

// A list every item that has one agrees on; empty when they disagree.
function agreed(lists: string[][], same: (a: string[], b: string[]) => boolean): string[] {
  const named = lists.filter((l) => l.length);
  return named.length && named.every((l) => same(l, named[0])) ? named[0] : [];
}
const agreedYear = (years: (number | null)[]) => {
  const named = years.filter((y): y is number => !!y);
  return named.length && named.every((y) => y === named[0]) ? named[0] : null;
};

// The song's facts from the items titled like it that are songs. A song known by
// a recording must list its artist as a performer (many songs share a title);
// when several items are the song (a hymn's text and its setting), a fact counts
// only if every item that states it agrees.
export function wikidataFacts(items: WikidataItem[], song: { title: string; artists: string[] }): WikidataFacts | null {
  const titled = items.filter((i) => i.types.some((t) => WIKIDATA_SONG_TYPES.includes(t)) && i.names.some((n) => norm(n) === norm(song.title)));
  const matched = song.artists.length
    ? titled.filter((i) => i.performers.some((p) => song.artists.some((a) => sameArtist(p, a))))
    : titled;
  if (!matched.length) return null;
  const firstYear = (ys: number[]) => (ys.length ? Math.min(...ys) : null);
  // A work's publication date is its first release when it is known by a
  // recording (only if this artist made it), else when its words or music were printed.
  const recordingYear = song.artists.length
    ? agreedYear(matched.filter((i) => i.performers[0] && song.artists.some((a) => sameArtist(i.performers[0], a))).map((i) => firstYear(i.published)))
    : null;
  const yearWritten = agreedYear(matched.map((i) => firstYear(i.inception) ?? (song.artists.length ? null : firstYear(i.published))));
  const languages = agreed(matched.map((i) => i.languages.map((l) => LANGUAGE_NAMES[norm(l)] ?? l)), (a, b) => a.map(norm).sort().join() === b.map(norm).sort().join());
  return {
    url: `https://www.wikidata.org/wiki/${matched[0].id}`,
    composers: agreed(matched.map((i) => i.composers), sameWriters),
    lyricists: agreed(matched.map((i) => i.lyricists), sameWriters),
    yearWritten,
    recordingYear,
    languages,
    genres: [...new Set(matched.flatMap((i) => wikidataGenres(i.genres)))],
  };
}
