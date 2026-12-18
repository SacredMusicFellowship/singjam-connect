import type { CardIdentity } from "./songSubtitle";
import { sortRecordingsByYear } from "./formatRecordingArtists";
import { UNKNOWN_RECORDING_ARTIST } from "./browsePaths";

type GroupRow = {
  song_id: string;
  slug?: string | null;
  title: string;
  display_artist: string | null;
  card_identity?: CardIdentity;
  recording_artists?: { name: string; year: number | null }[] | null;
};

export type TextGroup<T> = { slug: string; title: string; rows: T[] };
export type WriterListItem<T> = { song: T } | { text: TextGroup<T> };

// A songwriter's page shows a text they wrote only the words of once, however
// many melodies it's sung to: Horatius Bonar wrote one "I Heard the Voice of
// Jesus Say", not two. In the list's order, at its first setting.
export function groupWordsOnlyTexts<T extends GroupRow>(list: readonly T[], wordsOnly: ReadonlySet<string> | undefined): WriterListItem<T>[] {
  const key = (r: T) => (wordsOnly?.has(r.song_id) ? r.card_identity?.text_slug ?? null : null);
  const groups = new Map<string, T[]>();
  for (const r of list) {
    const k = key(r);
    if (k) groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const out: WriterListItem<T>[] = [];
  const placed = new Set<string>();
  for (const r of list) {
    const k = key(r);
    const rows = k ? groups.get(k)! : [];
    if (rows.length < 2) out.push({ song: r });
    else if (!placed.has(k!)) {
      placed.add(k!);
      out.push({ text: { slug: k!, title: commonest(rows.map((x) => x.title)), rows } });
    }
  }
  return out;
}

// What tells one setting from another: its tune, else who wrote its music, else who recorded it.
export function settingMelody(row: GroupRow): string {
  const id = row.card_identity;
  const music = (id?.music ?? []).filter((n) => n.toLowerCase() !== "traditional");
  const recording = sortRecordingsByYear(row.recording_artists ?? []).find((r) => r.name !== UNKNOWN_RECORDING_ARTIST)?.name;
  return id?.tune?.trim() || music.join(", ") || recording || row.display_artist?.trim() || "another melody";
}

function commonest(titles: string[]): string {
  const counts = new Map<string, number>();
  for (const t of titles) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}
