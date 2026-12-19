import Anthropic from "@anthropic-ai/sdk";
import {
  confirmsGeniusSong,
  hymnaryTextsFor,
  hymnaryTunes,
  matchesGeniusHit,
  sameGeniusTitle,
  type GeniusSong,
  matchesWikipediaArticle,
  parseCsvRecords,
  verifiedFirstLine,
  nliComposers,
  sefariaCandidates,
  sefariaFacts,
  verseEnglishHoldsWords,
  verseHoldsWords,
  wikidataFacts,
  WIKIDATA_SONG_TYPES,
  type SefariaFacts,
  type SefariaText,
  type WikidataFacts,
  type WikidataItem,
  type HymnaryText,
  type HymnaryTune,
  type ModelAnswer,
  type WikipediaFacts, type SongAddHints } from "@singjam/core";
import { askClaudeJson, type ModelUsage } from "@/lib/enrichmentModels";

// The outside sources enrichment consults besides the two models: MusicBrainz,
// LRCLIB lyrics, Wikipedia, Wikidata, Sefaria, the National Library of Israel,
// Genius, Hymnary.org and a web search for first lines.

export const USER_AGENT = "SingJam/1.0 ( https://singjam.org )";
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const norm = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[’'‘`]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");

// The tune is asked on its own (askTune): one more field makes Claude's schema too large.
export type Field = Exclude<keyof ModelAnswer, "tune">;
export type SongContext = {
  title: string;
  artist: string | null;
  production: string | null;
  wanted: Field[];
  artists?: string[];
  writers?: string[];
  alternateTitles?: string[];
  firstLine?: string | null;
  // What the person adding it told us (songs.add_hints).
  addHints?: SongAddHints | null;
  // Credited to Traditional: the recording artist is one version, not the song.
  traditional?: boolean;
  // Tag names the song already has (any type).
  tags?: string[];
};

export async function musicbrainz(path: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://musicbrainz.org/ws/2/${path}`, { headers: { "User-Agent": USER_AGENT } }).catch(() => null);
    await sleep(1100);
    if (!res) continue;
    if (res.status === 503 || res.status === 429) continue;
    return res.ok ? res.json() : null;
  }
  return null;
}

// Earliest release among the artist's own albums, singles and EPs — compilations,
// live albums and soundtracks carry reissue dates and are skipped.
export async function lookUpMusicBrainz(title: string, artist: string) {
  const q = `recording:"${title.replace(/"/g, "")}" AND artist:"${artist.replace(/"/g, "")}"`;
  const json = await musicbrainz(`recording?fmt=json&limit=100&query=${encodeURIComponent(q)}`);
  const recordings = ((json?.recordings ?? []) as any[]).filter(
    (r) =>
      norm(r.title) === norm(title) &&
      norm((r["artist-credit"] ?? []).map((c: any) => c.name + (c.joinphrase ?? "")).join("")).includes(norm(artist)) &&
      !/\b(live|demo|remix|instrumental|karaoke)\b/i.test(`${r.disambiguation ?? ""} ${r.title}`)
  );
  const years: number[] = [];
  for (const r of recordings)
    for (const rel of r.releases ?? []) {
      const rg = rel["release-group"] ?? {};
      const y = parseInt((rel.date ?? "").slice(0, 4));
      if (["Album", "Single", "EP"].includes(rg["primary-type"]) && !(rg["secondary-types"] ?? []).length && y >= 1890) years.push(y);
    }

  const composers = new Set<string>(), lyricists = new Set<string>();
  for (const r of recordings.slice(0, 3)) {
    const withWorks = await musicbrainz(`recording/${r.id}?fmt=json&inc=work-rels`);
    const work = (withWorks?.relations ?? []).find((rel: any) => rel.work && norm(rel.work.title) === norm(title))?.work;
    if (!work) continue;
    const credits = await musicbrainz(`work/${work.id}?fmt=json&inc=artist-rels`);
    for (const rel of credits?.relations ?? []) {
      // A band credited as a whole ("Eve 6") isn't a writer we can name, and
      // MusicBrainz spells its special artists in brackets ("[traditional]").
      if (!rel.artist || rel.artist.type === "Group") continue;
      const name = rel.artist.name === "[traditional]" ? "Traditional" : rel.artist.name;
      if (name.startsWith("[")) continue;
      if (rel.type === "composer" || rel.type === "writer") composers.add(name);
      if (rel.type === "lyricist" || rel.type === "writer") lyricists.add(name);
    }
    break;
  }
  return { recordingYear: years.length ? Math.min(...years) : null, composers: [...composers], lyricists: [...lyricists] };
}

