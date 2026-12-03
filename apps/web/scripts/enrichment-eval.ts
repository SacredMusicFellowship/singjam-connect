// The enrichment test: fills every song in the answer key from its title (and
// its artist, when it's known by a recording) as if a member had just added it,
// and scores each factual field right, blank or wrong. Nothing is saved.
//
// It spends money (a few cents a song on GPT and Claude), so it never runs in CI.
//   cd apps/web
//   npx tsx --env-file=.env.local scripts/enrichment-eval.ts [--limit 5] [--kind hymn] [--no-hints] [--max-usd 5] [--claude-model claude-sonnet-5-5] [--out results.md] [--raw answers.json]
// --max-usd starts no new song once the run has spent that much.
// --raw keeps every answer with the sources it was decided from, so a change to
// the scorer, the key or the decision rules can be scored again for free with
// --rescore answers.json (no models are asked). Runs from before Wikidata or the
// National Library of Israel were sources are looked up on them (free) as they're
// re-scored; add --raw to keep that.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { fetchAllRows, nliCandidates, usageCost, type EnrichmentSources, type SongAddHints } from "@singjam/core";
import { decideFromSources, decideSong, type GatheredSources, type ModelUsage } from "@/lib/songEnrichment";
import { kindsFor, resultsTable, scoreSong, SCORED_FIELDS, totals, type KeySong, type SongScore, type TagCatalogue } from "@/lib/enrichmentEval";
import { lookUpNli, lookUpWikidata, type Field } from "@/lib/enrichmentSources";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const limit = Number(flag("limit") ?? Infinity);
const kind = flag("kind");
const hints = !args.includes("--no-hints");
const out = flag("out");
const rawOut = flag("raw");
const rescore = flag("rescore");
const maxUsd = Number(flag("max-usd") ?? Infinity);
// --claude-model claude-sonnet-5-5 asks that model in place of Opus (the model test).
const claudeModel = flag("claude-model");
if (claudeModel) process.env.ENRICHMENT_CLAUDE_MODEL = claudeModel;
const CONCURRENCY = 3;

// Every field the fill can set, so each song is decided as if it were brand new.
const WANTED: Field[] = ["year_written", "recording_year", "composers", "lyricists", "tonality", "meter", "vibe", "genres", "themes",
  "languages", "cultures", "forms", "occasions", "communities", "first_line", "hook", "notes", "productions", "alternate_titles"];

const keyFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "enrichment-eval", "answer-key.json");
const songs = (JSON.parse(readFileSync(keyFile, "utf8")) as KeySong[]).filter((s) => !kind || s.kind === kind).slice(0, limit);

// `sources` and `wikipedia` (runs from December 2026 on) let a re-score decide again.
// The repo is public, so a song's lyrics are never kept: `hadLyrics` says the
// run found some, and a re-score keeps that run's first line and hook, the two
// fields lyrics decide.
type RawAnswer = {
  id: string; decision: Record<string, unknown>; usd: number; failed?: string;
  wanted?: Field[]; sources?: EnrichmentSources; hadLyrics?: boolean; wikipedia?: GatheredSources["wikipedia"]; usage?: ModelUsage[];
};

// The catalogue's tag names (a public read), so scoring sees what the fill would save.
async function loadCatalogue(): Promise<TagCatalogue> {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const rows = await fetchAllRows<{ type: string; name: string }>((f, t) => db.from("tags").select("type, name").order("type").order("id").range(f, t));
  const of = (type: string) => new Set(rows.filter((r) => r.type === type).map((r) => r.name.trim().toLowerCase()));
  return { genres: of("genre"), cultures: of("culture"), forms: of("form"), communities: of("community") };
}

const artistOf = (song: KeySong) => (song.scored_recording_year ? song.artist?.split(",")[0].trim() || null : null);

async function run(song: KeySong): Promise<RawAnswer> {
  const artist = artistOf(song);
  const kinds = hints ? kindsFor(song) : [];
  const addHints: SongAddHints | null = kinds.length ? { kinds } : null;
  try {
    const { decision, usage, sources, wikipedia, wanted } = await decideSong(
      { title: song.title, artist, production: null, wanted: WANTED, artists: artist ? [artist] : [], writers: [], alternateTitles: [], firstLine: null, addHints, traditional: false },
      { links: false, linksTune: true },
    );
    return {
      id: song.id, decision: decision as Record<string, unknown>, usd: usageCost(usage).usd, wanted,
      sources: { ...sources, lyrics: null }, hadLyrics: !!sources.lyrics, wikipedia, usage,
    };
  } catch (e) {
    return { id: song.id, decision: {}, usd: 0, failed: e instanceof Error ? e.message : String(e) };
  }
}

