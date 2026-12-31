import { describe, expect, it } from "vitest";
import { facetSchema } from "@/components/FacetedBrowser/FacetedBrowser.schema";
import { setYears, songFacetList, toggleSongFacet } from "./songFacetList";
import { noFilters } from "./songListQuery";

const facets = {
  total: 3, year_min: 1902, year_max: 1971,
  options: { genres: [{ value: "Folk", count: 2 }], vibes: [{ value: "Ballad", count: 1 }] },
};

describe("songFacetList", () => {
  it("lists only the filters with something to offer, in the panel's order", () => {
    const list = songFacetList(facets, noFilters(), null);
    expect(list.map((f) => f.label)).toEqual(["Genre", "Year", "Vibe"]);
    for (const f of list) expect(facetSchema.safeParse(f).success).toBe(true);
  });

  it("keeps a chosen value no song has, so it can be taken off", () => {
    const filters = { ...noFilters(), forms: new Set(["Round"]), meter: "5/4" };
    const list = songFacetList(facets, filters, null);
    expect(list.find((f) => f.key === "forms")).toMatchObject({ options: [{ value: "Round", count: 0 }], selected: ["Round"] });
    expect(list.find((f) => f.key === "meter")).toMatchObject({ options: [{ value: "5/4", count: 0 }], selected: ["5/4"] });
  });
});

describe("changing a filter", () => {
  it("adds and removes tags, and swaps a vibe", () => {
    const one = toggleSongFacet(noFilters(), "genres", "Folk");
    expect([...toggleSongFacet(one, "genres", "Rock").genres]).toEqual(["Folk", "Rock"]);
    expect(toggleSongFacet(one, "genres", "Folk").genres.size).toBe(0);
    const ballad = toggleSongFacet(noFilters(), "vibe", "Ballad");
    expect(toggleSongFacet(ballad, "vibe", "Banger").vibe).toBe("Banger");
    expect(toggleSongFacet(ballad, "vibe", "Ballad").vibe).toBe("");
  });

  it("ignores a year it can't read", () => {
    expect(setYears(noFilters(), "1900", "soon")).toMatchObject({ yearMin: "1900", yearMax: "" });
  });
});
