// collection_entries_for(song, text, tune), migration 315: every songbook,
// hymnal or other collection a song, its text or its tune is in. "via" tells
// an exact setting (matched by song) from a looser match (same words or tune).
export type CollectionRef = {
  collection: string;
  slug: string;
  kind: string;
  number: string | null;
  page: string | null;
  via: "song" | "text" | "tune";
};

export const NO_COLLECTION_REFS: CollectionRef[] = [];

export function bookPath(slug: string): string {
  return `/books/${encodeURIComponent(slug)}`;
}

// "Glory to God #1", "Rise Up Singing p. 240".
export function formatCollectionRef(ref: Pick<CollectionRef, "collection" | "number" | "page">): string {
  if (ref.number) return `${ref.collection} #${ref.number}`;
  if (ref.page) return `${ref.collection} p. ${ref.page}`;
  return ref.collection;
}

// Why a looser match still counts, shown after the reference.
export function collectionRefQualifier(ref: Pick<CollectionRef, "via">): string | null {
  if (ref.via === "text") return "same words";
  if (ref.via === "tune") return "same tune";
  return null;
}

// Natural order for a book's own entry numbers ("2" before "10", "23a" after "23"),
// falling back to page when a book numbers by page instead.
export function compareEntryOrder(a: { number: string | null; page: string | null }, b: { number: string | null; page: string | null }): number {
  const av = a.number ?? a.page ?? "";
  const bv = b.number ?? b.page ?? "";
  return av.localeCompare(bv, undefined, { numeric: true, sensitivity: "base" });
}
