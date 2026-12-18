import type { SupabaseClient } from "@supabase/supabase-js";
import {
  withoutGenericFaithThemes,
  withoutMisfitForms,
  decideEnrichment,
  decideListedFacts,
  decideNotes,
  matchedHymn,
  chosenHymnTune,
  hymnTuneCredits,
  hymnTuneName,
  properSongTitle,
  sameComposer,
  samePerson,
  tonalityFromKey,
  trimTrailing,
  usesTuneNames,
  addHintLines,
  fallbackGenres,
  hintKinds,
  hintWriters,
  coerceModelAnswer,
  enrichmentKind,
  hasHebrewScript,
  nliCandidates,
  sefariaPassageRef,
  verseCandidates,
  type ParsedPassage,
  type VerseCandidate,
  kindFields,
  kindVocabulary,
  SONG_CULTURES,
  SONG_METERS,
  SONG_THEMES,
  SONG_TONALITIES,
  type EnrichmentKind,
  type TagType,
  type EnrichmentDecision,
  type EnrichmentSources,
  type HymnaryText,
  type HymnaryTune,
  reviewEnrichment,
  type ModelAnswer,
  type ModelField,
  type WikipediaFacts,
} from "@singjam/core";
import { askClaudeJson, askClaudeText, askGptJson, type ModelUsage } from "@/lib/enrichmentModels";
import {
  extractWikipediaFacts, lookUpGenius, lookUpHymnary, lookUpLyrics, lookUpMusicBrainz, lookUpNli, lookUpSefaria, lookUpWikidata, sefariaEnglishHolds, sefariaVerseHolds, lookUpWikipedia, norm, searchFirstLine,
  type Field, type SongContext,
} from "@/lib/enrichmentSources";
import { addFirstRecordings, addLandmarkRecordings, type FirstRecordingResult, type LandmarkResult } from "@/lib/enrichmentRecordings";
import { idsFor, recordEnrichmentUsage, tagIds } from "@/lib/enrichmentDb";

// A song's automatic fill (enrichSong) and the editor's "Suggest improvements"
// review: gather every source, decide with the shared rules in core.
export type { ModelUsage } from "@/lib/enrichmentModels";
export { searchFirstLine, type SongContext } from "@/lib/enrichmentSources";
export { addFirstRecordings, addLandmarkRecordings, type FirstRecordingResult, type LandmarkResult } from "@/lib/enrichmentRecordings";
export { idsFor, recordEnrichmentUsage, tagIds } from "@/lib/enrichmentDb";

// Each field's rule, with the word lists the song's kind is shown.
const fieldRules = (kind: EnrichmentKind): Record<Field, string> => ({
  year_written: "year_written: year the song was composed (not recorded)",
  recording_year: "recording_year: year the named artist's recording was first released (original single or studio album, not a compilation, remaster or live album)",
  composers: 'composers: full canonical names of who wrote the music; ["Traditional"] for traditional songs',
  lyricists: "lyricists: who wrote the words that are sung (often the same people as the composers). Words translated or paraphrased from another language are by their translator, not \"Traditional\" (a carol's English words by the person who wrote them)",
  tonality: `tonality: one of ${SONG_TONALITIES.join(", ")}`,
  meter: `meter: time-signature numerator, one of ${SONG_METERS.join(", ")}`,
  vibe: 'vibe: "Banger" (upbeat, high energy) or "Ballad" (slow, tender), as the song is usually sung, not as the named artist arranged it',
  genres: `genres: 1 to 3 for the song itself, not the named artist's style (a traditional carol recorded by a pop act is not Pop). A song written for a show or film that jazz players treat as a standard also gets Jazz (My Favorite Things, Over the Rainbow). Each from: ${kindVocabulary(kind, "genre").join(", ")}`,
  themes: `themes: 1 to 3 lyrical themes, each from: ${SONG_THEMES.join(", ")}. A Bible story is not Mythology`,
  languages: "languages: languages it is sung in, plain English names",
  cultures: `cultures: where the song comes from (nationality, ethnicity or region), each from: ${kindVocabulary(kind, "culture").join(", ")}. Never "British". Religious traditions go in communities. Name the song's own musical tradition, never the performers' ethnicity: a spiritual or a traditional blues is African American; a soul or hip-hop record by Black artists gets no culture for that reason alone`,
  forms: `forms: what kind of piece it is, only if it clearly is one, each from: ${kindVocabulary(kind, "form").join(", ")}. Empty for an ordinary popular song`,
  occasions: `occasions: when it is traditionally sung, only if it is strongly tied to one, each from: ${kindVocabulary(kind, "occasion").join(", ")}. Empty if none`,
  communities: `communities: the religious tradition or community it belongs to, only if it clearly belongs to one, each from: ${kindVocabulary(kind, "community").join(", ")}. A hymn, carol, modern worship song or spiritual sung across churches is Christian, whichever church or movement it came from; name a denomination only for a song that is that church's own.${kind === "hymn" ? "" : " Likewise a Jewish song sung across communities is Jewish; name a Jewish community only for its own song or tune (a Moroccan melody, a Chabad or Rising Song nigun); Carlebach's tunes are Contemporary Jewish, sung everywhere."} Empty if none`,
  first_line: "first_line: the first sung line, verbatim, without section labels",
  hook: "hook: the most recognisable lyric phrase, usually from the chorus, verbatim and short",
  notes: "notes: a short factual paragraph on the song's origin and history that a musician would find useful (disputed credits, notable recordings; Roud or Child numbers for traditional songs). Null if nothing solid",
  productions: "productions: the film, musical or TV show the song was written for or first introduced in. Not productions that later used an existing song or recording. Empty if none",
  alternate_titles: "alternate_titles: other titles the song is commonly known by, not the name of the hymn tune it is sung to; empty if none",
  music_culture: `music_culture: for a traditional song, the tradition its melody comes from, one of: ${SONG_CULTURES.join(", ")}. Null otherwise`,
  scripture: "scripture: for words quoted from the Hebrew Bible, the passage, as Book chapter:verse or Book chapter:verse-verse in Hebrew (Masoretic) verse numbering with English book names (Psalms 133:1). Null if the words aren't quoted from it",
  lyric_culture: `lyric_culture: for a traditional song, the tradition its words come from, one of: ${SONG_CULTURES.join(", ")}. Null otherwise`,
});

