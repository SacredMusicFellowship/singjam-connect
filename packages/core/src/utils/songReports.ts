// What a member can report about a song; they can pick several. A new key also
// needs adding to the database check (migration 305). "chart" goes to the chord
// chart report flow (CHART_REPORT_REASONS) instead, so it isn't stored as a song report.
export const SONG_REPORT_AREAS = [
  { key: "chart", label: "The chord chart", prompt: "" },
  { key: "title", label: "Title", prompt: "What should the title be?" },
  { key: "songwriters", label: "Songwriters", prompt: "Who wrote it?" },
  { key: "recordings", label: "Recordings or years", prompt: "What's wrong, and what should it say?" },
  { key: "words", label: "Words", prompt: "Which line is wrong, and what should it say?" },
  { key: "musical", label: "Key, meter or musical details", prompt: "What's wrong, and what should it say?" },
  { key: "tags", label: "Tags", prompt: "Which tag is wrong or missing?" },
  { key: "links", label: "A link doesn't work", prompt: "Which link, and what happens?" },
  { key: "duplicate", label: "It's a duplicate", prompt: "Which song is it the same as?" },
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

// "Title · Tags", in the list's order.
export function songReportAreasLabel(keys: readonly string[]): string {
  return SONG_REPORT_AREAS.filter((a) => keys.includes(a.key)).map((a) => a.label).join(" · ");
}

// The note's prompt: the area's own question for one area, a general one for several.
export function songReportPrompt(keys: readonly string[]): string {
  const areas = keys.filter((k) => k !== "chart");
  return areas.length === 1 ? songReportArea(areas[0])?.prompt ?? "What's wrong?" : "What's wrong, and what should it say?";
}

// The areas to store, in the list's order, without the chord chart or repeats.
export function songReportAreas(keys: readonly unknown[] | null | undefined): SongReportArea[] {
  const given = Array.isArray(keys) ? keys : [];
  return SONG_REPORT_AREAS.map((a) => a.key).filter((k) => k !== "chart" && given.includes(k));
}

// Why a song report can't be sent, or null when it can. The chord chart has its
// own form, so it doesn't count as an area here.
export function songReportProblem(report: { areas?: readonly unknown[] | null; note?: string | null; sourceUrl?: string | null }): string | null {
  if (!songReportAreas(report.areas).length) return "Choose what's wrong.";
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