export async function lookUpLyrics(title: string, artist: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://lrclib.net/api/search?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}`,
      { headers: { "User-Agent": USER_AGENT } }
    );
    if (!res.ok) return null;
    const hit = ((await res.json()) as any[]).find(
      (x) => x.plainLyrics && !x.instrumental && norm(x.trackName) === norm(title) && norm(x.artistName) === norm(artist)
    );
    return hit?.plainLyrics ?? null;
  } catch {
    return null;
  }
}

// ---- Wikipedia and Genius ----

const WIKI = "https://en.wikipedia.org";

// The song's article, if one can be found that is really about this song.
export async function lookUpWikipedia(title: string, artist: string | null) {
  const q = `${title} ${artist ?? ""} song`.trim();
  const search = await fetch(`${WIKI}/w/api.php?action=query&list=search&srlimit=5&format=json&srsearch=${encodeURIComponent(q)}`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!search.ok) return null;
  const hits: { title: string }[] = (await search.json()).query?.search ?? [];
  for (const hit of hits) {
    const res = await fetch(`${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!res.ok) continue;
    const page = await res.json();
    const candidate = { title: page.title ?? hit.title, type: page.type ?? "", description: page.description ?? null, extract: page.extract ?? "" };
    if (matchesWikipediaArticle({ title, artist }, candidate))
      return { ...candidate, url: page.content_urls?.desktop?.page ?? `${WIKI}/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}` };
  }
  return null;
}

const WIKI_FACTS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["notes", "productions", "alternate_titles"],
  properties: {
    notes: { type: ["string", "null"] },
    productions: { type: "array", items: { type: "string" } },
    alternate_titles: { type: "array", items: { type: "string" } },
  },
};

// Pulls facts out of the article text (Wikipedia is CC BY-SA, so notes are
// written fresh, never copied). Kept apart from the two research calls so the
// models' agreement elsewhere stays independent of the article.
export async function extractWikipediaFacts(title: string, extract: string, usage: ModelUsage[]): Promise<WikipediaFacts | null> {
  return askClaudeJson<WikipediaFacts>({
    system: "You extract facts from a Wikipedia excerpt. Use only what the excerpt states; never add facts from memory.",
    user: `Song: "${title}"\n\nWikipedia excerpt:\n${extract}\n\nReturn JSON with:
- notes: two or three sentences, in your own words (do not copy phrasing), on the song's origin and history that a musician would find useful. Null if the excerpt has nothing useful.
- productions: the film, musical or TV show the excerpt says the song was written for or first introduced in. Not productions that later used an existing song or recording. Empty if none.
- alternate_titles: other titles the excerpt says the song is known by, excluding "${title}". Empty if none.`,
  }, WIKI_FACTS_SCHEMA, null, 4000, "wikipedia facts", usage);
}

async function genius(path: string, token: string): Promise<any | null> {
  const res = await fetch(`https://api.genius.com/${path}`, { headers: { Authorization: `Bearer ${token}` } });
  return res.ok ? (await res.json()).response ?? null : null;
}

// Genius search does badly with bracketed subtitles, so it gets the bare title:
// once with each recording artist, then alone. A title-only hit by another act
// is checked against its Genius song page (writers, "cover of") before use.
export async function lookUpGenius(song: GeniusSong): Promise<string | null> {
  const token = process.env.GENIUS_ACCESS_TOKEN;
  if (!token) return null;
  const bare = song.title.replace(/\s*\([^)]*\)/g, "").trim() || song.title;
  const hitsFor = async (q: string): Promise<any[]> =>
    ((await genius(`search?q=${encodeURIComponent(q)}`, token))?.hits ?? []).map((h: any) => h.result).filter(Boolean);
  const asHit = (r: any) => ({ title: r.title ?? "", artist: r.primary_artist?.name ?? "" });

  for (const artist of song.artists.slice(0, 4)) {
    const hit = (await hitsFor(`${bare} ${artist}`)).find((r) => matchesGeniusHit(song, asHit(r)));
    if (hit?.url) return hit.url;
  }
  if (!song.artists.length && !song.writers.length) return null;

  const titled = (await hitsFor(bare)).filter((r) => r.url && sameGeniusTitle(song, asHit(r)));
  const direct = titled.find((r) => matchesGeniusHit(song, asHit(r)));
  if (direct) return direct.url;
  for (const r of titled.slice(0, 3)) {
    const page = (await genius(`songs/${r.id}`, token))?.song;
    if (!page) continue;
    const details = {
      ...asHit(r),
      writers: (page.writer_artists ?? []).map((w: any) => w.name ?? ""),
      coverOf: (page.song_relationships ?? [])
        .filter((rel: any) => rel.relationship_type === "cover_of")
        .flatMap((rel: any) => (rel.songs ?? []).map((s: any) => s.primary_artist?.name ?? "")),
    };
    if (confirmsGeniusSong(song, details)) return r.url;
  }
  return null;
}

