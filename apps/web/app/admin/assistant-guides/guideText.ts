export function guideTitle(body: string): string | null {
  const first = body.split("\n", 1)[0];
  return first.startsWith("# ") ? first.slice(2).trim() : null;
}

export function formatGuideDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
}
