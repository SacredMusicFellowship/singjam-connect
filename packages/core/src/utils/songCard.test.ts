import { describe, expect, it } from "vitest";
import { matchedAlternateTitles, songCardPills, tagSlug } from "./songCard";

describe("tagSlug", () => {
  it("matches the database's slugs", () => {
    expect(tagSlug("Hip-Hop & Rap")).toBe("hip-hop-and-rap");
    expect(tagSlug("Shabbat table (zemirot)")).toBe("shabbat-table-zemirot");
    expect(tagSlug("Māori")).toBe("maori");
    expect(tagSlug("Black Church (US)")).toBe("black-church-us");
  });
  it("finishes quickly on a long run of dashes", () => {
    const start = performance.now();
    expect(tagSlug("-".repeat(50_000) + "a" + "-".repeat(50_000) + "!b" + " -".repeat(50_000))).toBe("a-b");
    expect(performance.now() - start).toBeLessThan(500);
  });
});
// Each expected slug is what the database's tag_slug() (migration 202) returned
// for the name: card pills build tag links in TS, so the two must agree. All
// 426 tags matched when this was written. Rerun these through tag_slug() if
// either side changes.
describe("tagSlug matches the database's tag_slug()", () => {
  const fromSql: [string, string][] = [
    ["Ḥasidic", "hasidic"], ["Ça ira — Révolution", "ca-ira-revolution"], ["  Leading & trailing  ", "leading-and-trailing"],
    ["Children's Music", "children-s-music"], ["R&B", "r-and-b"], ["Ōtsu", "otsu"], ["Zoë's Ståndchen", "zoe-s-standchen"],
    ["Rock/Pop", "rock-pop"], ["Ǆ digraph", "dz-digraph"], ["日本 Folk", "folk"], ["Øresund", "resund"], ["Straße", "stra-e"],
    ["Friday night (Kabbalat Shabbat)", "friday-night-kabbalat-shabbat"], ["Māori", "maori"],
  ];
  it.each(fromSql)("%s", (name, slug) => expect(tagSlug(name)).toBe(slug));
});


describe("songCardPills", () => {
  it("puts form, occasion, genre, community and a non-English language first, one of each", () => {
    expect(songCardPills({ forms: ["Psalm setting"], genres: ["Folk"], communities: ["Jewish"], languages: ["Hebrew"] }).map((p) => p.name))
      .toEqual(["Psalm setting", "Folk", "Jewish"]);
    expect(songCardPills({ forms: ["Hymn"], genres: ["Gospel"], languages: ["English"] }).map((p) => p.name)).toEqual(["Hymn", "Gospel"]);
  });
  it("fills with more of a kind when there's room", () => {
    expect(songCardPills({ genres: ["Classic Rock", "Folk Rock", "Rock", "Pop"] }).map((p) => p.name)).toEqual(["Classic Rock", "Folk Rock", "Rock"]);
  });
  it("carries the type and slug for links", () => {
    expect(songCardPills({ communities: ["Rising Song (Hadar)"] })[0]).toEqual({ type: "community", name: "Rising Song (Hadar)", slug: "rising-song-hadar" });
  });
});

describe("matchedAlternateTitles", () => {
  it("shows an alternate title only when the search matched it and not the title", () => {
    expect(matchedAlternateTitles(["Nettleton"], "nettle", "Come Thou Fount of Every Blessing")).toEqual(["Nettleton"]);
    expect(matchedAlternateTitles(["Nettleton"], "fount", "Come Thou Fount of Every Blessing")).toEqual([]);
    expect(matchedAlternateTitles(["Nettleton"], "", "Come Thou Fount")).toEqual([]);
  });

  it("matches a title in another script, with or without vowel points", () => {
    expect(matchedAlternateTitles(["Sholom Aleichem", "שלום עליכם"], "שָׁלוֹם", "Shalom Aleichem")).toEqual(["שלום עליכם"]);
    expect(matchedAlternateTitles(["Χριστὸς ἀνέστη"], "χριστος", "Christ Is Risen")).toEqual(["Χριστὸς ἀνέστη"]);
  });
});
