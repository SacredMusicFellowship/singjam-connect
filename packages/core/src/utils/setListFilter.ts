import { matchesSearch, normalizeSearch } from "./normalizeSearch";

export type SetListOrder = "newest" | "az";

export type FilterableSet = {
  id: string;
  name: string;
  description?: string | null;
  jam_name?: string | null;
  ownerName?: string | null;
};

/** Filters a /sets section by name, description, jam and owner; "newest" keeps the server's order. */
export function filterAndSortSets<T extends FilterableSet>(sets: T[], query: string, order: SetListOrder): T[] {
  const matched = query.trim()
    ? sets.filter((s) => matchesSearch([s.name, s.description, s.jam_name, s.ownerName].filter(Boolean).join(" "), query))
    : sets;
  if (order !== "az") return matched;
  return matched
    .map((s) => ({ s, key: normalizeSearch(s.name) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.s.id < b.s.id ? -1 : a.s.id > b.s.id ? 1 : 0))
    .map(({ s }) => s);
}
