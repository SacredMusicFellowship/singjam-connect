import { describe, expect, it } from "vitest";
import { catalogChanges, hymnaryTunePublication, reviewCatalog, type CatalogSources } from "./catalogReview";

const none: CatalogSources = { gpt: null, claude: null };
const sure = <T>(v: T) => ({ v, c: "high" as const });

describe("reviewCatalog", () => {
  it("pre-ticks a Hebrew title Sefaria and a model agree on, vowel points aside", () => {
    const [title] = reviewCatalog("text", {
      ...none,
      gpt: { original_title: sure("שָׁלוֹם עֲלֵיכֶם") },
      sefaria: { hebrewTitle: "שלום עליכם", url: "https://www.sefaria.org/Shalom_Aleichem" },
    });
    expect(title).toEqual({ field: "original_title", value: "שלום עליכם", agreed: true, source: null });
  });

  it("offers one source's answer unticked, naming the source", () => {
    const out = reviewCatalog("text", { ...none, hymnaryText: { firstLine: "O God, our help in ages past,", authors: ["Isaac Watts"], url: "https://hymnary.org/text/x" } });
    expect(out).toEqual([
      { field: "first_line", value: "O God, our help in ages past", agreed: false, source: { name: "Hymnary", url: "https://hymnary.org/text/x" } },
      { field: "authors", value: ["Isaac Watts"], agreed: false, source: { name: "Hymnary", url: "https://hymnary.org/text/x" } },
    ]);
  });

  it("marks one model's answer unconfirmed, and two models agreeing as agreed", () => {
    expect(reviewCatalog("tune", { ...none, gpt: { year: sure(1813) } })).toEqual([{ field: "year", value: 1813, agreed: false, source: "unconfirmed" }]);
    expect(reviewCatalog("tune", { gpt: { year: sure(1813) }, claude: { year: sure(1813) } })[0]).toMatchObject({ field: "year", agreed: true });
  });

  it("asks for high confidence on names and years", () => {
    expect(reviewCatalog("tune", { gpt: { composers: { v: ["Asahel Nettleton"], c: "medium" } }, claude: null })).toEqual([]);
  });

  it("matches people despite middle initials, and meters despite spacing", () => {
    const out = reviewCatalog("tune", {
      gpt: { composers: sure(["John Wyeth"]), meter: sure("8.7.8.7 D") },
      claude: null,
      hymnaryTune: { composers: ["John Wyeth"], meter: "87 87 D", url: "https://hymnary.org/tune/nettleton" },
    });
    expect(out.map((s) => [s.field, s.agreed])).toEqual([["meter", true], ["composers", true]]);
  });

  it("keeps a text's kind to the allowed list", () => {
    expect(reviewCatalog("text", { gpt: { kind: sure("psalm") }, claude: { kind: sure("psalm") } })).toEqual([]);
  });

  it("agrees on the aliases two sources name, and never on prose", () => {
    const out = reviewCatalog("prayer", {
      gpt: { aliases: sure(["Mourner's Kaddish", "Kaddish Yatom"]), notes: sure("A prayer.") },
      claude: { aliases: sure(["Kaddish Yatom"]), notes: sure("A prayer.") },
      wikipedia: { notes: "The Kaddish is a hymn of praises to God.", alternate_titles: [], title: "Kaddish", url: "https://en.wikipedia.org/wiki/Kaddish" },
    });
    expect(out).toEqual([
      { field: "aliases", value: ["Kaddish Yatom"], agreed: true, source: null },
      { field: "notes", value: "The Kaddish is a hymn of praises to God.", agreed: false, source: { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Kaddish" } },
    ]);
  });
});

describe("catalogChanges", () => {
  it("drops what's already there and keeps only new aliases", () => {
    const s = reviewCatalog("prayer", { gpt: { aliases: sure(["Kaddish Yatom", "Mourner's Kaddish"]) }, claude: { aliases: sure(["Kaddish Yatom", "Mourner's Kaddish"]) } });
    expect(catalogChanges(s, { aliases: ["Mourners Kaddish"] })).toEqual([{ field: "aliases", value: ["Kaddish Yatom"], agreed: true, source: null }]);
    const t = reviewCatalog("tune", { gpt: { meter: sure("8.7.8.7 D"), year: sure(1813) }, claude: null });
    expect(catalogChanges(t, { meter: "8.7.8.7.D", year: 1813 })).toEqual([]);
  });
});

describe("hymnaryTunePublication", () => {
  it("splits a hymnal and its year, and ignores a folk melody's note", () => {
    expect(hymnaryTunePublication("Wyeth's <i>Repository of Sacred Music, Part Second, </i>1813")).toEqual({ published_in: "Wyeth's Repository of Sacred Music, Part Second", year: 1813 });
    expect(hymnaryTunePublication("Irish melody")).toEqual({});
    expect(hymnaryTunePublication("The Sacred Harp")).toEqual({ published_in: "The Sacred Harp" });
    expect(hymnaryTunePublication(undefined)).toEqual({});
    expect(hymnaryTunePublication("<<script>alert(1)</script>Harp")).toEqual({ published_in: "alert(1)Harp" });
    expect(hymnaryTunePublication("<".repeat(50_000) + "x").published_in).toBe("x");
    expect(hymnaryTunePublication("Southern Harmony (1835)")).toEqual({ published_in: "Southern Harmony", year: 1835 });
    expect(hymnaryTunePublication("Book 21835")).toEqual({ published_in: "Book 21835" });
    expect(hymnaryTunePublication("x" + "\t".repeat(50_000) + "y").published_in).toBe("x y");
  });
});