const ALL_FIELDS = Object.keys(fieldRules("general")) as Field[];
const ARRAY_FIELDS = new Set<Field>(["composers", "lyricists", "genres", "themes", "languages", "cultures", "forms", "occasions", "communities", "productions", "alternate_titles"]);
const NUMBER_FIELDS = new Set<Field>(["year_written", "recording_year"]);

const ROLE = `You are a careful music researcher filling gaps in a song database. Accuracy matters more than coverage: a wrong value is far worse than a missing one.
Only use the listed values where a list is given. For each field give confidence "high", "medium" or "low". Never guess facts or reconstruct lyrics you are unsure of.`;

// Asked only in an editor's review, never by the fill.
const REVIEW_ONLY: Field[] = ["music_culture", "lyric_culture"];

// The fixed part of the question: the role and every rule and word list the
// kind uses. It's the same for every fill of a kind, so both models cache it.
function systemPrompt(kind: EnrichmentKind, review: boolean) {
  const rules = fieldRules(kind);
  const fields = kindFields(kind, ALL_FIELDS).filter((f) => review || !REVIEW_ONLY.includes(f));
  return `${ROLE}
Answer in JSON only: {"fields": {"<field>": {"v": <value>, "c": "high" | "medium" | "low"}}}, with only the fields you're asked for. Leave out a field you know nothing about; when you have some idea, answer with low confidence.

How to fill each field:
${fields.map((f) => `- ${rules[f]}`).join("\n")}`;
}

// One song's question: the fixed rules first, then the song and the fields it needs.
function cachedPrompt(song: SongContext, kind: EnrichmentKind) {
  return { system: systemPrompt(kind, song.wanted.some((f) => REVIEW_ONLY.includes(f))), user: songQuestion(song, `Fill these fields: ${song.wanted.join(", ")}.`) };
}

function songQuestion(song: SongContext, ask: string) {
  // A traditional song's recording artist is one version of it: naming the
  // artist beside the title drew models to the cover's genres (a carol as Pop).
  const hinted = hintKinds(song.addHints).some((k) => k === "traditional" || k === "hymn");
  const oneVersion = !!song.artist && (song.traditional || hinted);
  const known = [
    song.writers?.length ? `Written by: ${song.writers.join(", ")}` : null,
    song.firstLine ? `First line: "${song.firstLine}"` : null,
    ...addHintLines(song.addHints, song.artist),
    oneVersion && !hinted ? `It's a traditional song; ${song.artist}'s recording is one version of it, so describe the song itself.` : null,
  ].filter(Boolean).join("\n");
  return `Song: "${song.title}"${oneVersion ? "" : ` — ${song.artist ?? "(no artist)"}`}${song.production ? ` — from ${song.production}` : ""}${known ? `\n${known}\nAnswer about this song, not another song with the same title.` : ""}
${ask}`;
}

// The question as it was asked before the rules moved to a cached system
// prompt: every rule inline, for Claude's schema-bound fallback.
function inlinePrompt(song: SongContext, kind: EnrichmentKind) {
  const rules = fieldRules(kind);
  return {
    system: `${ROLE} Use null for the value when you don't know.`,
    user: songQuestion(song, `Fill these fields:
${song.wanted.map((f) => `- ${rules[f]}`).join("\n")}
Return JSON: {"fields": {"<field>": {"v": <value or null>, "c": "high" | "medium" | "low"}}}. Where null isn't allowed, use "", 0 or [] for unknown.`),
  };
}

function schemaFor(wanted: Field[]) {
  // No nullable types: Claude's structured output allows at most 16 union-typed
  // parameters and a review asks about more fields than that. "Unknown" comes
  // back as "", 0 or [] instead, and blankToNull turns it back into null.
  const valueType = (f: Field) =>
    ARRAY_FIELDS.has(f) ? { type: "array", items: { type: "string" } } : NUMBER_FIELDS.has(f) ? { type: "integer" } : { type: "string" };
  return {
    type: "object",
    additionalProperties: false,
    required: ["fields"],
    properties: {
      fields: {
        type: "object",
        additionalProperties: false,
        required: wanted,
        properties: Object.fromEntries(
          wanted.map((f) => [
            f,
            {
              type: "object",
              additionalProperties: false,
              required: ["v", "c"],
              properties: { v: valueType(f), c: { type: "string", enum: ["high", "medium", "low"] } },
            },
          ])
        ),
      },
    },
  };
}

// Notes are asked of Claude alone: only one model's notes are ever used (decideNotes).
const askGpt = async (song: SongContext, kind: EnrichmentKind, usage: ModelUsage[]) => {
  const wanted = song.wanted.filter((f) => f !== "notes");
  return wanted.length ? onlyAsked(await askGptJson<unknown>(cachedPrompt({ ...song, wanted }, kind), null, "fill", usage, "none", `singjam-fill-${kind}`), wanted) : null;
};