// ---- Wikidata (CC0: writers, dates, languages and genres of songs it has) ----

async function wikidata(params: Record<string, string>): Promise<any | null> {
  const res = await fetch(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: "json", ...params })}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  return res.json();
}

// Items titled like the song, read with their writers', languages' and genres'
// names; wikidataFacts keeps the ones that are this song.
export async function lookUpWikidata(title: string, artists: string[]): Promise<WikidataFacts | null> {
  const ids: string[] = ((await wikidata({ action: "wbsearchentities", search: title, language: "en", type: "item", limit: "10" })).search ?? []).map((h: any) => h.id);
  if (!ids.length) return null;
  const entities = Object.values((await wikidata({ action: "wbgetentities", ids: ids.join("|"), props: "labels|aliases|claims", languages: "en|mul" })).entities ?? {}) as any[];
  const refs = (e: any, p: string): string[] => (e.claims?.[p] ?? []).map((c: any) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
  const years = (e: any, p: string): number[] =>
    (e.claims?.[p] ?? []).map((c: any) => parseInt((c.mainsnak?.datavalue?.value?.time ?? "").slice(1, 5))).filter((y: number) => y > 0);
  const songs = entities.filter((e) => refs(e, "P31").some((t) => WIKIDATA_SONG_TYPES.includes(t)));
  const PROPS = ["P175", "P86", "P676", "P407", "P136"];
  const wanted = [...new Set(songs.flatMap((e) => PROPS.flatMap((p) => refs(e, p))))];
  const names: Record<string, string> = {};
  for (let i = 0; i < wanted.length; i += 50) {
    const found = (await wikidata({ action: "wbgetentities", ids: wanted.slice(i, i + 50).join("|"), props: "labels", languages: "en|mul" })).entities ?? {};
    for (const [id, e] of Object.entries<any>(found)) names[id] = e.labels?.en?.value ?? e.labels?.mul?.value ?? id;
  }
  const named = (e: any, p: string) => refs(e, p).map((id) => names[id] ?? id);
  const items: WikidataItem[] = songs.map((e) => ({
    id: e.id,
    names: [e.labels?.en?.value, e.labels?.mul?.value, ...(e.aliases?.en ?? []).map((a: any) => a.value)].filter(Boolean),
    types: refs(e, "P31"),
    performers: named(e, "P175"),
    composers: named(e, "P86"),
    lyricists: named(e, "P676"),
    inception: years(e, "P571"),
    published: years(e, "P577"),
    languages: named(e, "P407"),
    genres: named(e, "P136"),
  }));
  return wikidataFacts(items, { title, artists });
}

// ---- Sefaria (the siddur and piyutim: Hebrew titles and where a prayer is said) ----

async function sefaria(path: string): Promise<any> {
  const res = await fetch(`https://www.sefaria.org/api/${path}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Sefaria ${res.status}`);
  return res.json();
}

// The prayer or piyut named like the song, read from up to three of Sefaria's
// places for it; sefariaFacts keeps the liturgy ones.
export async function lookUpSefaria(titles: string[]): Promise<SefariaFacts | null> {
  const refs: string[] = [];
  for (const title of titles.slice(0, 3)) {
    const found = await sefaria(`name/${encodeURIComponent(title)}?limit=15`);
    for (const c of found.completion_objects ?? []) if (c.type === "ref" && typeof c.title === "string") refs.push(c.title);
  }
  const texts: SefariaText[] = [];
  for (const ref of sefariaCandidates(titles, refs).slice(0, 3)) {
    const t = await sefaria(`v3/texts/${encodeURIComponent(ref.replace(/ /g, "_"))}?version=hebrew`).catch(() => null);
    if (t?.ref && t.heRef) texts.push({ ref: t.ref, heRef: t.heRef, categories: t.categories ?? [] });
  }
  return sefariaFacts(texts);
}

// Whether Sefaria's Hebrew of a passage ("Psalms 133:1") holds the song's words.
export async function sefariaVerseHolds(ref: string, words: string[]): Promise<boolean> {
  const t = await sefaria(`v3/texts/${encodeURIComponent(ref.replace(/ /g, "_"))}?version=hebrew`).catch(() => null);
  const text = (t?.versions ?? []).find((v: any) => v.language === "he")?.text;
  const hebrew = [text].flat(Infinity).filter((x): x is string => typeof x === "string").join(" ");
  return !!hebrew && verseHoldsWords(hebrew, words);
}

// Whether one of Sefaria's English translations of a passage holds a song's English words.
export async function sefariaEnglishHolds(ref: string, lines: string[]): Promise<boolean> {
  const t = await sefaria(`v3/texts/${encodeURIComponent(ref.replace(/ /g, "_"))}?version=english%7Call`).catch(() => null);
  const translations = (t?.versions ?? [])
    .filter((v: any) => v.language === "en")
    .map((v: any) => [v.text].flat(Infinity).filter((x): x is string => typeof x === "string").join(" "));
  return verseEnglishHoldsWords(translations, lines);
}

// ---- The National Library of Israel (composers of Jewish and Israeli songs) ----

// Records of the song found with each composer a model names; nliComposers keeps
// the composers credited on the ones that are the song. Nothing without a key.
export async function lookUpNli(title: string, candidates: string[]): Promise<{ composers: string[] } | null> {
  const key = process.env.NLI_API_KEY;
  if (!key || !candidates.length) return null;
  const records = [];
  for (const name of candidates.slice(0, 3)) {
    const query = `any,contains,${title} ${name.split(" ").pop()}`;
    const url = `https://api.nli.org.il/openlibrary/search?${new URLSearchParams({ api_key: key, query, output_format: "json" })}`;
    // The API often answers a search with a passing 502; asking again usually works.
    let res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20_000) });
    for (let retry = 0; retry < 2 && res.status >= 500; retry++) {
      await sleep(1_000);
      res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20_000) });
    }
    if (!res.ok) throw new Error(`NLI ${res.status}`);
    const DC = "http://purl.org/dc/elements/1.1/";
    const values = (item: any, k: string): string[] => (item[DC + k] ?? []).map((x: any) => x["@value"]).filter((v: unknown) => typeof v === "string");
    for (const item of (await res.json()) as any[])
      records.push({ title: values(item, "title")[0] ?? "", people: [...values(item, "creator"), ...values(item, "contributor")] });
  }
  const composers = nliComposers(records, title);
  return composers.length ? { composers } : null;
}

