import { describe, expect, it } from "vitest";
import { nliCandidates, nliComposer, nliComposers, sameComposer } from "./nli";

const hi = <T,>(v: T) => ({ v, c: "high" as const });

describe("nliComposer", () => {
  it("reads a composer credit in Hebrew or English, given name first", () => {
    expect(nliComposer("הירש, נורית, 1942- מלחין מחבר$$Qהירש, נורית, 1942-")).toBe("נורית הירש");
    expect(nliComposer("Debbie Friedman composer author performer$$QFriedman, Debbie")).toBe("Debbie Friedman");
    expect(nliComposer("Flory Jagoda composer$$QJagoda, Flory")).toBe("Flory Jagoda");
  });

  it("skips anyone credited for something else", () => {
    expect(nliComposer("נגרי, בני, 1950-2019  (מעבד מוזיקלי)  $$Qנגרי, בני, 1950-2019")).toBeNull();
    expect(nliComposer("Jacobson, Joshua R.  (arranger of music)  $$QJacobson, Joshua R.")).toBeNull();
    expect(nliComposer("Flory Jagoda$$QJagoda, Flory")).toBeNull();
  });
});

describe("nliComposers", () => {
  const records = [
    { title: "עושה שלום .[דף שיר].", people: ["הירש, נורית, 1942- מלחין$$Qהירש, נורית, 1942-", "פסטיבל הזמר החסידי"] },
    { title: "עושה שלום", people: ["הירש, נורית, 1942- מלחין מחבר$$Qהירש, נורית, 1942-", "כספי, צביקה, 1938-2012  (מעבד מוזיקלי)  $$Qכספי, צביקה, 1938-2012"] },
    { title: "Or shalom : songs of the heart / by Shir Hadash.", people: ["Myrna Rabinowitz composer singer performer$$QRabinowitz, Myrna"] },
  ];

  it("takes composers only from records of the song itself, in either script", () => {
    expect(nliComposers(records, "Oseh Shalom")).toEqual(["נורית הירש"]);
  });

  it("reads each title a record goes by, without subtitle or credits", () => {
    const score = { title: "Eight candles for Chanukah = Ocho kandelikas : for solo voice, TTBB choir / by Flory Jagoda.", people: ["Flory Jagoda composer$$QJagoda, Flory"] };
    expect(nliComposers([score], "Ocho Kandelikas")).toEqual(["Flory Jagoda"]);
  });

  it("finds nothing on albums that merely include the song", () => {
    expect(nliComposers(records, "Or Shalom Medley")).toEqual([]);
  });
});

describe("sameComposer", () => {
  it("matches a Hebrew credit to the name a model gives in English", () => {
    expect(sameComposer("Nurit Hirsh", "נורית הירש")).toBe(true);
    expect(sameComposer("Nurit Hirsch", "נורית הירש")).toBe(true);
    expect(sameComposer("Debbie Friedman", "נורית הירש")).toBe(false);
    expect(sameComposer("Debbie Friedman", "Debbie Friedman")).toBe(true);
  });
});

describe("nliCandidates", () => {
  it("checks the composers models name for a Jewish song, however sure, never Traditional", () => {
    expect(nliCandidates(
      { communities: hi(["Jewish"]), composers: hi(["Nurit Hirsh"]) },
      { languages: hi(["Hebrew"]), composers: { v: ["Debbie Friedman"], c: "low" } },
    )).toEqual(["Nurit Hirsh", "Debbie Friedman"]);
    expect(nliCandidates({ communities: hi(["Chabad"]), composers: hi(["Traditional"]) }, null)).toEqual([]);
  });

  it("asks nothing about a song neither model places in Jewish or Israeli music", () => {
    expect(nliCandidates({ genres: hi(["Pop"]), composers: hi(["Carole King"]) }, { languages: hi(["English"]) })).toEqual([]);
  });
});

describe("nliCandidates — the song's own tags", () => {
  it("checks a composer for a song already tagged Jewish, though neither model was asked", () => {
    expect(nliCandidates({ composers: hi(["Nurit Hirsh"]) }, null, ["Sacred", "Jewish"])).toEqual(["Nurit Hirsh"]);
  });  it("also checks the writers typed when adding, once the song is placed in Jewish music", () => {
    expect(nliCandidates(null, null, ["Jewish"], ["Mara Quill"])).toEqual(["Mara Quill"]);
    expect(nliCandidates(null, null, [], ["Mara Quill"])).toEqual([]);
  });
});