// The answer's fields in the expected shapes, keeping only those asked about.
// A model that answers with the fields bare, without the "fields" wrapper, counts.
function onlyAsked(json: unknown, wanted: Field[]): ModelAnswer | null {
  const raw = json && typeof json === "object" && "fields" in json ? (json as { fields: unknown }).fields : json;
  const answer = coerceModelAnswer(raw);
  return answer && (Object.fromEntries(Object.entries(answer).filter(([f]) => wanted.includes(f as Field))) as ModelAnswer);
}

function blankToNull(answer: ModelAnswer | null): ModelAnswer | null {
  if (!answer) return null;
  const out: Record<string, unknown> = {};
  for (const [field, a] of Object.entries(answer) as [string, { v: unknown; c: string } | null][])
    out[field] = a && (a.v === "" || a.v === 0 || (Array.isArray(a.v) && !a.v.length)) ? { ...a, v: null } : a;
  return out as ModelAnswer;
}

// Claude answers every field in one plain-JSON call. If that gives no usable
// answer, it's asked again with a schema. Claude refuses a structured-output
// schema of about 20 fields or more ("compiled grammar is too large"; #456),
// so that fallback asks in parts of at most 11 fields and merges the answers.
const CLAUDE_FIELDS_PER_CALL = 11;
async function askClaude(song: SongContext, kind: EnrichmentKind, usage: ModelUsage[]) {
  const answer = onlyAsked(await askClaudeText(cachedPrompt(song, kind), null, 16000, "fill", usage), song.wanted);
  if (answer) return answer;
  const parts: Field[][] = [];
  for (let i = 0; i < song.wanted.length; i += CLAUDE_FIELDS_PER_CALL) parts.push(song.wanted.slice(i, i + CLAUDE_FIELDS_PER_CALL));
  const answers = await Promise.all(parts.map((wanted) =>
    askClaudeJson<ModelAnswer>(inlinePrompt({ ...song, wanted }, kind), schemaFor(wanted), "fields", 16000, "fill", usage)));
  const got = answers.filter((a): a is ModelAnswer => !!a);
  return got.length ? blankToNull(Object.assign({}, ...got)) : null;
}

// ---- Gathering every source, the one way all enrichment does it ----

export type SourceCheck = { name: string; ok: boolean };

// Each source gets a deadline; one that errors or runs over counts as having no
// answer, so a slow or broken source can never stall or fail a run.
export async function timed<T>(name: string, ms: number, checks: SourceCheck[], work: () => Promise<T | null>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      console.error(`[song-enrichment] ${name} timed out after ${ms}ms`);
      resolve(null);
    }, ms);
  });
  const result = await Promise.race([
    work().catch((e) => {
      console.error(`[song-enrichment] ${name} failed:`, e instanceof Error ? e.message : e);
      return null;
    }),
    timeout,
  ]);
  clearTimeout(timer);
  checks.push({ name, ok: result !== null });
  return result;
}

export type GatheredSources = {
  sources: EnrichmentSources;
  wikipedia: (WikipediaFacts & { title: string; url: string }) | null;
  geniusUrl: string | null;
  checks: SourceCheck[];
  usage: ModelUsage[];
};

// Asks each source only when a wanted field needs it. Both the automatic fill
// and the editor's review go through here. The free sources start first, and
// the song's Wikipedia article is found before the models are asked: a song
// with an article takes its notes from it, so no model is asked for notes.
// `kind` picks the word lists the models are shown (the song's own unless given).
export async function gatherSources(
  song: SongContext,
  opts: { spotifyReleaseYear?: number | null; links?: boolean; geniusWriters?: string[]; kind?: EnrichmentKind } = {},
): Promise<GatheredSources> {
  const { title, artist, wanted } = song;
  const kind = opts.kind ?? enrichmentKind(song.addHints);
  const usage: ModelUsage[] = [];
  const checks: SourceCheck[] = [];
  const wants = (...f: Field[]) => f.some((x) => wanted.includes(x));
  const typedWriters = wants("composers") ? hintWriters(song.addHints) : [];
  const free = Promise.all([
    // With no artist, a writer they typed may have recorded it too.
    (artist || typedWriters[0]) && wants("recording_year", "composers")
      ? timed("MusicBrainz", 60_000, checks, () => lookUpMusicBrainz(title, artist || typedWriters[0]))
      : null,
    artist && wants("first_line", "hook") ? timed("LRCLIB", 20_000, checks, () => lookUpLyrics(title, artist)) : null,
    opts.links
      ? timed("Genius", 20_000, checks, () =>
          lookUpGenius({ title, alternateTitles: song.alternateTitles, artists: song.artists ?? (artist ? [artist] : []), writers: opts.geniusWriters ?? song.writers ?? [] }))
      : null,
    wants("first_line", "composers") || hintKinds(song.addHints).includes("hymn") ? timed("Hymnary", 60_000, checks, () => lookUpHymnary(title)) : null,
    wants("composers", "lyricists", "year_written", "recording_year", "languages", "genres")
      ? timed("Wikidata", 30_000, checks, () => lookUpWikidata(title, song.traditional ? [] : song.artists ?? (artist ? [artist] : [])))
      : null,
  ]);
  const wantsWiki = wants("notes", "productions", "alternate_titles");
  const page = wantsWiki ? await timed("Wikipedia page", 20_000, [], () => lookUpWikipedia(title, artist)) : null;
  const asked = { ...song, wanted: page ? wanted.filter((f) => f !== "notes") : wanted };
  const [gpt, claude, wikipedia] = await Promise.all([
    timed("GPT", 150_000, checks, () => askGpt(asked, kind, usage)),
    timed("Claude", 150_000, checks, () => askClaude(asked, kind, usage)),
    wantsWiki
      ? timed("Wikipedia", 90_000, checks, async () => {
          const facts = page && (await extractWikipediaFacts(title, page.extract, usage));
          return page && facts ? { ...facts, title: page.title, url: page.url } : null;
        })
      : null,
  ]);
  const [musicbrainz, lyrics, geniusUrl, hymnary, wikidata] = await free;
  // The library is asked only about composers a model named for a Jewish or Israeli song.
  const hintTags = [song.addHints?.community, song.addHints?.origin].filter((t): t is string => !!t);
  const candidates = wants("composers") ? nliCandidates(gpt, claude, [...(song.tags ?? []), ...hintTags], typedWriters) : [];
  const nli = candidates.length ? await timed("NLI", 45_000, checks, () => lookUpNli(title, candidates)) : null;
  const order = ["GPT", "Claude", "MusicBrainz", "LRCLIB", "Hymnary", "Wikipedia", "Wikidata", "NLI", "Genius"];
  return {
    sources: {
      gpt, claude, musicbrainz, spotifyReleaseYear: opts.spotifyReleaseYear ?? null, lyrics, artist, writers: song.writers ?? [], hymnary, title,
      firstLineHint: song.addHints?.first_line,
      writersHint: typedWriters,
      wikidata,
      nli,
    },
    wikipedia,
    geniusUrl,
    checks: checks.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name)),
    usage,
  };
}

