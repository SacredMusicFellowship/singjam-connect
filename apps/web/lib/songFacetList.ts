import { facetTree, MULTI_FILTER_DIMS, type MultiFilterDim, type SongFacets, type SongFilterState, type TagHierarchy } from "@singjam/core";
import type { Facet } from "@/components/FacetedBrowser/FacetedBrowser.types";
import { isYear } from "@/lib/songListQuery";

const TAG_LABEL: Record<MultiFilterDim, string> = {
  genres: "Genre", forms: "Form", occasions: "Occasion", communities: "Community", cultures: "Culture", languages: "Language", themes: "Theme",
};
const SCALARS = [
  { key: "vibe", from: "vibes", label: "Vibe" },
  { key: "tonality", from: "tonalities", label: "Tonality" },
  { key: "meter", from: "meters", label: "Meter" },
] as const;

const isTagDim = (key: string): key is MultiFilterDim => (MULTI_FILTER_DIMS as readonly string[]).includes(key);
const isScalar = (key: string): key is (typeof SCALARS)[number]["key"] => SCALARS.some((s) => s.key === key);

// Song filters as the faceted browser shows them.
export function songFacetList(facets: SongFacets, filters: SongFilterState, hierarchy: TagHierarchy | null): Facet[] {
  const list: Facet[] = [];
  for (const dim of MULTI_FILTER_DIMS) {
    const options = facetTree(facets.options[dim] ?? [], filters[dim], dim, hierarchy);
    if (options.length) list.push({ kind: "options", key: dim, label: TAG_LABEL[dim], options, selected: [...filters[dim]] });
  }
  if (facets.year_min !== null || filters.yearMin || filters.yearMax) {
    list.push({ kind: "range", key: "year", label: "Year", min: facets.year_min, max: facets.year_max, from: filters.yearMin, to: filters.yearMax });
  }
  for (const { key, from, label } of SCALARS) {
    const options = [...(facets.options[from] ?? [])];
    const value = filters[key];
    if (value && !options.some((o) => o.value === value)) options.push({ value, count: 0 });
    if (options.length) list.push({ kind: "options", key, label, options, selected: value ? [value] : [] });
  }
  return list;
}

// Vibe, tonality and meter take one value each, so picking another replaces it.
export function toggleSongFacet(filters: SongFilterState, key: string, value: string): SongFilterState {
  if (isTagDim(key)) {
    const next = new Set(filters[key]);
    if (!next.delete(value)) next.add(value);
    return { ...filters, [key]: next };
  }
  return isScalar(key) ? { ...filters, [key]: filters[key] === value ? "" : value } : filters;
}

export const setYears = (filters: SongFilterState, from: string, to: string): SongFilterState =>
  ({ ...filters, yearMin: isYear(from) ? from : "", yearMax: isYear(to) ? to : "" });
