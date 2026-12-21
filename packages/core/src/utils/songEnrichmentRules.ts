import { SONG_CULTURES, SONG_METERS, SONG_TONALITIES, specificTags, usesTuneNames, type VocabularyTagType } from "./songVocabulary";
import { sameArtist } from "./landmarkRecordings";
import { titleCase } from "./songTitleCase";
import { hymnTuneCredits, pickHymnaryText, tonalityFromKey, samePerson, trimTrailing, type HymnaryText, type HymnaryTune } from "./hymnary";
import { withoutGenericFaithThemes } from "./genericThemes";
import { confirmedFirstLine } from "./songAddHints";
import { sameWriters, type WikidataFacts } from "./wikidata";
import { sameComposer } from "./nli";
import { UNSUGGESTED_FORMS } from "./enrichmentKinds";

export type Confidence = "high" | "medium" | "low";
export type ModelField<T> = { v: T | null; c: Confidence } | null | undefined;

export type ModelAnswer = {
  year_written?: ModelField<number>;
  recording_year?: ModelField<number>;
  composers?: ModelField<string[]>;
  lyricists?: ModelField<string[]>;
  tonality?: ModelField<string>;
  meter?: ModelField<string>;
  vibe?: ModelField<string>;
  genres?: ModelField<string[]>;
  themes?: ModelField<string[]>;
  languages?: ModelField<string[]>;
  cultures?: ModelField<string[]>;
  forms?: ModelField<string[]>;
  occasions?: ModelField<string[]>;
  communities?: ModelField<string[]>;
  first_line?: ModelField<string>;
  hook?: ModelField<string>;
  // Asked only when a song editor reviews suggestions; never filled automatically.
  notes?: ModelField<string>;
  productions?: ModelField<string[]>;
  alternate_titles?: ModelField<string[]>;
  music_culture?: ModelField<string>;
  // The Hebrew Bible passage the words quote ("Psalms 133:1"); used only once Sefaria's Hebrew confirms it.
  scripture?: ModelField<string>;
  lyric_culture?: ModelField<string>;
  // Which of the tunes Hymnary prints the song's text to it's usually sung to,
  // asked separately in a review (askTune) once Hymnary has matched the text.
  tune?: ModelField<string>;
};

export type EnrichmentSources = {
  gpt: ModelAnswer | null;
  claude: ModelAnswer | null;
  musicbrainz: { recordingYear: number | null; composers: string[]; lyricists: string[] } | null;
  spotifyReleaseYear: number | null;
  lyrics: string | null;
  artist?: string | null;
  // The song's writers already in the catalogue, and Hymnary texts with its title.
  writers?: string[];
  hymnary?: HymnaryText[] | null;
  title?: string;
  // How the person adding the song says it starts (SongAddHints.first_line).
  firstLineHint?: string;
  wikidata?: WikidataFacts | null;
  // Composers the National Library of Israel credits on records of the song.
  nli?: { composers: string[] } | null;
  // Who the person adding it says wrote it: kept only when a source above names them.
  writersHint?: string[];
};

// Every song has a genre. A faith community's song whose style no two signals
// agree on takes the umbrella Sacred, but only once the community is a fact
// (a tag the song has, or one enrichment confirmed), never on a member's tick alone.
export function fallbackGenres(genres: string[], communities: string[]): string[] {
  return genres.length || !communities.length ? genres : ["Sacred"];
}

// A spiritual is neither a hymn nor a contemporary worship song, though
// hymnals print many and models often call them that.
export function withoutMisfitForms(forms: string[], genres: string[]): string[] {
  return genres.includes("Spiritual") ? forms.filter((f) => f !== "Hymn" && f !== "Worship song") : forms;
}

export type EnrichmentDecision = {
  recording_year?: number;
  year_written?: number;
  composers?: string[];
  lyricists?: string[];
  tonality?: string;
  meter?: string;
  vibe?: string;
  genres?: string[];
  themes?: string[];
  languages?: string[];
  cultures?: string[];
  forms?: string[];
  occasions?: string[];
  communities?: string[];
  first_line?: string;
  hook?: string;
};

