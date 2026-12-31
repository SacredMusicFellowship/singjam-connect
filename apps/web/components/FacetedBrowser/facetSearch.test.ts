import { describe, expect, it } from "vitest";
import { findFacetOptions, orderOptions } from "./facetSearch";
import type { Facet } from "./FacetedBrowser.types";

const rockabilly = { value: "Rockabilly", count: 2 };
const facets: Facet[] = [
  { kind: "options", key: "genre", label: "Genre", selected: ["Folk"], options: [
    { value: "Rock", count: 9, children: [rockabilly] }, { value: "Americana", count: 4, children: [rockabilly] }, { value: "Folk", count: 7 },
  ] },
  { kind: "range", key: "year", label: "Year", min: null, max: null, from: "", to: "" },
  { kind: "options", key: "theme", label: "Theme", selected: [], options: [{ value: "Folklore", count: 8 }, { value: "Bedrock", count: 20 }] },
];

describe("findFacetOptions", () => {
  it("finds options in every filter, names that start with the text first", () => {
    expect(findFacetOptions(facets, " ROCK ").map((m) => m.value)).toEqual(["Rock", "Rockabilly", "Bedrock"]);
    expect(findFacetOptions(facets, "folk")).toEqual([
      { key: "theme", label: "Theme", value: "Folklore", count: 8, selected: false },
      { key: "genre", label: "Genre", value: "Folk", count: 7, selected: true },
    ]);
  });
  it("finds nothing for blank text", () => {
    expect(findFacetOptions(facets, "  ")).toEqual([]);
  });
});

describe("orderOptions", () => {
  it("orders each level, by count or A–Z", () => {
    const options = [{ value: "B", count: 1 }, { value: "C", count: 3, children: [{ value: "Z", count: 9 }, { value: "Y", count: 1 }] }, { value: "A", count: 2 }];
    expect(orderOptions(options, "az").map((o) => o.value)).toEqual(["A", "B", "C"]);
    expect(orderOptions(options, "az")[2].children!.map((o) => o.value)).toEqual(["Y", "Z"]);
    expect(orderOptions(options, "count").map((o) => o.value)).toEqual(["C", "A", "B"]);
  });
});