// Gathers every source for one song, decides with the shared rules, and fills
// only fields that are still empty — nothing someone has set is overwritten.
// searchFirstLine is off unless asked for: at ~13¢ a song it runs as a separate
// pass over songs still missing a first line, not on every add.
export async function enrichSong(
  admin: SupabaseClient,
  songId: string,
  opts: { spotifyReleaseYear?: number | null; dryRun?: boolean; searchFirstLine?: boolean } = {},
) {
  const { data: song, error } = await admin
    .from("songs")
    .select(
      "id, title, text_id, tune_id, display_artist, year_written, tonality, meter, vibe, first_line, hook, notes, genius_url, add_hints, song_composers(people(name)), song_lyricists(people(name)), song_tags(context, tags(type, name)), song_productions(productions(name)), song_alternate_titles(title), song_sources(id), song_recording_artists(artist_id, year, position, artists(name))"
    )
    .eq("id", songId)
    .single();
  if (error || !song) throw error ?? new Error(`song ${songId} not found`);

  const s = song as any;
  const primary = [...(s.song_recording_artists ?? [])].sort((a: any, b: any) => (a.position ?? 99) - (b.position ?? 99))[0];
  const artist: string | null = primary?.artists?.name ?? s.display_artist ?? null;
  const writers = [...(s.song_composers ?? []), ...(s.song_lyricists ?? [])]
    .map((r: any) => r.people?.name as string | undefined)
    .filter((n, i, all): n is string => !!n && all.indexOf(n) === i);
  // Added as another tune of a text we hold: the models only know the usual
  // tune, so nothing about the melody (who wrote it, its key, meter or feel,
  // other recordings of it) is asked; the text's own page carries the words' facts.
  const otherTune = s.add_hints?.other_tune === true;
  // Added from a tune's page as other words sung to it: the music is the
  // tune's (credited when it was added), so only who wrote the words is kept.
  const otherWords = s.add_hints?.other_words === true;
  const wanted: Field[] = [];
  if (!s.year_written && !otherTune) wanted.push("year_written");
  if (primary && !primary.year) wanted.push("recording_year");
  if (otherWords ? !(s.song_lyricists ?? []).length : !writers.length && !otherTune) wanted.push("composers", "lyricists");
  if (!s.tonality && !otherTune && !otherWords) wanted.push("tonality");
  if (!s.meter && !otherTune && !otherWords) wanted.push("meter");
  if (!s.vibe && !otherTune) wanted.push("vibe");
  const hasTag = (type: TagType) => (s.song_tags ?? []).some((t: any) => t.tags?.type === type && t.context === "general");
  if (!hasTag("genre")) wanted.push("genres");
  if (!hasTag("theme")) wanted.push("themes");
  if (!hasTag("language")) wanted.push("languages");
  if (!hasTag("culture")) wanted.push("cultures");
  if (!hasTag("form")) wanted.push("forms");
  if (!hasTag("occasion")) wanted.push("occasions");
  if (!hasTag("community")) wanted.push("communities");
  if (!s.first_line) wanted.push("first_line");
  if (!s.hook) wanted.push("hook");
  if (!s.notes && !otherTune) wanted.push("notes");
  if (!(s.song_productions ?? []).length) wanted.push("productions");
  if (!(s.song_alternate_titles ?? []).length) wanted.push("alternate_titles");
  if (!(s.song_sources ?? []).length) wanted.push("scripture");
  if (!wanted.length) return { songId, decision: {} as EnrichmentDecision, usage: [] as ModelUsage[] };

  if (!opts.dryRun) await admin.from("songs").update({ enrichment_started_at: new Date().toISOString() }).eq("id", songId);
  try {
    const filled = await fillSong(admin, songId, s, primary, artist, writers, wanted, opts);
    if (otherTune && !(s.song_composers ?? []).length && !opts.dryRun)
      await addTypedComposers(admin, songId, s.title, artist, hintWriters(s.add_hints)).catch((e) =>
        console.error("[song-enrichment] checking the typed composer failed:", e instanceof Error ? e.message : e));
    // A song with a recording gets its iconic others; one without gets the
    // recordings people know it from. Not words on another tune: theirs are
    // likely sung to the usual one.
    const [landmarks, first] = otherTune || otherWords
      ? [{ added: [] as LandmarkResult[], usage: [] as ModelUsage[] }, { added: [] as FirstRecordingResult[], usage: [] as ModelUsage[] }]
      : primary
      ? [await addLandmarkRecordings(admin, songId, opts).catch((e) => {
          console.error("[song-enrichment] landmark recordings failed:", e instanceof Error ? e.message : e);
          return { added: [] as LandmarkResult[], usage: [] as ModelUsage[] };
        }), { added: [] as FirstRecordingResult[], usage: [] as ModelUsage[] }]
      : [{ added: [] as LandmarkResult[], usage: [] as ModelUsage[] }, await addFirstRecordings(admin, songId, opts).catch((e) => {
          console.error("[song-enrichment] first recordings failed:", e instanceof Error ? e.message : e);
          return { added: [] as FirstRecordingResult[], usage: [] as ModelUsage[] };
        })];
    const usage = [...filled.usage, ...landmarks.usage, ...first.usage];
    if (!opts.dryRun) await recordEnrichmentUsage(admin, songId, "fill", usage, filled.checks);
    return { ...filled, usage, landmarks: landmarks.added, firstRecordings: first.added };
  } finally {
    if (!opts.dryRun) await admin.from("songs").update({ enrichment_finished_at: new Date().toISOString() }).eq("id", songId);
  }
}