async function main() {
  const catalogue = await loadCatalogue();
  const answers: RawAnswer[] = rescore ? JSON.parse(readFileSync(rescore, "utf8")) : [];
  // A kept answer with its sources is decided again with today's rules.
  const decided = (song: KeySong, a: RawAnswer): Record<string, unknown> => {
    if (!rescore || !a.sources || !a.wanted) return a.decision;
    const { first_line, hook, ...rest } = decideFromSources({ title: song.title, wanted: a.wanted }, a.sources, a.wikipedia ?? null, { linksTune: true }).decision;
    return a.hadLyrics ? { ...rest, first_line: a.decision.first_line, hook: a.decision.hook } : { ...rest, first_line, hook };
  };
  const score = (song: KeySong, a: RawAnswer): SongScore =>
    ({ ...scoreSong(song, decided(song, a), a.usd, catalogue), ...(a.failed ? { failed: a.failed } : {}) });
  const scores: SongScore[] = [];
  if (rescore) {
    for (const song of songs) {
      const a = answers.find((x) => x.id === song.id);
      if (!a) continue;
      if (a.sources && !("wikidata" in a.sources)) {
        const artist = artistOf(song);
        a.sources.wikidata = await lookUpWikidata(song.title, artist ? [artist] : []).catch(() => null);
      }
      if (a.sources && !("nli" in a.sources))
        a.sources.nli = await lookUpNli(song.title, nliCandidates(a.sources.gpt, a.sources.claude)).catch(() => null);
      scores.push(score(song, a));
    }
  }
  if (!rescore) console.log(`Filling ${songs.length} songs${hints ? " with each kind's \"How do you know it?\" answer" : " with no hints"}…`);
  let next = 0;
  await Promise.all(Array.from({ length: rescore ? 0 : CONCURRENCY }, async () => {
    while (next < songs.length) {
      const spent = answers.reduce((n, a) => n + a.usd, 0);
      if (spent >= maxUsd) {
        console.log(`Stopping: $${spent.toFixed(2)} spent, at the --max-usd cap.`);
        break;
      }
      const song = songs[next++];
      const answer = await run(song);
      answers.push(answer);
      const s = score(song, answer);
      scores.push(s);
      const wrong = SCORED_FIELDS.filter((f) => s.verdicts[f] === "wrong");
      console.log(`${String(scores.length).padStart(3)}/${songs.length} ${song.title}${song.tune ? ` [${song.tune}]` : ""}: ${s.failed ? `FAILED ${s.failed}` : wrong.length ? `wrong ${wrong.join(", ")}` : "no wrong fields"}`);
    }
  }));

  const order = new Map(songs.map((s, i) => [s.id, i]));
  scores.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const table = resultsTable(totals(scores), scores.length);
  const wrongs = scores.flatMap((s) => SCORED_FIELDS.filter((f) => s.verdicts[f] === "wrong").map((f) => {
    const key = songs.find((k) => k.id === s.id)!.key[f];
    return `- ${s.title} · ${f}: expected ${JSON.stringify(key)}, got ${JSON.stringify(s.got[f])}`;
  }));
  const failed = scores.filter((s) => s.failed).map((s) => `- ${s.title}: ${s.failed}`);
  const report = [`# Enrichment test ${new Date().toISOString().slice(0, 10)}`, "", table, "", ...tokensByModel(answers), "## Wrong fields", "", ...(wrongs.length ? wrongs : ["None."]),
    ...(failed.length ? ["", "## Failed", "", ...failed] : [])].join("\n");
  console.log(`\n${report}`);
  if (out) writeFileSync(out, `${report}\n`);
  if (rawOut) writeFileSync(rawOut, JSON.stringify(answers, null, 1));
}

// Where the money went: each model's tokens over the run, cached ones apart.
function tokensByModel(answers: RawAnswer[]): string[] {
  const by = new Map<string, { calls: number; input: number; cacheRead: number; cacheWrite: number; output: number }>();
  for (const u of answers.flatMap((a) => a.usage ?? [])) {
    const model = u.model.replace(/-\d{4}-\d{2}-\d{2}$/, "");
    const t = by.get(model) ?? { calls: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
    t.calls++;
    t.input += u.input;
    t.cacheRead += u.cacheRead ?? 0;
    t.cacheWrite += u.cacheWrite ?? 0;
    t.output += u.output;
    by.set(model, t);
  }
  if (!by.size) return [];
  return [
    "| Model | Calls | Input | Cache read | Cache write | Output | Cost |",
    "| :- | -: | -: | -: | -: | -: | -: |",
    ...[...by].map(([model, t]) => `| ${model} | ${t.calls} | ${t.input} | ${t.cacheRead} | ${t.cacheWrite} | ${t.output} | $${usageCost([{ model, ...t }]).usd.toFixed(2)} |`),
    "",
  ];
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
