// What a member can report about a song. A new key also needs adding to the
// database check (migration 305). "chart" goes to the chord chart report flow
// (CHART_REPORT_REASONS) instead, so it isn't stored as a song report.
export const SONG_REPORT_AREAS = [
  { key: "title", label: "Title", prompt: "What should the title be?" },
  { key: "songwriters", label: "Songwriters", prompt: "Who wrote it?" },
  { key: "recordings", label: "Recordings or years", prompt: "What's wrong, and what should it say?" },
  { key: "words", label: "Words", prompt: "Which line is wrong, and what should it say?" },
  { key: "musical", label: "Key, meter or musical details", prompt: "What's wrong, and what should it say?" },
  { key: "tags", label: "Tags", prompt: "Which tag is wrong or missing?" },
  { key: "links", label: "A link doesn't work", prompt: "Which link, and what happens?" },
  { key: "duplicate", label: "It's a duplicate", prompt: "Which song is it the same as?" },
  { key: "chart", label: "The chord chart", prompt: "" },
  { key: "other", label: "Something else", prompt: "What's wrong?" },
] as const;

export type SongReportArea = (typeof SONG_REPORT_AREAS)[number]["key"];
export type SongReportStatus = "open" | "fixed" | "dismissed";

export const SONG_REPORT_NOTE_MAX = 1000;
export const SONG_REPORT_URL_MAX = 500;

export function songReportArea(key: string | null | undefined) {
  return SONG_REPORT_AREAS.find((a) => a.key === key) ?? null;
}

export function songReportAreaLabel(key: string | null | undefined): string | null {
  return songReportArea(key)?.label ?? null;
}

// Why a song report can't be sent, or null when it can. The chord chart has its
// own form, so it isn't a valid area here.
export function songReportProblem(report: { area?: string | null; note?: string | null; sourceUrl?: string | null }): string | null {
  const area = songReportArea(report.area);
  if (!area || area.key === "chart") return "Choose what's wrong.";
  const note = report.note?.trim() ?? "";
  if (!note) return "Tell us what's wrong.";
  if (note.length > SONG_REPORT_NOTE_MAX) return "Reports can be up to 1,000 characters.";
  const source = report.sourceUrl?.trim() ?? "";
  if (source) {
    if (source.length > SONG_REPORT_URL_MAX) return "That link is too long.";
    let url: URL | null = null;
    try {
      url = new URL(source);
    } catch {}
    if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return "The source needs to be a web link.";
  }
  return null;
}
