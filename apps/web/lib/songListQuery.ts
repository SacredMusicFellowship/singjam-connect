import {
  countActiveFilters, DEFAULT_PAGE_SIZE, MULTI_FILTER_DIMS, PAGE_SIZES, SONG_SORT_LABEL,
  type MultiFilterDim, type PageSize, type SongFilterState, type SongSortBy,
} from "@singjam/core";

// What a song list shows, all of it kept in the address: a link shares it and Back returns to it.
export type SongListQuery = {
  filters: SongFilterState;
  sort: SongSortBy;
  hideMine: boolean;
  page: number;
  size: PageSize;
};

export const TAG_URL_PARAM: Record<MultiFilterDim, string> = {
  genres: "genre",
  forms: "form",
  occasions: "occasion",
  communities: "community",
  cultures: "culture",
  languages: "lang",
  themes: "theme",
};
const SCALAR_URL_PARAM = { vibe: "vibe", tonality: "tonality", meter: "meter", yearMin: "yrMin", yearMax: "yrMax" } as const;
const OWN_PARAMS = [...Object.values(TAG_URL_PARAM), ...Object.values(SCALAR_URL_PARAM), "sort", "mine", "page", "size"];

export const isYear = (v: string) => /^\d{1,4}$/.test(v);

export function noFilters(): SongFilterState {
  const tags = Object.fromEntries(MULTI_FILTER_DIMS.map((dim) => [dim, new Set<string>()])) as Record<MultiFilterDim, Set<string>>;
  return { ...tags, vibe: "", tonality: "", meter: "", yearMin: "", yearMax: "" };
}

// Anything unreadable in the address is ignored, never sent to the database.
export function parseSongListQuery(search: string): SongListQuery {
  const params = new URLSearchParams(search);
  const filters = noFilters();
  for (const dim of MULTI_FILTER_DIMS) filters[dim] = new Set(params.getAll(TAG_URL_PARAM[dim]).filter(Boolean));
  for (const key of ["vibe", "tonality", "meter"] as const) filters[key] = params.get(SCALAR_URL_PARAM[key]) ?? "";
  for (const key of ["yearMin", "yearMax"] as const) {
    const year = params.get(SCALAR_URL_PARAM[key]) ?? "";
    filters[key] = isYear(year) ? year : "";
  }
  const sort = params.get("sort") ?? "";
  const page = params.get("page") ?? "";
  const size = Number(params.get("size"));
  return {
    filters,
    sort: Object.hasOwn(SONG_SORT_LABEL, sort) ? (sort as SongSortBy) : "popularity",
    hideMine: params.get("mine") === "hide",
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    size: PAGE_SIZES.find((s) => s === size) ?? DEFAULT_PAGE_SIZE,
  };
}

// The address for a query, keeping any parameters that aren't the list's own.
export function songListSearch(query: SongListQuery, search: string): string {
  const params = new URLSearchParams(search);
  for (const key of OWN_PARAMS) params.delete(key);
  for (const dim of MULTI_FILTER_DIMS) for (const v of query.filters[dim]) params.append(TAG_URL_PARAM[dim], v);
  for (const key of ["vibe", "tonality", "meter", "yearMin", "yearMax"] as const) {
    if (query.filters[key]) params.set(SCALAR_URL_PARAM[key], query.filters[key]);
  }
  if (query.sort !== "popularity") params.set("sort", query.sort);
  if (query.hideMine) params.set("mine", "hide");
  if (query.page > 1) params.set("page", String(query.page));
  if (query.size !== DEFAULT_PAGE_SIZE) params.set("size", String(query.size));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const isNarrowed = (q: SongListQuery) => q.hideMine || countActiveFilters(q.filters) > 0;
