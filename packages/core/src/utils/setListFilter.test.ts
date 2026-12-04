import { describe, expect, it } from "vitest";
import { filterAndSortSets } from "./setListFilter";

const sets = [
  { id: "3", name: "Friday gig", description: "Porch songs", jam_name: null },
  { id: "1", name: "Ásmund's ballads", description: null, jam_name: "Spring Sing" },
  { id: "2", name: "carols", description: null, ownerName: "Rina Vale" },
  { id: "0", name: "Carols", description: null },
];

describe("filterAndSortSets", () => {
  it("keeps the server's newest-first order with no query", () => {
    expect(filterAndSortSets(sets, "", "newest").map((s) => s.id)).toEqual(["3", "1", "2", "0"]);
  });

  it("matches name, description, jam and owner, ignoring case and accents", () => {
    expect(filterAndSortSets(sets, "porch", "newest").map((s) => s.id)).toEqual(["3"]);
    expect(filterAndSortSets(sets, "spring", "newest").map((s) => s.id)).toEqual(["1"]);
    expect(filterAndSortSets(sets, "asmund", "newest").map((s) => s.id)).toEqual(["1"]);
    expect(filterAndSortSets(sets, "rina", "newest").map((s) => s.id)).toEqual(["2"]);
    expect(filterAndSortSets(sets, "friday songs", "newest").map((s) => s.id)).toEqual(["3"]);
    expect(filterAndSortSets(sets, "nothing here", "newest")).toEqual([]);
  });

  it("sorts A–Z ignoring case and accents, with id breaking ties", () => {
    expect(filterAndSortSets(sets, "", "az").map((s) => s.id)).toEqual(["1", "0", "2", "3"]);
  });

  it("sorts Z–A as the exact reverse of A–Z", () => {
    expect(filterAndSortSets(sets, "", "za").map((s) => s.id)).toEqual(["3", "2", "0", "1"]);
  });

  it("does not reorder the array it was given", () => {
    const input = [...sets];
    filterAndSortSets(input, "", "az");
    expect(input).toEqual(sets);
  });
});
