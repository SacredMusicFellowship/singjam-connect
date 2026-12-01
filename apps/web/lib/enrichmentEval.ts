import type { KnownAs } from "@singjam/core";

// The enrichment test (scripts/enrichment-eval.ts): each song in the answer key
// is filled from its title and artist alone, and every factual field is scored
// right, blank or wrong against what an editor checked. The headline number is
// how many fields come out wrong.

export const LIST_FIELDS = ["composers", "lyricists", "genres", "languages", "cultures", "forms", "communities", "productions"] as const;
export const SCORED_FIELDS = [...LIST_FIELDS, "year_written", "recording_year", "first_line"] as const;
export type ScoredField = (typeof SCORED_FIELDS)[number];
type ListField = (typeof LIST_FIELDS)[number];

export type KeyFields = { [K in ListField]: string[] } & { year_written: number | null; recording_year: number | null; first_line: string | null };

export type KeySong = {
  id: string;
  kind: string;
  title: string;
  tune: string | null;
  artist: string | null;
  // Known by a recording: the artist is given to the fill and the recording year is scored.
  scored_recording_year: boolean;
  key: KeyFields;
  // Fields the sources disagree on for this song, so neither answer counts.
  skip?: ScoredField[];
  // Names also fine beside the key's own, so an answer with them still counts
  // as right (Film & TV beside Disney & Animation: Ben, 2026-12-01).
  accept?: Partial<Record<ListField, string[]>>;
  // Where each checked fact came from.
  sources?: Record<string, string>;
};

export type Verdict = "right" | "blank" | "wrong" | "skip";

const plain = (s: string) =>
  s.normalize("NFKD").replace(/ı/g, "i").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'‘`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Two people match on surname and first initial ("John B. Dykes", "John Bacchus Dykes").
function samePerson(a: string, b: string): boolean {
  const x = plain(a).split(" "), y = plain(b).split(" ");
  if (x.join(" ") === y.join(" ")) return true;
  return x.length > 1 && y.length > 1 && x[x.length - 1] === y[y.length - 1] && x[0][0] === y[0][0];
}

function sameSet(field: ListField, expected: string[], got: string[]): boolean {
  const same = field === "composers" || field === "lyricists" ? samePerson : (a: string, b: string) => plain(a) === plain(b);
  const e = expected.filter((v, i) => expected.findIndex((w) => same(v, w)) === i);
  const g = got.filter((v, i) => got.findIndex((w) => same(v, w)) === i);
  return e.length === g.length && e.every((v) => g.some((w) => same(v, w)));
}

// A remembered or printed first line matches when one begins the other
// (spaces ignored, so "everyday" and "every day" agree).
function sameFirstLine(expected: string, got: string): boolean {
  const e = plain(expected).replace(/ /g, ""), g = plain(got).replace(/ /g, "");
  return Math.min(e.length, g.length) >= 10 && (e.startsWith(g) || g.startsWith(e));
}

export function scoreField(field: ScoredField, song: KeySong, got: unknown): Verdict {
  if (song.skip?.includes(field)) return "skip";
  if (field === "recording_year" && !song.scored_recording_year) return "skip";
  const expected = song.key[field];
  if ((LIST_FIELDS as readonly string[]).includes(field)) {
    const e = (expected as string[]) ?? [];
    const extra = (song.accept?.[field as ListField] ?? []).map(plain);
    const g = Array.isArray(got) ? (got as string[]).filter((v) => typeof v === "string" && v.trim() && !extra.includes(plain(v))) : [];
    // An empty list in the key means the song has none: anything filled in is wrong.
    if (!e.length) return g.length ? "wrong" : "skip";
    if (!g.length) return "blank";
    return sameSet(field as ListField, e, g) ? "right" : "wrong";
  }
  // An empty year or first line in the key means nobody knows it: nothing to score.
  if (expected == null || expected === "") return "skip";
  if (got == null || got === "") return "blank";
  if (field === "first_line") return sameFirstLine(String(expected), String(got)) ? "right" : "wrong";
  return Number(got) === Number(expected) ? "right" : "wrong";
}