const MAX_TAGS = 3;
const HIGH_OR_MEDIUM: Confidence[] = ["high", "medium"];

const norm = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[’'‘`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const value = <T>(f: ModelField<T>, levels: Confidence[]): T | null =>
  f && f.v !== null && f.v !== undefined && (!Array.isArray(f.v) || f.v.length) && levels.includes(f.c) ? f.v : null;

const isTraditional = (names: string[]) => names.length === 1 && norm(names[0]) === "traditional";

const sameNames = (a: string[], b: string[]) =>
  a.length === b.length && [...a].map(norm).sort().join("|") === [...b].map(norm).sort().join("|");

// Sounds sung without words: oh, ooh, yeah, hey, huh, woo, whoa, hoo, mmm, la, na…
const VOCABLE = /^(a|ah+|o+h*|w?h?oa+h*|ye+a*h*|he+y|hu+h|wo+|w?ho+|u+h*|mm+|mh|hm+|la+|na+|da+|doo+|ba+)$/;

// A line of ad-libs or backing vocals only, asides in brackets aside
// ("Huh, yeah, woo, hey, huh", "Whoa-oh-oh (for the longest-)").
export function isAdLib(line: string): boolean {
  const words = norm(line.replace(/\([^()]*\)/g, " ")).split(" ").filter(Boolean);
  return words.length > 0 && words.every((w) => VOCABLE.test(w));
}

const isLabel = (line: string) => /^[[(].*[\])]$/.test(line);

function firstLyricLine(lyrics: string, skipAdLibs = false): string | null {
  for (const raw of lyrics.split("\n")) {
    const line = raw.trim();
    if (line && !isLabel(line) && !(skipAdLibs && isAdLib(line))) return line;
  }
  return null;
}

// Tags two of GPT, Claude and Wikidata chose come first; GPT's remaining picks
// fill up to the cap. With one model missing (a failed call, or no answer), only
// tags Wikidata confirms are used, so one model's taste never decides alone.
function mergeTags(gpt: string[] | null, claude: string[] | null, type: VocabularyTagType, wikidata: string[] = []): string[] | undefined {
  const g = specificTags(type, gpt ?? []), c = specificTags(type, claude ?? []);
  const two = [...g, ...c].filter((t, i, all) => all.indexOf(t) === i && [g, c, wikidata].filter((l) => l.includes(t)).length >= 2);
  if (!g.length || !c.length) return two.length ? specificTags(type, two).slice(0, MAX_TAGS) : undefined;
  return specificTags(type, [...two, ...g.filter((t) => !two.includes(t))]).slice(0, MAX_TAGS);
}

// Every fact needs two independent signals — two models agreeing, or a model
// confirmed by MusicBrainz / Spotify / LRCLIB / Wikidata / the National Library of Israel. A field with only one signal, or
// with signals that disagree, is left out rather than guessed. The one
// exception is MusicBrainz's writers for the song's own recording when no
// model contradicts them.
export function decideEnrichment(src: EnrichmentSources): EnrichmentDecision {
  const out: EnrichmentDecision = {};
  const g = src.gpt ?? {}, c = src.claude ?? {};
  const HIGH: Confidence[] = ["high"], SURE: Confidence[] = ["high", "medium"];

  const gYear = value(g.recording_year, HIGH), cYear = value(c.recording_year, HIGH);
  const mbYear = src.musicbrainz?.recordingYear ?? null, spYear = src.spotifyReleaseYear;
  const wd = src.wikidata;
  const votes = [gYear, cYear, mbYear, spYear, wd?.recordingYear].filter((y): y is number => typeof y === "number");
  const agreedYears = votes.filter((y) => votes.filter((x) => x === y).length >= 2);
  if (agreedYears.length) out.recording_year = Math.min(...agreedYears);

  const gWritten = value(g.year_written, HIGH), cWritten = value(c.year_written, HIGH);
  const written = gWritten && (gWritten === cWritten || gWritten === wd?.yearWritten) ? gWritten
    : cWritten && cWritten === wd?.yearWritten ? cWritten : null;
  if (written && (!out.recording_year || written <= out.recording_year)) out.year_written = written;

  const mb = src.musicbrainz;
  const gComp = value(g.composers, HIGH), cComp = value(c.composers, HIGH);
  // Both models naming the song's own recording artist as its composer counts
  // even when one of them is only fairly sure (Carlebach's Eilecha).
  const gSure = value(g.composers, SURE), cSure = value(c.composers, SURE);
  const artistWroteIt =
    !!src.artist && !!gSure && !!cSure && (gComp || cComp) && sameNames(gSure, cSure) && gSure.every((n) => sameArtist(n, src.artist!));
  // Words default to the composers only when neither model names someone else.
  const lyricistsFor = (composers: string[]) => {
    const named = [value(g.lyricists, ["high", "medium", "low"]), value(c.lyricists, ["high", "medium", "low"])];
    const gLyr = value(g.lyricists, HIGH), cLyr = value(c.lyricists, HIGH);
    if (gLyr && cLyr && sameNames(gLyr, cLyr)) return gLyr;
    return named.some((l) => l && !sameNames(l, composers)) ? undefined : composers;
  };
  if (mb?.composers.length && [gComp, cComp].some((m) => m && m.some((n) => mb.composers.map(norm).includes(norm(n))))) {
    out.composers = mb.composers;
    out.lyricists = mb.lyricists.length ? mb.lyricists : mb.composers;
  } else if (gComp && cComp && sameNames(gComp, cComp)) {
    out.composers = gComp;
    out.lyricists = lyricistsFor(gComp);
  } else if (gSure && cSure && isTraditional(gSure) && isTraditional(cSure)) {
    // "Traditional" can't be misremembered the way a name can, so both models
    // fairly sure of it is enough (Gower Wassail, Down by the Bay).
    out.composers = ["Traditional"];
    out.lyricists = lyricistsFor(["Traditional"]);
  } else if (artistWroteIt) {
    out.composers = gSure!;
    out.lyricists = lyricistsFor(gSure!);
  } else if (wd?.composers.length) {
    const confirmed = [gComp, cComp].find((m) => m && sameWriters(m, wd.composers));
    if (confirmed) {
      out.composers = confirmed;
      out.lyricists = wd.lyricists.length && !sameWriters(wd.lyricists, confirmed)
        ? [g.lyricists, c.lyricists].map((f) => value(f, HIGH)).find((l) => l && sameWriters(l, wd.lyricists)) ?? undefined
        : lyricistsFor(confirmed);
    }
  }
  if (!out.composers && src.nli?.composers.length) {
    const nli = src.nli.composers;
    const any = (f: ModelField<string[]>) => value(f, ["high", "medium", "low"]);
    const confirmed = [gComp, cComp, gSure, cSure, any(g.composers), any(c.composers)].find((m) => m && m.every((n) => nli.some((x) => sameComposer(n, x))));
    if (confirmed) {
      out.composers = confirmed;
      out.lyricists = lyricistsFor(confirmed);
    }
  }
  // MusicBrainz alone, for the originals of acts the models don't know: its
  // credits come from the work linked to the song's own recording. Used only
  // when no model, fairly or very sure, names other writers or calls it
  // Traditional (a folk recording's work can credit its arranger).
  const sure = [gSure, cSure].filter((m): m is string[] => !!m);
  if (
    !out.composers && mb?.composers.length && !isTraditional(mb.composers) &&
    sure.every((m) => !isTraditional(m) && m.some((n) => mb.composers.map(norm).includes(norm(n))))
  ) {
    out.composers = mb.composers;
    if (mb.lyricists.length) out.lyricists = mb.lyricists;
  }
  // The writers typed when the song was added count only once MusicBrainz,
  // Wikidata or the NLI credits the same people, and are saved as that source names them.
  if (!out.composers && src.writersHint?.length) {
    const credited = [mb, wd, src.nli].find((s) => s?.composers.length && sameWriters(src.writersHint!, s.composers));
    if (credited) {
      out.composers = credited.composers;
      out.lyricists = credited === mb && mb.lyricists.length ? mb.lyricists : lyricistsFor(credited.composers);
    }
  }
  if (!out.lyricists) delete out.lyricists;

  const agree = (field: "tonality" | "meter" | "vibe", allowed: readonly string[]) => {
    const a = value(g[field], SURE), b = value(c[field], SURE);
    if (a !== null && b !== null && String(a) === String(b) && allowed.includes(String(a))) out[field] = String(a);
  };
  agree("tonality", SONG_TONALITIES);
  agree("meter", SONG_METERS);
  agree("vibe", ["Banger", "Ballad"]);

  const genres = mergeTags(value(g.genres, SURE), value(c.genres, SURE), "genre", wd?.genres);
  if (genres) out.genres = genres;
  const themes = mergeTags(value(g.themes, SURE), value(c.themes, SURE), "theme");
  if (themes) out.themes = themes;
  // Both models must name a culture, form, occasion or community for it to be used.
  const bothNamed = (f: "cultures" | "forms" | "occasions" | "communities", type: VocabularyTagType) => {
    const picked = specificTags(type, (value(g[f], SURE) ?? []).filter((x) => (value(c[f], SURE) ?? []).includes(x)))
      .filter((x) => f !== "forms" || !UNSUGGESTED_FORMS.includes(x));
    if (picked.length) out[f] = picked.slice(0, MAX_TAGS);
  };
  bothNamed("cultures", "culture");
  bothNamed("forms", "form");
  bothNamed("occasions", "occasion");
  bothNamed("communities", "community");
  const langLists = [value(g.languages, SURE) ?? [], value(c.languages, SURE) ?? [], wd?.languages ?? []];
  const langs = langLists.flat().filter((x, i, all) =>
    all.findIndex((y) => norm(y) === norm(x)) === i && langLists.filter((l) => l.map(norm).includes(norm(x))).length >= 2);
  if (langs.length) out.languages = langs.slice(0, MAX_TAGS);

  const lines = [value(g.first_line, SURE), value(c.first_line, SURE)].filter((l): l is string => !!l);
  const hooks = [value(g.hook, SURE), value(c.hook, SURE)].filter((l): l is string => !!l);
  if (src.lyrics) {
    const head = norm(src.lyrics.slice(0, 400));
    const all = ` ${norm(src.lyrics)} `;
    const lrc = firstLyricLine(src.lyrics);
    const opensWithAdLib = !!lrc && isAdLib(lrc);
    const sung = firstLyricLine(src.lyrics, true);
    // A model's line at the top of the lyrics wins; failing that, a model's
    // line found later in them beats the lyrics' own first line, which can be a
    // performer's spoken introduction (Tom Dooley's "This one next tells a story…").
    const fromModel =
      lines.find((l) => norm(l).length >= 12 && (head.startsWith(norm(l)) || (opensWithAdLib && head.includes(norm(l))))) ??
      lines.find((l) => norm(l).length >= 12 && all.includes(` ${norm(l)} `));
    if (fromModel) out.first_line = fromModel;
    else if (sung && sung.length >= 20 && !/chorus|verse|intro|[{}*]/i.test(sung)) out.first_line = sung;
    // The hook is the refrain's line, so being somewhere in the lyrics isn't
    // enough: a verse line passes that test too. It must repeat in them, or
    // appear at least once with both models quoting the same words.
    const times = (h: string) => {
      const needle = ` ${norm(h)} `;
      let at = 0, found = 0;
      while ((at = all.indexOf(needle, at)) !== -1) {
        found++;
        at += needle.length - 1;
      }
      return found;
    };
    const hooksAgree = hooks.length === 2 && norm(hooks[0]) === norm(hooks[1]);
    const hook = hooks.find((h) => times(h) >= (hooksAgree ? 1 : 2));
    if (hook) out.hook = hook;
  } else {
    if (lines.length === 2 && norm(lines[0]) === norm(lines[1])) out.first_line = lines[0];
    if (hooks.length === 2 && norm(hooks[0]) === norm(hooks[1])) out.hook = hooks[0];
  }

  // Hymnary: the hymnals' text of this song (its author must be one of the
  // song's writers, see pickHymnaryText). Its first line is a printed source;
  // its authors, and the composer of one of its tunes, each need a model to
  // name them too.
  const modelLyricists = [...(value(g.lyricists, SURE) ?? []), ...(value(c.lyricists, SURE) ?? [])];
  const modelComposers = [...(value(g.composers, SURE) ?? []), ...(value(c.composers, SURE) ?? [])];
  const hymn = matchedHymn(src);
  if (hymn) {
    if (!out.first_line) out.first_line = trimTrailing(hymn.firstLine.trim());
    // The hymnal's refrain is a printed source for the hook, as its first line is for the first line.
    const refrain = hymn.refrain && trimTrailing(withoutTrailingBrackets(hymn.refrain).trim(), ",;:.!");
    if (!out.hook && refrain && norm(refrain).length >= 8) out.hook = refrain;
    const named = (list: string[], by: string[]) => list.length > 0 && by.some((w) => list.some((n) => samePerson(n, w)));
    if (!out.composers && !out.lyricists && named(hymn.authors, [...modelLyricists, ...modelComposers])) {
      out.lyricists = hymn.authors;
      // Hymnary's tune counts are across all texts, not this one, so no tune is
      // "the" tune: a composer counts when a model names one of the text's tunes'.
      const tune = hymn.tunes.find((t) => named(t.composers, modelComposers));
      // A folk melody's named "composer" only set it, so the song is Traditional.
      if (tune) out.composers = hymnTuneCredits(tune).arrangers.length
        ? ["Traditional"]
        : tune.composers.filter((c) => modelComposers.some((m) => samePerson(c, m)));
    }
  }

  // A hymn's words with no tune credit yet: Wikidata and a model naming the same writers.
  if (!out.lyricists && wd?.lyricists.length) {
    const confirmed = [g.lyricists, c.lyricists].map((f) => value(f, HIGH)).find((l) => l && sameWriters(l, wd.lyricists));
    if (confirmed) out.lyricists = confirmed;
  }

  // The remembered first line, once the lyrics or a hymnal print it.
  if (!out.first_line) {
    const hinted = confirmedFirstLine(src.firstLineHint, src.lyrics, (src.hymnary ?? []).map((t) => t.firstLine));
    if (hinted) out.first_line = hinted;
  }

  return out;
}

// "Gloria in excelsis Deo (Gloria a Dios en el cielo)" without the bracketed translation.
function withoutTrailingBrackets(s: string): string {
  const t = s.trimEnd();
  const open = t.endsWith(")") ? t.lastIndexOf("(") : -1;
  return open > 0 ? t.slice(0, open) : t;
}

// The hymnals' text that is this song: checked against the song's writers, or
// against the writers the models name when the song has none yet.
export function matchedHymn(src: EnrichmentSources): HymnaryText | null {
  const g = src.gpt ?? {}, c = src.claude ?? {};
  const named = [g.composers, c.composers, g.lyricists, c.lyricists].flatMap((f) => value(f, HIGH_OR_MEDIUM) ?? []);
  return pickHymnaryText(src.hymnary ?? [], src.writers?.length ? src.writers : named, src.title ?? "");
}

// The tune the song is sung to, once Hymnary has matched its text: the text's
// only printed tune unless a model names another, or the one both models name
// (askTune) when it has several.
export function chosenHymnTune(src: EnrichmentSources): HymnaryTune | null {
  const tunes = (matchedHymn(src)?.tunes ?? []).filter((t) => !t.name.startsWith("["));
  const named = [value(src.gpt?.tune, HIGH_OR_MEDIUM), value(src.claude?.tune, HIGH_OR_MEDIUM)];
  if (tunes.length === 1) return named.every((n) => !n || norm(n) === norm(tunes[0].name)) ? tunes[0] : null;
  const [g, c] = named;
  return g && c && norm(g) === norm(c) ? tunes.find((t) => norm(t.name) === norm(g)) ?? null : null;
}

// Hymnals print tune names in capitals ("ST. ANNE"); the catalogue uses title case.
export function hymnTuneName(name: string): string {
  return titleCase(name).replace(/\.(\p{Ll})/gu, (_, ch: string) => "." + ch.toUpperCase());
}

// A hymn tune's name ("Gloria", "New Britain") is not another title for the
// song: names of the tunes Hymnary prints the song's texts to, or that a model
// says it is sung to, are left out of its alternate titles.
export function withoutTuneNames(titles: string[], src: Pick<EnrichmentSources, "gpt" | "claude" | "hymnary">): string[] {
  const tunes = new Set([
    ...(src.hymnary ?? []).flatMap((t) => t.tunes.map((u) => norm(u.name))),
    ...[src.gpt?.tune?.v, src.claude?.tune?.v].filter((t): t is string => !!t).map(norm),
  ]);
  return titles.filter((t) => !tunes.has(norm(t)));
}

// A first line found by web search counts only when a page's own text holds it:
// a citation's quoted text, or the cited page as fetched. Returns the line with
// the page it was found on.
export function verifiedFirstLine(
  answer: { first_line?: string | null; url?: string | null } | null,
  citations: { url: string; cited_text: string }[],
  pages: Record<string, string> = {},
): { first_line: string; url: string } | null {
  const line = answer?.first_line?.trim();
  if (!line || norm(line).length < 20 || norm(line).length > 90 || /chorus|verse|intro/i.test(line)) return null;
  const holds = (text: string) => ` ${norm(text)} `.includes(` ${norm(line)} `);
  const cited = citations.find((c) => holds(c.cited_text));
  if (cited) return { first_line: line, url: cited.url };
  const fetched = Object.entries(pages).find(([, text]) => holds(text));
  return fetched ? { first_line: line, url: fetched[0] } : null;
}

// Items at least two of the lists name (GPT, Claude, the Wikipedia article),
// in the order first given.
function namedByTwo(lists: string[][]): string[] {
  const all = lists.flat().filter((x, i, arr) => arr.findIndex((y) => norm(y) === norm(x)) === i);
  return all.filter((x) => lists.filter((l) => l.some((y) => norm(y) === norm(x))).length >= 2);
}

// Productions and alternate titles for the automatic fill: only what two of
// GPT, Claude and the song's Wikipedia article name.
export function decideListedFacts(
  src: Pick<EnrichmentSources, "gpt" | "claude" | "hymnary">,
  wiki: WikipediaFacts | null,
): { productions?: string[]; alternate_titles?: string[] } {
  const out: { productions?: string[]; alternate_titles?: string[] } = {};
  for (const f of ["productions", "alternate_titles"] as const) {
    const agreed = namedByTwo([value(src.gpt?.[f], HIGH_OR_MEDIUM) ?? [], value(src.claude?.[f], HIGH_OR_MEDIUM) ?? [], wiki?.[f] ?? []]);
    const kept = f === "alternate_titles" ? withoutTuneNames(agreed, src) : agreed;
    if (kept.length) out[f] = kept;
  }
  return out;
}

export type EnrichmentReview = {
  suggestions: {
    year_written: number | null;
    first_line: string | null;
    hook: string | null;
    composers: string[];
    lyricists: string[];
    primary_recording_year: number | null;
    tonality: string | null;
    meter: string | null;
    vibe: "Banger" | "Ballad" | null;
    genres: string[];
    themes: string[];
    cultures: string[];
    forms: string[];
    occasions: string[];
    communities: string[];
    music_culture: string | null;
    lyric_culture: string | null;
    languages: string[];
    notes: string | null;
    productions: string[];
    alternate_titles: string[];
    additional_recordings: { artist: string; year: number | null; spotify_url?: string | null }[];
    genius_url: string | null;
    // The hymnals' text of this song and the tune a model names from its tunes.
    text?: { title: string; first_line: string; authors: string[]; url: string } | null;
    tune?: { name: string; composers: string[]; arrangers: string[]; cultures: string[] } | null;
  };
  agreed: string[];
  fromWikipedia: string[];
};

// Facts a model pulled out of the song's Wikipedia article (not from memory).
export type WikipediaFacts = { notes: string | null; productions: string[]; alternate_titles: string[] };

export type NotesSource = "wikipedia" | "ai";

// Notes come from the song's Wikipedia article when it has any, else from one
// model's sure answer. Both the automatic fill and the editor's review use this.
export function decideNotes(
  src: Pick<EnrichmentSources, "gpt" | "claude">,
  wiki: WikipediaFacts | null,
): { notes: string; source: NotesSource } | null {
  if (wiki?.notes) return { notes: wiki.notes, source: "wikipedia" };
  const sure: Confidence[] = ["high", "medium"];
  const notes = value(src.gpt?.notes, sure) ?? value(src.claude?.notes, sure);
  return notes ? { notes, source: "ai" } : null;
}

// What a song editor reviews: every value the auto-fill rules accept is marked
// agreed (and pre-ticked), and where they don't, one model's answer is still
// offered, unticked, for a person to judge.
export function reviewEnrichment(
  src: EnrichmentSources,
  landmarks: { artist: string; year: number | null }[],
  extra: {
    wikipedia?: WikipediaFacts | null;
    geniusUrl?: string | null;
    // The song's tags now, so the review drops the same misfits the fill does.
    existing?: { communities?: string[]; forms?: string[]; genres?: string[] };
  } = {},
): EnrichmentReview {
  const d = decideEnrichment(src);
  const g = src.gpt ?? {}, c = src.claude ?? {};
  const HIGH: Confidence[] = ["high"], SURE: Confidence[] = ["high", "medium"];
  const agreed = new Set<string>();
  const one = <T>(f: keyof ModelAnswer, levels = SURE) => (value(g[f] as ModelField<T>, levels) ?? value(c[f] as ModelField<T>, levels)) as T | null;
  const pick = <T>(key: string, decided: T | undefined, fallback: T | null) => {
    if (decided !== undefined) { agreed.add(key); return decided; }
    return fallback;
  };
  const inList = (allowed: readonly string[]) => (v: string | null) => (v && allowed.includes(v) ? v : null);
  const listIn = (type: VocabularyTagType) => (v: string[] | null) => specificTags(type, v ?? []);
  const wiki = extra.wikipedia ?? null;
  const fromWikipedia = new Set<string>();
  // Two of the three (GPT, Claude, the Wikipedia article) naming an item confirms it.
  const bothLists = (key: string, f: "productions" | "alternate_titles") => {
    const lists = [value(g[f], SURE) ?? [], value(c[f], SURE) ?? [], wiki?.[f] ?? []];
    const shared = namedByTwo(lists);
    if (shared.length) { agreed.add(key); return shared; }
    if (wiki?.[f].length) { fromWikipedia.add(key); return wiki[f]; }
    return lists[0].length ? lists[0] : lists[1];
  };
  const culture = (key: "music_culture" | "lyric_culture") => {
    const a = inList(SONG_CULTURES)(value(g[key], SURE)), b = inList(SONG_CULTURES)(value(c[key], SURE));
    if (a && a === b) agreed.add(key);
    return a ?? b;
  };

  const years = [src.musicbrainz?.recordingYear ?? null, value(g.recording_year, HIGH), value(c.recording_year, HIGH), src.spotifyReleaseYear];
  const suggestions: EnrichmentReview["suggestions"] = {
    year_written: pick("year_written", d.year_written, one<number>("year_written", HIGH)),
    first_line: pick("first_line", d.first_line, one<string>("first_line") ?? src.firstLineHint ?? null),
    hook: pick("hook", d.hook, one<string>("hook")),
    composers: pick("composers", d.composers, src.musicbrainz?.composers.length ? src.musicbrainz.composers : one<string[]>("composers", HIGH)) ?? [],
    lyricists: pick("lyricists", d.lyricists, src.musicbrainz?.lyricists.length ? src.musicbrainz.lyricists : one<string[]>("lyricists", HIGH)) ?? [],
    primary_recording_year: pick("primary_recording_year", d.recording_year, years.find((y): y is number => typeof y === "number") ?? null),
    tonality: pick("tonality", d.tonality, inList(SONG_TONALITIES)(one<string>("tonality"))),
    meter: pick("meter", d.meter, inList(SONG_METERS)(one<string>("meter"))),
    vibe: pick("vibe", d.vibe, inList(["Banger", "Ballad"])(one<string>("vibe"))) as "Banger" | "Ballad" | null,
    genres: pick("genres", d.genres, listIn("genre")(one<string[]>("genres")).slice(0, MAX_TAGS)) ?? [],
    themes: pick("themes", d.themes, listIn("theme")(one<string[]>("themes")).slice(0, MAX_TAGS)) ?? [],
    cultures: pick("cultures", d.cultures, listIn("culture")(one<string[]>("cultures")).slice(0, MAX_TAGS)) ?? [],
    forms: pick("forms", d.forms, listIn("form")(one<string[]>("forms")).slice(0, MAX_TAGS)) ?? [],
    occasions: pick("occasions", d.occasions, listIn("occasion")(one<string[]>("occasions")).slice(0, MAX_TAGS)) ?? [],
    communities: pick("communities", d.communities, listIn("community")(one<string[]>("communities")).slice(0, MAX_TAGS)) ?? [],
    languages: pick("languages", d.languages, (one<string[]>("languages") ?? []).slice(0, MAX_TAGS)) ?? [],
    music_culture: culture("music_culture"),
    lyric_culture: culture("lyric_culture"),
    notes: decideNotes(src, wiki)?.notes ?? null,
    productions: bothLists("productions", "productions"),
    alternate_titles: bothLists("alternate_titles", "alternate_titles"),
    additional_recordings: landmarks,
    genius_url: extra.geniusUrl ?? null,
  };
  const existing = extra.existing ?? {};
  const genres = [...(existing.genres ?? []), ...suggestions.genres];
  suggestions.forms = withoutMisfitForms(suggestions.forms, genres);
  suggestions.themes = withoutGenericFaithThemes(suggestions.themes, {
    communities: [...(existing.communities ?? []), ...suggestions.communities],
    forms: [...(existing.forms ?? []), ...suggestions.forms],
    genres,
  });
  suggestions.alternate_titles = withoutTuneNames(suggestions.alternate_titles, src);

  // A tune counts when Hymnary prints this text to it and a model names it;
  // the tune the fill would link (chosenHymnTune) pre-ticks the text and the tune.
  const hymn = matchedHymn(src);
  const named = [value(g.tune, SURE), value(c.tune, SURE)].filter((t): t is string => !!t);
  const chosen = chosenHymnTune(src);
  const tune = chosen ?? hymn?.tunes.find((t) => !t.name.startsWith("[") && named.some((n) => norm(n) === norm(t.name)));
  suggestions.text = hymn
    ? { title: hymn.title, first_line: trimTrailing(hymn.firstLine.trim()), authors: hymn.authors, url: hymn.url }
    : null;
  const tuneNamed = usesTuneNames([...(existing.communities ?? []), ...suggestions.communities]);
  suggestions.tune = tune && tuneNamed ? { name: hymnTuneName(tune.name), ...hymnTuneCredits(tune) } : null;
  if (chosen) agreed.add("text");
  if (chosen && tuneNamed) agreed.add("tune");
  // The hymnal's printed key and the melody's origin, as the fill uses them.
  const tuneCulture = chosen ? hymnTuneCredits(chosen).cultures[0] : undefined;
  if (tuneCulture && !agreed.has("music_culture")) { suggestions.music_culture = tuneCulture; agreed.add("music_culture"); }
  const tuneTonality = tonalityFromKey(chosen?.key);
  if (tuneTonality && !agreed.has("tonality")) { suggestions.tonality = tuneTonality; agreed.add("tonality"); }

  if (landmarks.length) agreed.add("additional_recordings");
  if (extra.geniusUrl) agreed.add("genius_url");
  if (wiki?.notes) fromWikipedia.add("notes");
  // The auto-fill tag rule lets one model's extra picks fill up to the cap; in a
  // review, a tag list only counts as confirmed when both models chose every tag.
  for (const f of ["genres", "themes"] as const) {
    const both = (value(g[f], SURE) ?? []).filter((t) => (value(c[f], SURE) ?? []).includes(t));
    if (!suggestions[f].every((t) => both.includes(t))) agreed.delete(f);
  }
  return { suggestions, agreed: [...agreed], fromWikipedia: [...fromWikipedia] };
}