// ---- Hymnary.org (hymnals' texts and tunes; its CSV search export) ----

async function hymnarySearch(query: string) {
  const res = await fetch(`https://hymnary.org/search?qu=${encodeURIComponent(query)}&export=csv`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  return res.ok ? parseCsvRecords(await res.text()) : null;
}

// Texts titled like the song (the two most printed), each with its tunes.
// decideEnrichment picks the one that is this song, if any.
export async function lookUpHymnary(title: string): Promise<HymnaryText[] | null> {
  const records = await hymnarySearch(`textName:${title.replace(/[():"]/g, " ")} in:texts`);
  if (!records) return null;
  const texts: HymnaryText[] = [];
  for (const t of hymnaryTextsFor(title, records).slice(0, 2)) {
    const id = t.url.split("/").pop();
    const tunes = await hymnarySearch(`textAuthNumber:"^${id}$" in:tunes`);
    texts.push({ ...t, tunes: tunes ? hymnaryTunes(tunes) : [] });
  }
  return texts;
}

// The tune Hymnary prints under this name, the most printed one.
export async function lookUpHymnaryTune(name: string): Promise<(HymnaryTune & { url: string }) | null> {
  const records = await hymnarySearch(`tuneTitle:${name.replace(/[():"]/g, " ")} in:tunes`);
  if (!records) return null;
  const wanted = norm(name);
  const match = records.filter((r) => norm(r.tuneTitle ?? "") === wanted && r.tuneAuthNumber).sort((a, b) => (Number(b.totalInstances) || 0) - (Number(a.totalInstances) || 0))[0];
  if (!match) return null;
  const [tune] = hymnaryTunes([match]);
  return tune ? { ...tune, url: `https://hymnary.org/tune/${match.tuneAuthNumber}` } : null;
}

// ---- First line by web search (songs nothing else could place) ----

async function pageText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    return (await res.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ");
  } catch {
    return null;
  }
}

