// The song list sorts and their labels, one wording for every list in both apps.
// "Most known" orders by how many members know a song, as cards say "11 know it".
// "Book order" is a songbook's own printed order (hymn number, or page where it
// numbers by page instead); only its list offers that choice.
export type SongSortBy = "popularity" | "title_asc" | "title_desc" | "book_order";

export const SONG_SORT_LABEL: Record<SongSortBy, string> = {
  popularity: "Most known",
  title_asc: "A–Z",
  title_desc: "Z–A",
  book_order: "Book order",
};

// A list's sort menu in its own order (your own songs start A–Z, the catalogue most known).
export function songSortOptions(order: SongSortBy[]): { value: SongSortBy; label: string }[] {
  return order.map((value) => ({ value, label: SONG_SORT_LABEL[value] }));
}

// Settings of one text (the same words to different tunes, each its own song) next to each other,
// where the first of them falls in the list's own order. Songs without a text keep their place.
export function keepSettingsTogether<T>(list: readonly T[], textKey: (item: T) => string | null | undefined): T[] {
  const groups = new Map<string, T[]>();
  for (const item of list) {
    const key = textKey(item);
    if (key) groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const out: T[] = [];
  const placed = new Set<string>();
  for (const item of list) {
    const key = textKey(item);
    if (!key) out.push(item);
    else if (!placed.has(key)) {
      placed.add(key);
      out.push(...groups.get(key)!);
    }
  }
  return out;
}
