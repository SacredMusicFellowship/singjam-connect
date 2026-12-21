import { isUltimateGuitarChartUrl, isUltimateGuitarOfficialUrl } from "./chordCharts";

// Pure helpers for the song data-quality audit (apps/web/scripts/audit-songs.ts),
// which writes its findings to song_audit_findings (migration 313).

export const AUDIT_STATUSES = [
  "open",
  "confirmed",
  "corrected",
  "intentional_exception",
  "false_positive",
  "needs_musical_judgment",
] as const;
export type AuditStatus = (typeof AUDIT_STATUSES)[number];

export type AuditLevel = "high" | "medium" | "low";

export type AuditFinding = {
  songId: string;
  checkId: string;
  // The field or relationship the finding is about ("" when it spans several).
  field: string;
  fingerprint: string;
  currentValue: string | null;
  proposedValue: string | null;
  reason: string;
  evidenceUrl: string | null;
  confidence: AuditLevel;
  severity: AuditLevel;
};

// A short, stable fingerprint of the values a finding is about (FNV-1a), so a
// re-run updates the finding instead of duplicating it, a dismissal sticks,
// and changed data gets a fresh open finding.
export function auditFingerprint(...parts: (string | number | null | undefined)[]): string {
  const text = parts.map((p) => (p === null || p === undefined ? "" : String(p))).join("\u0000");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

// One line of lyrics as comparable text: accents folded, apostrophes dropped,
// anything that isn't a letter or digit collapsed to one space.
export function normalizedLine(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[’'‘`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// How a stored Ultimate Guitar chart link should be treated. "canonical" and
// "personal" are fine; everything else needs review (see the adding-songs guide).
export type ChartUrlClass =
  | "canonical"
  | "personal"
  | "official"
  | "wrong_type"
  | "bare_id"
  | "legacy"
  | "not_ultimate_guitar";

export function classifyChartUrl(raw: string): ChartUrlClass {
  if (!isUltimateGuitarChartUrl(raw)) return "not_ultimate_guitar";
  if (isUltimateGuitarOfficialUrl(raw)) return "official";
  const url = new URL(raw.trim());
  const path = url.pathname.toLowerCase();
  if (path.startsWith("/user/tab/view")) return "personal";
  if (url.hostname.toLowerCase() === "tabs.ultimate-guitar.com" && /^\/tab\/[a-z0-9-]+\/[a-z0-9-]*-chords-\d+\/?$/.test(path))
    return "canonical";
  if (/^\/tab\/\d+\/?$/.test(path)) return "bare_id";
  if (/-(tabs?|ukulele|bass|drums?|power|pro)-\d+\/?$/.test(path)) return "wrong_type";
  return "legacy";
}

// Album names that suggest the linked track is a compilation or reissue, so its
// release date isn't the recording's original year.
export const COMPILATION_ALBUM_RE =
  /\b(best of|greatest hits|anthology|the collection|collected|complete|legacy|anniversary|super hits|essential|definitive|retrospective|compilation|snapshots)\b/i;

export function looksLikeCompilation(albumName: string): boolean {
  return COMPILATION_ALBUM_RE.test(albumName);
}

// The earliest year a recording in the catalogue can plausibly carry (earlier
// than any commercial recording members link to) and how far ahead a release
// can be announced.
export function recordingYearProblem(year: number, now = new Date()): string | null {
  if (year < 1890) return `a recording year of ${year} is before commercial recordings`;
  if (year > now.getFullYear() + 1) return `a recording year of ${year} is in the future`;
  return null;
}