// Claude searches the web for a page that prints the words; the line is kept
// only if that page's own text holds it (verifiedFirstLine), never from memory.
export async function searchFirstLine(
  song: SongContext,
  usage: ModelUsage[],
  model = "claude-opus-5-5",
): Promise<{ first_line: string; url: string } | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const about = [
    song.writers?.length ? `written by ${song.writers.join(", ")}` : null,
    song.artist ? `recorded by ${song.artist}` : null,
  ].filter(Boolean).join(", ");
  const messages: any[] = [{
    role: "user",
    content: `Find the first sung line of the song "${song.title}"${about ? ` (${about})` : ""}. Search the web for a page that prints its words, such as a hymnal, songbook, folk song archive or lyrics page, and copy its first line exactly as that page prints it: one line only (usually under 12 words), not the whole verse or a repeated refrain, without section labels. If versions differ, use the most widely printed one. Never answer from memory.
Reply with only JSON: {"first_line": "...", "url": "<the page it is on>"}, or {"first_line": null, "url": null} if no page prints it.`,
  }];
  const client = new Anthropic();
  const citations: { url: string; cited_text: string }[] = [];
  let text = "";
  for (let turn = 0; turn < 3; turn++) {
    const res: any = await client.beta.messages.create({
      model,
      max_tokens: 16000,
      ...(model.startsWith("claude-haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
      output_config: { effort: "low" },
      tools: [{ type: model.startsWith("claude-haiku") ? "web_search_20250305" : "web_search_20260209", name: "web_search", max_uses: 3 }],
      messages,
    } as any);
    usage.push({ model: res.model, input: res.usage.input_tokens, output: res.usage.output_tokens, searches: res.usage.server_tool_use?.web_search_requests ?? 0 });
    for (const block of res.content ?? []) {
      if (block.type !== "text") continue;
      text += block.text;
      for (const c of block.citations ?? []) if (c.url && c.cited_text) citations.push({ url: c.url, cited_text: c.cited_text });
    }
    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }
  const json = text.match(/\{[^{}]*"first_line"[^{}]*\}/g)?.pop();
  let answer: { first_line?: string | null; url?: string | null } | null = null;
  try { answer = json ? JSON.parse(json) : null; } catch { answer = null; }
  if (!answer?.first_line) return null;
  const found = verifiedFirstLine(answer, citations);
  if (found) return found;
  const urls = [answer.url, ...citations.map((c) => c.url)].filter((u, i, all): u is string => !!u && all.indexOf(u) === i).slice(0, 3);
  const pages: Record<string, string> = {};
  for (const url of urls) {
    const t = await pageText(url);
    if (t) pages[url] = t;
  }
  return verifiedFirstLine(answer, [], pages);
}
