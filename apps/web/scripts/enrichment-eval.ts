// The enrichment test: fills every song in the answer key from its title (and
// its artist, when it's known by a recording) as if a member had just added it,
// and scores each factual field right, blank or wrong. Nothing is saved.
//
// It spends money (about 5¢ a song on GPT and Claude), so it never runs in CI.
//   cd apps/web
//   npx tsx --env-file=.env.local scripts/enrichment-eval.ts [--limit 5] [--kind hymn] [--no-hints] [--out results.md] [--raw answers.json]
// --raw keeps every answer, so a change to the scorer or the key can be scored
// again for free with --rescore answers.json (no models are asked).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { fetchAllRows, usageCost, type SongAddHints } from "@singjam/core";
import { decideSong } from "@/lib/songEnrichment";
import { knownAsFor, resultsTable, scoreSong, SCORED_FIELDS, totals, type KeySong, type SongScore, type TagCatalogue } from "@/lib/enrichmentEval";
import type { Field } from "@/lib/enrichmentSources";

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
const CONCURRENCY = 3;

// Every field the fill can set, so each song is decided as if it were brand new.
const WANTED: Field[] = ["year_written", "recording_year", "composers", "lyricists", "tonality", "meter", "vibe", "genres", "themes",
  "languages", "cultures", "forms", "occasions", "communities", "first_line", "hook", "notes", "productions", "alternate_titles"];

const keyFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "enrichment-eval", "answer-key.json");
const songs = (JSON.parse(readFileSync(keyFile, "utf8")) as KeySong[]).filter((s) => !kind || s.kind === kind).slice(0, limit);

type RawAnswer = { id: string; decision: Record<string, unknown>; usd: number; failed?: string };

// The catalogue's tag names (a public read), so scoring sees what the fill would save.
async function loadCatalogue(): Promise<TagCatalogue> {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const rows = await fetchAllRows<{ type: string; name: string }>((f, t) => db.from("tags").select("type, name").order("type").order("id").range(f, t));
  const of = (type: string) => new Set(rows.filter((r) => r.type === type).map((r) => r.name.trim().toLowerCase()));
  return { genres: of("genre"), cultures: of("culture"), forms: of("form"), communities: of("community") };
}

async function run(song: KeySong): Promise<RawAnswer> {
  const artist = song.scored_recording_year ? song.artist?.split(",")[0].trim() || null : null;
  const addHints: SongAddHints | null = hints ? { known_as: knownAsFor(song) } : null;
  try {
    const { decision, usage } = await decideSong(
      { title: song.title, artist, production: null, wanted: WANTED, artists: artist ? [artist] : [], writers: [], alternateTitles: [], firstLine: null, addHints, traditional: false },
      { links: false, linksTune: true },
    );
    return { id: song.id, decision: decision as Record<string, unknown>, usd: usageCost(usage).usd };
  } catch (e) {
    return { id: song.id, decision: {}, usd: 0, failed: e instanceof Error ? e.message : String(e) };
  }
}

async function main() {
  const catalogue = await loadCatalogue();
  const answers: RawAnswer[] = rescore ? JSON.parse(readFileSync(rescore, "utf8")) : [];
  const score = (song: KeySong, a: RawAnswer): SongScore => ({ ...scoreSong(song, a.decision, a.usd, catalogue), ...(a.failed ? { failed: a.failed } : {}) });
  const scores: SongScore[] = [];
  if (rescore) {
    for (const song of songs) {
      const a = answers.find((x) => x.id === song.id);
      if (a) scores.push(score(song, a));
    }
  }
  if (!rescore) console.log(`Filling ${songs.length} songs${hints ? " with each kind's \"How do you know it?\" answer" : " with no hints"}…`);
  let next = 0;
  await Promise.all(Array.from({ length: rescore ? 0 : CONCURRENCY }, async () => {
    while (next < songs.length) {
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
  const report = [`# Enrichment test ${new Date().toISOString().slice(0, 10)}`, "", table, "", "## Wrong fields", "", ...(wrongs.length ? wrongs : ["None."]),
    ...(failed.length ? ["", "## Failed", "", ...failed] : [])].join("\n");
  console.log(`\n${report}`);
  if (out) writeFileSync(out, `${report}\n`);
  if (rawOut && !rescore) writeFileSync(rawOut, JSON.stringify(answers, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