export type SongScore = { id: string; title: string; kind: string; verdicts: Record<ScoredField, Verdict>; got: Record<string, unknown>; usd: number; failed?: string };

// The tag names the catalogue holds, by field. The fill saves only names it
// finds here (languages excepted: a new language is added), so the test scores
// what would be saved, not every name a model offered.
export type TagCatalogue = Partial<Record<"genres" | "cultures" | "forms" | "communities", Set<string>>>;

export function savedTags(decision: Record<string, unknown>, catalogue?: TagCatalogue): Record<string, unknown> {
  if (!catalogue) return decision;
  const out = { ...decision };
  for (const [field, names] of Object.entries(catalogue)) {
    const got = out[field];
    if (Array.isArray(got) && names) out[field] = got.filter((n) => typeof n === "string" && names.has(n.trim().toLowerCase()));
  }
  return out;
}

export function scoreSong(song: KeySong, raw: Record<string, unknown>, usd: number, catalogue?: TagCatalogue): SongScore {
  const decision = savedTags(raw, catalogue);
  const verdicts = Object.fromEntries(SCORED_FIELDS.map((f) => [f, scoreField(f, song, decision[f])])) as Record<ScoredField, Verdict>;
  const got = Object.fromEntries(SCORED_FIELDS.map((f) => [f, decision[f] ?? null]));
  return { id: song.id, title: song.title, kind: song.kind, verdicts, got, usd };
}

export type Totals = { right: number; blank: number; wrong: number };

export function totals(scores: SongScore[]): { byField: Record<ScoredField, Totals>; all: Totals; byKind: Record<string, Totals>; usd: number } {
  const blank = (): Totals => ({ right: 0, blank: 0, wrong: 0 });
  const byField = Object.fromEntries(SCORED_FIELDS.map((f) => [f, blank()])) as Record<ScoredField, Totals>;
  const byKind: Record<string, Totals> = {};
  const all = blank();
  for (const s of scores) {
    for (const f of SCORED_FIELDS) {
      const v = s.verdicts[f];
      if (v === "skip") continue;
      byField[f][v]++;
      all[v]++;
      (byKind[s.kind] ??= blank())[v]++;
    }
  }
  return { byField, all, byKind, usd: scores.reduce((n, s) => n + s.usd, 0) };
}

// What a member adding the song would most likely answer to "How do you know it?".
const KIND_ANSWER: Record<string, KnownAs> = {
  pop: "recording", worship: "recording", show: "show", hymn: "hymn", carol: "hymn", spiritual: "traditional",
  shanty: "traditional", folk: "traditional", children: "traditional", jewish: "traditional", nigun: "prayer", ilahi: "prayer",
  "non-english": "recording",
};
export function knownAsFor(song: KeySong): KnownAs {
  return song.scored_recording_year && song.kind !== "show" ? "recording" : KIND_ANSWER[song.kind] ?? "recording";
}

export function resultsTable(t: ReturnType<typeof totals>, count: number): string {
  const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : "—");
  const row = (name: string, x: Totals) => {
    const d = x.right + x.blank + x.wrong;
    return `| ${name} | ${x.right} | ${x.blank} | ${x.wrong} | ${pct(x.wrong, d)} |`;
  };
  return [
    `**${t.all.wrong} wrong fields** of ${t.all.right + t.all.blank + t.all.wrong} scored, ${count} songs, $${t.usd.toFixed(2)} ($${(t.usd / Math.max(count, 1)).toFixed(3)} a song).`,
    "",
    "| Field | Right | Blank | Wrong | Wrong % |",
    "| :- | -: | -: | -: | -: |",
    ...SCORED_FIELDS.map((f) => row(f, t.byField[f])),
    row("**All**", t.all),
    "",
    "| Kind | Right | Blank | Wrong | Wrong % |",
    "| :- | -: | -: | -: | -: |",
    ...Object.entries(t.byKind).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => row(k, x)),
  ].join("\n");
}
