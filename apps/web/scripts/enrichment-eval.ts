// The enrichment test: fills every song in the answer key from its title (and
// its artist, when it's known by a recording) as if a member had just added it,
// and scores each factual field right, blank or wrong. Nothing is saved.
//
// It spends money (about 5¢ a song on GPT and Claude), so it never runs in CI.
//   cd apps/web
//   npx tsx --env-file=.env.local scripts/enrichment-eval.ts [--limit 5] [--kind hymn] [--no-hints] [--out results.md]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { usageCost, type SongAddHints } from "@singjam/core";
import { decideSong } from "@/lib/songEnrichment";
import { knownAsFor, resultsTable, scoreSong, SCORED_FIELDS, totals, type KeySong, type SongScore } from "@/lib/enrichmentEval";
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
const CONCURRENCY = 3;

// Every field the fill can set, so each song is decided as if it were brand new.
const WANTED: Field[] = ["year_written", "recording_year", "composers", "lyricists", "tonality", "meter", "vibe", "genres", "themes",
  "languages", "cultures", "forms", "occasions", "communities", "first_line", "hook", "notes", "productions", "alternate_titles"];

const keyFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "enrichment-eval", "answer-key.json");
const songs = (JSON.parse(readFileSync(keyFile, "utf8")) as KeySong[]).filter((s) => !kind || s.kind === kind).slice(0, limit);

async function run(song: KeySong): Promise<SongScore> {
  const artist = song.scored_recording_year ? song.artist?.split(",")[0].trim() || null : null;
  const addHints: SongAddHints | null = hints ? { known_as: knownAsFor(song) } : null;
  try {
    const { decision, usage } = await decideSong(
      { title: song.title, artist, production: null, wanted: WANTED, artists: artist ? [artist] : [], writers: [], alternateTitles: [], firstLine: null, addHints, traditional: false },
      { links: false, linksTune: true },
    );
    return scoreSong(song, decision as Record<string, unknown>, usageCost(usage).usd);
  } catch (e) {
    const failed = e instanceof Error ? e.message : String(e);
    return { ...scoreSong(song, {}, 0), failed };
  }
}

async function main() {
  console.log(`Filling ${songs.length} songs${hints ? " with each kind's \"How do you know it?\" answer" : " with no hints"}…`);
  const scores: SongScore[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < songs.length) {
      const song = songs[next++];
      const score = await run(song);
      scores.push(score);
      const wrong = SCORED_FIELDS.filter((f) => score.verdicts[f] === "wrong");
      console.log(`${String(scores.length).padStart(3)}/${songs.length} ${song.title}${song.tune ? ` [${song.tune}]` : ""}: ${score.failed ? `FAILED ${score.failed}` : wrong.length ? `wrong ${wrong.join(", ")}` : "no wrong fields"}`);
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
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
