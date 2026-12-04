import { describe, expect, it } from "vitest";
import { hasHebrewScript, hebrewSounds, sefariaCandidates, sefariaFacts, sefariaPassageRef, transliterationKey, verseHoldsWords } from "./sefaria";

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
  it("takes the Hebrew title without vowel points and where in the service it is said", () => {
    expect(sefariaFacts([
      { ref: "Lekha Dodi", heRef: "לְכָה דוֹדִי", categories: ["Liturgy", "Piyutim"] },
      { ref: "Siddur Ashkenaz, Shabbat, Kabbalat Shabbat, Lekha Dodi", heRef: "סידור אשכנז, שבת, קבלת שבת, לכה דודי", categories: ["Liturgy", "Siddur"] },
    ])).toEqual({
      url: "https://www.sefaria.org/Lekha_Dodi",
      hebrewTitle: "לכה דודי",
      citation: "Shabbat, Kabbalat Shabbat",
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

describe("verseHoldsWords", () => {
  const PSALM_133_1 = "שִׁ֥יר הַֽמַּעֲל֗וֹת לְדָ֫וִ֥ד הִנֵּ֣ה מַה־טּ֭וֹב וּמַה־נָּעִ֑ים שֶׁ֖בֶת אַחִ֣ים גַּם־יָֽחַד׃";
  const PSALM_121_1 = "שִׁ֗יר לַֽמַּֽעֲל֫וֹת אֶשָּׂ֣א עֵ֭ינַי אֶל־הֶהָרִ֑ים מֵ֝אַ֗יִן יָבֹ֥א עֶזְרִֽי׃";
  const PROVERBS_3_18 = "עֵץ־חַיִּ֣ים הִ֭יא לַמַּחֲזִיקִ֣ים בָּ֑הּ וְֽתֹמְכֶ֥יהָ מְאֻשָּֽׁר׃ {פ}";
  const PSALM_30_9 = "אֵלֶ֣יךָ יְהֹוָ֣ה אֶקְרָ֑א וְאֶל־אֲ֝דֹנָ֗י אֶתְחַנָּֽן׃";

  it("finds a transliterated first line in the verse it quotes", () => {
    expect(verseHoldsWords(PSALM_133_1, ["Hinei ma tov uma na'im shevet achim gam yachad"])).toBe(true);
    expect(verseHoldsWords(PSALM_133_1, ["Hineh mah tov u'mah nayim"])).toBe(true);
    expect(verseHoldsWords(PSALM_121_1, ["Esa einai el heharim, me'ayin yavo ezri"])).toBe(true);
    expect(verseHoldsWords(PROVERBS_3_18, ["Etz chayim hi lamachazikim bah"])).toBe(true);
  });

  it("leaves out the divine name, read aloud as Hashem or Adonai", () => {
    expect(verseHoldsWords(PSALM_30_9, ["Eilecha Hashem ekra v'el Hashem etchanan"])).toBe(true);
  });

  it("rejects a verse the words don't come from", () => {
    expect(verseHoldsWords(PSALM_121_1, ["Hinei ma tov uma na'im shevet achim gam yachad"])).toBe(false);
    expect(verseHoldsWords(PSALM_133_1, ["Esa einai el heharim, me'ayin yavo ezri"])).toBe(false);
    expect(verseHoldsWords(PROVERBS_3_18, ["Oseh shalom bimromav"])).toBe(false);
  });

  it("won't decide from words too short to tell apart", () => {
    expect(verseHoldsWords(PSALM_30_9, ["Eilecha"])).toBe(false);
  });
});

describe("sefariaPassageRef", () => {
  it("names books and verse ranges as Sefaria does", () => {
    expect(sefariaPassageRef({ book: "Psalms", chapter_start: 133, verse_start: 1 })).toBe("Psalms 133:1");
    expect(sefariaPassageRef({ book: "1 Samuel", chapter_start: 2, verse_start: 1, verse_end: 2 })).toBe("I Samuel 2:1-2");
    expect(sefariaPassageRef({ book: "Psalms", chapter_start: 150, verse_start: null })).toBe("Psalms 150");
  });
});

describe("hebrewSounds", () => {
  it("drops markup from Sefaria's text, and stays fast on stray angle brackets", () => {
    expect(hebrewSounds("<b>אֲדוֹן עוֹלָם</b>")).toBe(hebrewSounds("אדון עולם"));
    const start = Date.now();
    hebrewSounds("<".repeat(50_000));
    expect(Date.now() - start).toBeLessThan(500);
  });
});
