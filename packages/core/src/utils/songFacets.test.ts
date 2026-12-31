import { describe, expect, it } from "vitest";
import { deriveSongFacets, facetTree } from "./songFacets";
import { buildTagHierarchy, tagHierarchyFor, deriveFilterFacets, type FilterableSong, type SongFilterState } from "./songFilters";

const song = (o: Partial<FilterableSong> = {}): FilterableSong => ({
  genres: [], languages: [], themes: [], cultures: [], forms: [], occasions: [], communities: [], vibe: null, tonality: null, meter: null, year: null, ...o,
});
const state = (o: Partial<SongFilterState> = {}): SongFilterState => ({
  genres: new Set(), languages: new Set(), themes: new Set(), cultures: new Set(), forms: new Set(), occasions: new Set(), communities: new Set(),
  vibe: "", tonality: "", meter: "", yearMin: "", yearMax: "", ...o,
});
const h = buildTagHierarchy(
  ["Rock", "Classic Rock", "Folk", "Unused"].map((name) => ({ id: name, name, type: "genre" })),
  [{ tag_id: "Classic Rock", related_tag_id: "Rock", kind: "parent" }, { tag_id: "Unused", related_tag_id: "Folk", kind: "parent" }],
);
const songs = [
  song({ genres: ["Classic Rock"], vibe: "Banger", tonality: "Major, Dorian", year: 1971 }),
  song({ genres: ["Folk"], vibe: "Ballad", tonality: "Major", year: 1902 }),
  song({ genres: ["Folk"], vibe: "Banger", meter: "3/4" }),
];

describe("deriveSongFacets", () => {
  it("counts every filter, a parent covering its kinds, and the years the songs span", () => {
    expect(deriveSongFacets(songs, state(), h)).toEqual({
      total: 3, year_min: 1902, year_max: 1971,
      options: {
        genres: [{ value: "Folk", count: 2 }, { value: "Classic Rock", count: 1 }, { value: "Rock", count: 1 }],
        vibes: [{ value: "Banger", count: 2 }, { value: "Ballad", count: 1 }],
        tonalities: [{ value: "Major", count: 2 }, { value: "Dorian", count: 1 }],
        meters: [{ value: "3/4", count: 1 }],
      },
    });
  });

  it("counts a filter's own options as if it weren't set, and the others with it", () => {
    const got = deriveSongFacets(songs, state({ genres: new Set(["Rock"]) }), h);
    expect(got.total).toBe(1);
    expect(got.options.genres).toHaveLength(3);
    expect(got.options.vibes).toEqual([{ value: "Banger", count: 1 }]);
  });
});

describe("facetTree", () => {
  it("nests kinds under their parent, most songs first", () => {
    expect(facetTree(deriveSongFacets(songs, state(), h).options.genres!, [], "genres", h)).toEqual([
      { value: "Folk", count: 2 },
      { value: "Rock", count: 1, children: [{ value: "Classic Rock", count: 1 }] },
    ]);
  });
  it("keeps a selected tag no song has", () => {
    expect(facetTree([], ["Polka"], "genres", h)).toEqual([{ value: "Polka", count: 0 }]);
  });
});

describe("tagHierarchyFor", () => {
  it("keeps only the tags on offer and the links between them", () => {
    const small = tagHierarchyFor(deriveFilterFacets(songs, state(), h), h);
    expect([...small.genres!.children]).toEqual([["Rock", ["Classic Rock"]]]);
    expect([...small.genres!.parents]).toEqual([["Classic Rock", ["Rock"]]]);
  });
});