// What the fill would set for a song, from its context alone: gathers the
// sources and decides with the shared rules, writing nothing. The fill saves
// it; the enrichment test (scripts/enrichment-eval.ts) scores it.
export async function decideSong(
  context: SongContext,
  opts: { spotifyReleaseYear?: number | null; links?: boolean; linksTune: boolean; genres?: string[]; searchFirstLine?: boolean },
) {
  // A kind's fields the song can't have aren't asked or filled (kindFields).
  context = { ...context, wanted: kindFields(enrichmentKind(context.addHints), context.wanted) };
  const { wanted } = context;
  const { sources, wikipedia, geniusUrl, checks, usage } = await gatherSources(context, { spotifyReleaseYear: opts.spotifyReleaseYear, links: opts.links });
  if (opts.linksTune) await askTune(sources, usage);
  const decided = decideFromSources(context, sources, wikipedia, opts);
  const { decision } = decided;
  let firstLineSource: string | null = null;
  if (opts.searchFirstLine && wanted.includes("first_line") && !decision.first_line) {
    const found = await timed("Web search", 180_000, checks, () => searchFirstLine(context, usage));
    if (found) {
      decision.first_line = found.first_line;
      firstLineSource = found.url;
    }
  }
  return { ...decided, geniusUrl, usage, checks, firstLineSource, sources, wikipedia, wanted };
}

// The decision from sources already gathered, asking nothing. The enrichment
// test keeps each song's sources so it can decide again for free after a rule changes.
export function decideFromSources(
  context: Pick<SongContext, "title" | "wanted">,
  sources: EnrichmentSources,
  wikipedia: GatheredSources["wikipedia"],
  opts: { linksTune: boolean; genres?: string[] },
) {
  const { wanted } = context;
  const decision = { ...decideEnrichment(sources), ...decideListedFacts(sources, wikipedia) };
  const hymn = opts.linksTune ? matchedHymn(sources) : null;
  const tune = hymn ? chosenHymnTune(sources) : null;
  if (wanted.includes("tonality") && !decision.tonality && tonalityFromKey(tune?.key)) decision.tonality = tonalityFromKey(tune?.key)!;
  const title = properSongTitle(context.title, [matchedHymn(sources)?.title, wikipedia?.title]);
  const notes = wanted.includes("notes") ? decideNotes(sources, wikipedia) : null;
  if (decision.forms)
    decision.forms = withoutMisfitForms(decision.forms, [...(opts.genres ?? []), ...(wanted.includes("genres") ? decision.genres ?? [] : [])]);
  return { decision, notes, hymn, tune, title };
}

