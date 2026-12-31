import {
  deriveFilterFacets, expandFilterState, MULTI_FILTER_DIMS, orderFacets, rootFacets, songMatchesFilters,
  type FacetOption, type FilterableSong, type FilterDim, type MultiFilterDim, type SongFilterState, type TagHierarchy,
} from "./songFilters";

export type ScalarFacet = "vibes" | "tonalities" | "meters";

// What song_facets (migration 325) answers: how many songs pass the filters, and
// each filter's options counted from the songs that pass the others.
export type SongFacets = {
  total: number;
  year_min: number | null;
  year_max: number | null;
  options: Partial<Record<MultiFilterDim | ScalarFacet, FacetOption[]>>;
};

const SCALARS: [ScalarFacet, FilterDim, (s: FilterableSong) => string[]][] = [
  ["vibes", "vibe", (s) => (s.vibe ? [s.vibe] : [])],
  ["tonalities", "tonality", (s) => (s.tonality ? s.tonality.split(/,\s*/).filter(Boolean) : [])],
  ["meters", "meter", (s) => (s.meter ? [s.meter] : [])],
];

// The same answer worked out from songs already in hand.
export function deriveSongFacets(songs: FilterableSong[], state: SongFilterState, hierarchy?: TagHierarchy | null): SongFacets {
  const expanded = expandFilterState(state, hierarchy);
  const tags = deriveFilterFacets(songs, state, hierarchy);
  const options: SongFacets["options"] = {};
  for (const dim of MULTI_FILTER_DIMS) {
    const used = tags[dim].filter((o) => o.count > 0);
    if (used.length) options[dim] = used;
  }
  for (const [key, dim, valuesOf] of SCALARS) {
    const counts = new Map<string, number>();
    for (const s of songs) {
      if (!songMatchesFilters(s, expanded, dim)) continue;
      for (const v of new Set(valuesOf(s))) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    if (counts.size) {
      options[key] = [...counts].map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count || (a.value < b.value ? -1 : 1));
    }
  }
  const years = songs.map((s) => s.year).filter((y): y is number => y !== null);
  return {
    total: songs.filter((s) => songMatchesFilters(s, expanded)).length,
    year_min: years.length ? Math.min(...years) : null,
    year_max: years.length ? Math.max(...years) : null,
    options,
  };
}

export type FacetTreeNode = FacetOption & { children?: FacetTreeNode[] };

// A tag filter's options with each tag's kinds under it. Selected tags are
// always listed, even when no song has them.
export function facetTree(options: FacetOption[], selected: Iterable<string>, dim: MultiFilterDim, hierarchy: TagHierarchy | null | undefined): FacetTreeNode[] {
  const byValue = new Map(options.map((o) => [o.value, o]));
  for (const value of selected) if (!byValue.has(value)) byValue.set(value, { value, count: 0 });
  const all = [...byValue.values()];
  const childrenOf = hierarchy?.[dim]?.children;
  const node = (o: FacetOption, above: string[]): FacetTreeNode => {
    const path = [...above, o.value];
    const kids = (childrenOf?.get(o.value) ?? []).filter((c) => !path.includes(c)).map((c) => byValue.get(c)).filter((c): c is FacetOption => !!c);
    return kids.length ? { ...o, children: orderFacets(kids, "count").map((k) => node(k, path)) } : { ...o };
  };
  return orderFacets(rootFacets(all, dim, hierarchy), "count").map((o) => node(o, []));
}
