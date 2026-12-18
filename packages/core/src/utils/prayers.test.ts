import { describe, expect, it } from "vitest";
import { prayerFamily, prayerTree, type Prayer } from "./prayers";

const p = (id: string, parent_id: string | null, sort: number, tradition: Prayer["tradition"] = "christian"): Prayer =>
  ({ id, slug: id, name: id, aliases: [], tradition, parent_id, sort, notes: null });

const prayers = [p("canticles", null, 2), p("mass", null, 1), p("te-deum", "canticles", 4), p("magnificat", "canticles", 1), p("kyrie", "mass", 1), p("shabbat", null, 1, "jewish")];

describe("prayerTree", () => {
  it("puts each prayer under its group in order, with its depth, for one tradition", () => {
    expect(prayerTree(prayers, "christian").map(({ prayer, depth }) => `${depth}:${prayer.id}`))
      .toEqual(["0:mass", "1:kyrie", "0:canticles", "1:magnificat", "1:te-deum"]);
  });
});

describe("prayerFamily", () => {
  it("is a prayer and every prayer under it", () => {
    expect([...prayerFamily(prayers, "canticles")].sort()).toEqual(["canticles", "magnificat", "te-deum"]);
  });
});