async function fillSong(
  admin: SupabaseClient,
  songId: string,
  s: any,
  primary: any,
  artist: string | null,
  writers: string[],
  wanted: Field[],
  opts: { spotifyReleaseYear?: number | null; dryRun?: boolean; searchFirstLine?: boolean },
) {
  const context: SongContext = {
    title: s.title,
    artist,
    production: (s.song_productions ?? []).map((p: any) => p.productions?.name).filter(Boolean).join(", ") || null,
    wanted,
    artists: [...(s.song_recording_artists ?? [])]
      .sort((a: any, b: any) => (a.position ?? 99) - (b.position ?? 99))
      .map((r: any) => r.artists?.name)
      .filter(Boolean),
    writers,
    alternateTitles: (s.song_alternate_titles ?? []).map((t: any) => t.title),
    firstLine: s.first_line ?? null,
    addHints: s.add_hints ?? null,
    traditional: writers.some((w) => /^traditional$/i.test(w)),
    tags: (s.song_tags ?? []).map((t: any) => t.tags?.name).filter(Boolean),
  };
  const { decision, notes, geniusUrl, usage, checks, firstLineSource, hymn, tune, title, sources, wikipedia } = await decideSong(context, {
    spotifyReleaseYear: opts.spotifyReleaseYear,
    links: !s.genius_url,
    linksTune: !s.text_id && !s.tune_id,
    genres: (s.song_tags ?? []).filter((t: any) => t.tags?.type === "genre").map((t: any) => t.tags.name as string),
    searchFirstLine: opts.searchFirstLine,
  });
  const sefaria = await prayerFacts(s, decision, sources, wikipedia?.notes ?? null, wanted, checks);
  if (opts.dryRun) return { songId, decision, notes, geniusUrl, usage, checks, firstLineSource, sefaria };

  const scalar: Record<string, unknown> = {};
  for (const f of ["year_written", "tonality", "meter", "vibe", "first_line", "hook"] as const)
    if (decision[f] !== undefined && wanted.includes(f)) scalar[f] = decision[f];
  if (notes) Object.assign(scalar, { notes: notes.notes, notes_source: notes.source });
  if (geniusUrl && !s.genius_url) scalar.genius_url = geniusUrl;
  if (title !== s.title) scalar.title = title;
  if (Object.keys(scalar).length) await admin.from("songs").update({ ...scalar, updated_at: new Date().toISOString() }).eq("id", songId);

  if (decision.recording_year && primary && !primary.year)
    await admin.from("song_recording_artists").update({ year: decision.recording_year }).eq("song_id", songId).eq("artist_id", primary.artist_id);

  if ((decision.composers || decision.lyricists) && wanted.includes("composers")) {
    const c = decision.composers && s.add_hints?.other_words !== true ? await idsFor(admin, "people", decision.composers) : [];
    const l = decision.lyricists ? await idsFor(admin, "people", decision.lyricists) : [];
    if (c.length) await admin.from("song_composers").insert(c.map((person_id) => ({ song_id: songId, person_id })));
    if (l.length) await admin.from("song_lyricists").insert(l.map((person_id) => ({ song_id: songId, person_id })));
  }
  const tagFields = [["genres", "genre"], ["themes", "theme"], ["cultures", "culture"], ["languages", "language"],
    ["forms", "form"], ["occasions", "occasion"], ["communities", "community"]] as const;
  // Faith/Spirituality add nothing to a song already known as religious.
  const existing = (type: string) => (s.song_tags ?? []).filter((t: any) => t.tags?.type === type).map((t: any) => t.tags.name as string);
  const religion = {
    communities: [...existing("community"), ...(wanted.includes("communities") ? decision.communities ?? [] : [])],
    forms: [...existing("form"), ...(wanted.includes("forms") ? decision.forms ?? [] : [])],
    genres: [...existing("genre"), ...(wanted.includes("genres") ? decision.genres ?? [] : [])],
  };
  if (decision.themes) decision.themes = withoutGenericFaithThemes(decision.themes, religion);
  if (wanted.includes("genres")) {
    const genres = fallbackGenres(religion.genres, religion.communities);
    if (genres !== religion.genres) decision.genres = genres;
  }
  for (const [field, type] of tagFields) {
    const names = decision[field];
    if (!names?.length || !wanted.includes(field)) continue;
    const ids = await tagIds(admin, type, names);
    if (ids.length) await admin.from("song_tags").upsert(ids.map((tag_id) => ({ song_id: songId, tag_id, context: "general" })), { ignoreDuplicates: true });
  }
  if (decision.productions && wanted.includes("productions")) {
    for (const name of decision.productions) {
      const { data: found } = await admin.from("productions").select("id").ilike("name", name).limit(1).maybeSingle();
      const id = found?.id ?? (await admin.from("productions").insert({ name, year: null }).select("id").single()).data?.id;
      if (id) await admin.from("song_productions").insert({ song_id: songId, production_id: id });
    }
  }
  if (decision.alternate_titles && wanted.includes("alternate_titles")) {
    const titles = decision.alternate_titles.filter((t, i, all) => norm(t) !== norm(s.title) && all.findIndex((x) => norm(x) === norm(t)) === i);
    if (titles.length) await admin.from("song_alternate_titles").insert(titles.map((title) => ({ song_id: songId, title })));
  }
  if (sefaria?.hebrewTitle && !(s.song_alternate_titles ?? []).some((t: any) => hasHebrewScript(t.title)))
    await admin.from("song_alternate_titles").upsert({ song_id: songId, title: sefaria.hebrewTitle }, { onConflict: "song_id,title", ignoreDuplicates: true });
  if (sefaria?.sources.length && !(s.song_sources ?? []).length)
    await admin.from("song_sources").insert(sefaria.sources.map((source) => ({ song_id: songId, ...source })));
  if (hymn && tune && usesTuneNames(religion.communities)) await linkTextAndTune(admin, songId, hymn, tune).catch((e) => console.error("[song-enrichment] couldn't link the text and tune:", e instanceof Error ? e.message : e));
  return { songId, decision, notes, geniusUrl, usage, checks, firstLineSource, sefaria };
}

// Another tune's composer is never asked of the models, who'd name the usual
// tune's. Whoever the person adding it said wrote the music is saved once
// MusicBrainz or the National Library of Israel credits them with it.
async function addTypedComposers(admin: SupabaseClient, songId: string, title: string, artist: string | null, typed: string[]) {
  if (!typed.length) return;
  const agree = (composers: string[] | undefined) => typed.every((n) => (composers ?? []).some((c) => samePerson(n, c) || sameComposer(n, c)));
  const mb = await lookUpMusicBrainz(title, artist || typed[0]).catch(() => null);
  if (!agree(mb?.composers) && !agree((await lookUpNli(title, typed).catch(() => null))?.composers)) return;
  const people = await idsFor(admin, "people", typed);
  if (people.length) await admin.from("song_composers").insert(people.map((person_id) => ({ song_id: songId, person_id })));
}

