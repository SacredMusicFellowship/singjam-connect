import { describe, expect, it } from "vitest";
import { hasHebrewScript, sefariaCandidates, sefariaFacts, transliterationKey } from "./sefaria";

describe("transliterationKey", () => {
  it("matches the usual spellings of one Hebrew title", () => {
    expect(transliterationKey("Lecha Dodi")).toBe(transliterationKey("Lekha Dodi"));
    expect(transliterationKey("Shalom Aleichem")).toBe(transliterationKey("Shalom alechem"));
    expect(transliterationKey("Ma'oz Tzur")).toBe(transliterationKey("Maoz Tzur"));
    expect(transliterationKey("Adon Olam")).not.toBe(transliterationKey("Seder Olam Rabbah"));
  });
});

describe("sefariaCandidates", () => {
  const refs = [
    "Seder Olam Rabbah",
    "Olat Reiyah, Adon Olam",
    "Metsudah Rosh Hashanah Machzor, Maariv, Adon Olam",
    "Siddur Sefard, Shabbat, Adon Olam",
    "Siddur Ashkenaz, Shabbat, Maariv, Adon Olam",
    "Siddur Ashkenaz, Shabbat, Maariv, Adon Olam",
  ];

  it("keeps refs named like the song, a standard siddur first, once each", () => {
    expect(sefariaCandidates(["Adon Olam"], refs)).toEqual([
      "Siddur Ashkenaz, Shabbat, Maariv, Adon Olam",
      "Siddur Sefard, Shabbat, Adon Olam",
      "Olat Reiyah, Adon Olam",
      "Metsudah Rosh Hashanah Machzor, Maariv, Adon Olam",
    ]);
  });

  it("puts a text standing alone before other books that print it", () => {
    expect(sefariaCandidates(["Lecha Dodi"], ["Shabbat Siddur Sefard Linear, Kabbalas Shabbos, Lecha Dodi", "Lekha Dodi"]))
      .toEqual(["Lekha Dodi", "Shabbat Siddur Sefard Linear, Kabbalas Shabbos, Lecha Dodi"]);
  });

  it("matches an alternate title, and nothing for a title too short to tell apart", () => {
    expect(sefariaCandidates(["Sabbath Song", "Tzur Mishelo"], ["Siddur Ashkenaz, Shabbat, Zemirot, Tzur Mishelo"])).toHaveLength(1);
    expect(sefariaCandidates(["Ei"], ["Siddur Ashkenaz, Ei"])).toEqual([]);
  });
});

describe("sefariaFacts", () => {
  it("takes the Hebrew title without vowel points and the siddur place it is said", () => {
    expect(sefariaFacts([
      { ref: "Lekha Dodi", heRef: "לְכָה דוֹדִי", categories: ["Liturgy", "Piyutim"] },
      { ref: "Siddur Ashkenaz, Shabbat, Kabbalat Shabbat, Lekha Dodi", heRef: "סידור אשכנז, שבת, קבלת שבת, לכה דודי", categories: ["Liturgy", "Siddur"] },
    ])).toEqual({
      url: "https://www.sefaria.org/Lekha_Dodi",
      hebrewTitle: "לכה דודי",
      citation: "Siddur Ashkenaz, Shabbat, Kabbalat Shabbat",
    });
  });

  it("gives no place for a piyut found only on its own", () => {
    expect(sefariaFacts([{ ref: "Shalom Aleichem", heRef: "שלום עליכם", categories: ["Liturgy", "Piyutim"] }]))
      .toMatchObject({ hebrewTitle: "שלום עליכם", citation: null });
  });

  it("ignores a commentary quoting the prayer", () => {
    expect(sefariaFacts([{ ref: "Olat Reiyah, Adon Olam", heRef: "עולת ראיה, אדון עולם", categories: ["Jewish Thought", "Modern", "Rav Kook"] }]))
      .toBeNull();
  });
});

describe("hasHebrewScript", () => {
  it("tells Hebrew letters from Latin and Arabic", () => {
    expect(hasHebrewScript("אליך")).toBe(true);
    expect(hasHebrewScript("Eilecha")).toBe(false);
    expect(hasHebrewScript("سَلَام")).toBe(false);
  });
});