// A song's sources from Sefaria. A Hebrew or Aramaic prayer (or a song added
// from a faith community) is looked up by title for where in the service it is
// said and its Hebrew title. Any song a model or the notes say quotes a verse
// gets that verse once its text confirms it (confirmedVerse).
async function prayerFacts(s: any, decision: EnrichmentDecision, sources: EnrichmentSources, wikipediaNotes: string | null, wanted: Field[], checks: SourceCheck[]) {
  const languages = [
    ...(s.song_tags ?? []).filter((t: any) => t.tags?.type === "language").map((t: any) => t.tags.name as string),
    ...(wanted.includes("languages") ? decision.languages ?? [] : []),
  ];
  const liturgical = hintKinds(s.add_hints).includes("community") || languages.some((l) => l === "Hebrew" || l === "Aramaic");
  const titles: string[] = [s.title, ...(s.song_alternate_titles ?? []).map((t: any) => t.title)];
  if (titles.some(hasHebrewScript) && (s.song_sources ?? []).length) return null;
  const sure = (f: ModelField<string> | undefined) => (f?.v && f.c !== "low" ? f.v : null);
  const candidates = !wanted.includes("scripture") ? [] : verseCandidates({
    gptScripture: sure(sources.gpt?.scripture), claudeScripture: sure(sources.claude?.scripture),
    claudeNotes: sure(sources.claude?.notes), wikipediaNotes, savedNotes: s.notes,
  });
  if (!liturgical && !candidates.length) return null;
  const lines = [decision.first_line ?? s.first_line, ...titles.filter((t) => !hasHebrewScript(t))].filter(Boolean);
  return timed("Sefaria", 30_000, checks, async () => {
    const found = liturgical ? await lookUpSefaria(titles.filter((t) => !hasHebrewScript(t))) : null;
    const liturgy = found?.citation ? { corpus: "liturgy", citation: found.citation, relation: "quoted" } : null;
    const verse = await confirmedVerse(candidates, lines);
    return { hebrewTitle: found?.hebrewTitle ?? null, sources: [verse, liturgy].filter((x) => x !== null) };
  });
}

// A verse a model or the notes name, once its Hebrew or an English translation holds the song's words.
async function confirmedVerse(candidates: VerseCandidate[], lines: string[]) {
  const quoted = (p: ParsedPassage) =>
    ({ corpus: "tanakh", book: p.book, chapter_start: p.chapter_start, verse_start: p.verse_start, chapter_end: p.chapter_end, verse_end: p.verse_end, relation: "quoted" });
  const readings = candidates.flatMap((c) => c.readings);
  for (const ref of [...new Set(readings.map(sefariaPassageRef))].slice(0, 4)) {
    if ((await sefariaVerseHolds(ref, lines)) || (await sefariaEnglishHolds(ref, lines)))
      return quoted(readings.find((r) => sefariaPassageRef(r) === ref)!);
  }
  return null;
}

// The hymnals' text and the tune it is sung to, found in the catalogue or
// added to it. The tune's culture is where the music comes from.
async function linkTextAndTune(admin: SupabaseClient, songId: string, hymn: HymnaryText, tune: HymnaryTune) {
  const credits = hymnTuneCredits(tune);
  const textId = await textIdFor(admin, hymn);
  const tuneId = await tuneIdFor(admin, hymnTuneName(tune.name), tune.meter ?? null, credits);
  const { data: taken } = await admin.from("songs").select("id").eq("text_id", textId).eq("tune_id", tuneId).neq("id", songId).limit(1).maybeSingle();
  if (taken) return console.warn(`[song-enrichment] ${songId}: song ${taken.id} already pairs that text and tune`);
  const { error } = await admin.from("songs").update({ text_id: textId, tune_id: tuneId }).eq("id", songId);
  if (error) throw error;
  for (const tag_id of await tagIds(admin, "culture", credits.cultures)) {
    await admin.from("song_tags").delete().eq("song_id", songId).eq("tag_id", tag_id).eq("context", "general");
    await admin.from("song_tags").upsert({ song_id: songId, tag_id, context: "music" }, { ignoreDuplicates: true });
  }
}

async function textIdFor(admin: SupabaseClient, hymn: HymnaryText): Promise<string> {
  const { data: same } = await admin.from("texts").select("id, text_credits(people(name))").ilike("title", hymn.title);
  const found = (same ?? []).find((t: any) =>
    !hymn.authors.length || (t.text_credits ?? []).some((c: any) => hymn.authors.some((a) => samePerson(a, c.people?.name ?? ""))));
  if (found) return found.id;
  const { data, error } = await admin.from("texts")
    .insert({ title: hymn.title, slug: "x", kind: "hymn", first_line: trimTrailing(hymn.firstLine.trim()) }).select("id").single();
  if (error || !data) throw error ?? new Error("couldn't add the text");
  const authors = await idsFor(admin, "people", hymn.authors);
  if (authors.length) await admin.from("text_credits").insert(authors.map((person_id) => ({ text_id: data.id, person_id, role: "author" })));
  return data.id;
}

async function tuneIdFor(admin: SupabaseClient, name: string, meter: string | null, credits: ReturnType<typeof hymnTuneCredits>): Promise<string> {
  const { data: found } = await admin.from("tunes").select("id").ilike("name", name).limit(1).maybeSingle();
  if (found) return found.id;
  const { data, error } = await admin.from("tunes").insert({ name, slug: "x", meter }).select("id").single();
  if (error || !data) throw error ?? new Error("couldn't add the tune");
  const rows = [
    ...(await idsFor(admin, "people", credits.composers)).map((person_id) => ({ tune_id: data.id, person_id, role: "composer" })),
    ...(await idsFor(admin, "people", credits.arrangers)).map((person_id) => ({ tune_id: data.id, person_id, role: "arranger" })),
  ];
  if (rows.length) await admin.from("tune_credits").insert(rows);
  const cultures = await tagIds(admin, "culture", credits.cultures);
  if (cultures.length) await admin.from("tune_tags").insert(cultures.map((tag_id) => ({ tune_id: data.id, tag_id })));
  return data.id;
}

// Once Hymnary has matched the song's text, each model says which of the
// text's printed tunes it's usually sung to. Two models naming the same one
// link it in the fill and pre-tick it in the review (chosenHymnTune).
async function askTune(sources: EnrichmentSources, usage: ModelUsage[]) {
  const tunes = (matchedHymn(sources)?.tunes ?? []).map((t) => t.name).filter((n) => !n.startsWith("[")).slice(0, 12);
  // A text printed to one tune needs no choosing (chosenHymnTune).
  if (tunes.length < 2) return;
  const p = {
    system: "You are a careful hymnologist. Accuracy matters more than coverage: answer \"\" when you don't know.",
    user: `Hymnals print the words of "${sources.title}" to these tunes: ${tunes.join(", ")}.
Which one is it usually sung to in English-speaking churches today? Return JSON: {"tune": {"v": "<one of those names exactly, or \"\">", "c": "high" | "medium" | "low"}}`,
  };
  const schema = {
    type: "object", additionalProperties: false, required: ["tune"],
    properties: { tune: { type: "object", additionalProperties: false, required: ["v", "c"],
      properties: { v: { type: "string", enum: [...tunes, ""] }, c: { type: "string", enum: ["high", "medium", "low"] } } } },
  };
  const [g, c] = await Promise.all([
    timed("GPT tune", 60_000, [], () => askGptJson<ModelField<string>>(p, "tune", "tune", usage)),
    timed("Claude tune", 60_000, [], () => askClaudeJson<ModelField<string>>(p, schema, "tune", 2000, "tune", usage)),
  ]);
  const answer = (a: ModelField<string> | null) => (a?.v ? a : null);
  if (sources.gpt && answer(g)) sources.gpt.tune = answer(g);
  if (sources.claude && answer(c)) sources.claude.tune = answer(c);
}

// Review mode for the song editor: asks every source about every field, saves
// nothing, and returns suggestions a person ticks before they're applied.
export async function proposeEnrichment(admin: SupabaseClient, songId: string) {
  const { data: song, error } = await admin
    .from("songs")
    .select("title, display_artist, add_hints, song_alternate_titles(title), song_productions(productions(name)), song_recording_artists(position, artists(name)), song_composers(people(name)), song_lyricists(people(name)), song_tags(context, tags(type, name))")
    .eq("id", songId)
    .single();
  if (error || !song) throw error ?? new Error(`song ${songId} not found`);

  const s = song as any;
  const primary = [...(s.song_recording_artists ?? [])].sort((a: any, b: any) => (a.position ?? 99) - (b.position ?? 99))[0];
  const context: SongContext = {
    title: s.title,
    artist: primary?.artists?.name ?? s.display_artist ?? null,
    artists: [...(s.song_recording_artists ?? [])]
      .sort((a: any, b: any) => (a.position ?? 99) - (b.position ?? 99))
      .map((r: any) => r.artists?.name)
      .filter(Boolean),
    production: (s.song_productions ?? []).map((p: any) => p.productions?.name).filter(Boolean).join(", ") || null,
    wanted: ALL_FIELDS.filter((f) => f !== "scripture"),
    alternateTitles: (s.song_alternate_titles ?? []).map((t: any) => t.title),
    addHints: s.add_hints ?? null,
  };
  // The review asks the models about the credits afresh, so the song's current
  // writers only go to the Genius lookup, never into the prompt.
  const geniusWriters = [...(s.song_composers ?? []), ...(s.song_lyricists ?? [])].map((r: any) => r.people?.name).filter(Boolean);
  context.traditional = geniusWriters.some((w: string) => /^traditional$/i.test(w));
  const [gathered, landmarks] = await Promise.all([
    gatherSources(context, { links: true, geniusWriters, kind: "general" }),
    addLandmarkRecordings(admin, songId, { dryRun: true }).catch(() => ({ added: [] as LandmarkResult[], usage: [] as ModelUsage[] })),
  ]);
  await askTune(gathered.sources, gathered.usage);
  const tagged = (type: TagType) => (s.song_tags ?? []).filter((t: any) => t.tags?.type === type && t.context === "general").map((t: any) => t.tags.name as string);
  const review = reviewEnrichment(gathered.sources, landmarks.added, {
    wikipedia: gathered.wikipedia,
    geniusUrl: gathered.geniusUrl,
    existing: { communities: tagged("community"), forms: tagged("form"), genres: tagged("genre") },
  });
  const existingTitles = new Set([s.title, ...(s.song_alternate_titles ?? []).map((t: any) => t.title)].map(norm));
  review.suggestions.alternate_titles = review.suggestions.alternate_titles.filter((t) => !existingTitles.has(norm(t)));
  return {
    ...review,
    checks: gathered.checks,
    wikipedia: gathered.wikipedia ? { title: gathered.wikipedia.title, url: gathered.wikipedia.url } : null,
    usage: [...gathered.usage, ...landmarks.usage],
  };
}

// Runs a review and stores it on the song for the editor to pick up. The
// requested-at stamp lets the editor ignore an older run that finishes late.
export async function runEnrichmentReview(admin: SupabaseClient, songId: string, requestedAt: string) {
  let proposal: Record<string, unknown>;
  try {
    const { usage, ...review } = await proposeEnrichment(admin, songId);
    console.log(`[enrich-review] ${songId}: usage ${JSON.stringify(usage)}`);
    await recordEnrichmentUsage(admin, songId, "review", usage, review.checks);
    proposal = { requested_at: requestedAt, finished_at: new Date().toISOString(), ...review };
  } catch (e) {
    console.error(`[enrich-review] ${songId} failed: ${e instanceof Error ? e.message : String(e)}`);
    proposal = { requested_at: requestedAt, finished_at: new Date().toISOString(), error: true };
  }
  await admin.from("songs").update({ enrichment_proposal: proposal }).eq("id", songId).eq("enrichment_proposal->>requested_at", requestedAt);
}
