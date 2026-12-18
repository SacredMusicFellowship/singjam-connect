import { describe, expect, it } from "vitest";
import { bylineCredits, cardRowText, songCardCredits, songCardIdentity, songOrigin, songRowText, traditionalCredit, songSubtitle, songSubtitleText } from "./songSubtitle";

describe("songSubtitle", () => {
  it("names the show when the song is from one", () => {
    expect(songSubtitle(["The Wizard of Oz"], "Judy Garland")).toEqual({ kind: "production", text: "The Wizard of Oz" });
    expect(songSubtitle(["Pitch Perfect", "Glee"], null)).toEqual({ kind: "production", text: "Pitch Perfect, Glee" });
  });
  it("falls back to the artist", () => {
    expect(songSubtitle([], "The Beatles")).toEqual({ kind: "artist", text: "The Beatles" });
    expect(songSubtitle(undefined, "  Jolene Fan  ")).toEqual({ kind: "artist", text: "Jolene Fan" });
  });
  it("is empty when there's neither", () => {
    expect(songSubtitle([], null)).toBeNull();
    expect(songSubtitle([""], "  ")).toBeNull();
  });
  it("has a plain-text form", () => {
    expect(songSubtitleText(["Hamilton"], "Lin-Manuel Miranda")).toBe("from Hamilton");
    expect(songSubtitleText([], "Dolly Parton")).toBe("Dolly Parton");
    expect(songSubtitleText(null, null)).toBeNull();
  });
});

describe("songCardIdentity", () => {
  it("prefers the tune, then the scripture, then the first line, linking tune, scripture and text pages", () => {
    expect(songCardIdentity({ tune: "Nettleton", tune_slug: "nettleton", first_line: "Come, thou Fount" }, "Come Thou Fount"))
      .toEqual({ lead: "Tune: ", text: "Nettleton", link: { kind: "tune", key: "nettleton" } });
    expect(songCardIdentity({ source: { book: "Psalms", chapter_start: 133, verse_start: 1 }, text_slug: "hinei-ma-tov" }, "Hinei Ma Tov"))
      .toEqual({ text: "Psalm 133:1", link: { kind: "scripture", key: "psalms/133" } });
    expect(songCardIdentity({ source: { book: "Psalms", chapter_start: 90, verse_start: null, relation: "metrical" }, text_slug: "o-god" }, "O God, Our Help"))
      .toEqual({ text: "After Psalm 90", link: { kind: "scripture", key: "psalms/90" } });
    expect(songCardIdentity({ source: { book: null, chapter_start: null, verse_start: null, citation: "Amidah; Kaddish" }, text_slug: "oseh-shalom" }, "Oseh Shalom"))
      .toEqual({ text: "Amidah; Kaddish", link: { kind: "text", key: "oseh-shalom" } });
    expect(songCardIdentity({ first_line: "Oh Shenandoah, I long to see you," }, "Shenandoah"))
      .toEqual({ text: "“Oh Shenandoah, I long to see you…”", link: null });
  });
  it("skips a first line that only repeats the title", () => {
    expect(songCardIdentity({ first_line: "Come, thou Fount of every blessing," }, "Come Thou Fount of Every Blessing")).toBeNull();
    expect(songCardIdentity(null, "Anything")).toBeNull();
  });
});

describe("songCardCredits", () => {
  const recordingArtists = [{ name: "Isaac Zones", year: 2015 }];
  it("puts writers after the title and recordings under it for a song known by its recording", () => {
    const c = songCardCredits({ title: "Moondance", byline: "Van Morrison", displayArtist: "Van Morrison", composers: ["Van Morrison"], cultures: [], recordingArtists: [{ name: "Van Morrison", year: 1967 }] });
    expect(c.writers).toEqual([{ text: "V. Morrison", link: { kind: "person", key: "Van Morrison" } }]);
    expect(c.line).toEqual([{ text: "Van Morrison", suffix: " (1967)", link: { kind: "artist", key: "Van Morrison" } }]);
  });
  it("lets an explicit known-by-recording choice override the byline either way", () => {
    const base = { title: "Amazing Grace", byline: "Judy Collins", displayArtist: "Judy Collins", composers: ["John Newton"], cultures: [], recordingArtists: [{ name: "Judy Collins", year: 1970 }], identity: { tune: "New Britain", tune_slug: "new-britain" } };
    expect(songCardCredits({ ...base, knownByRecording: false }).line).toEqual([{ lead: "Tune: ", text: "New Britain", link: { kind: "tune", key: "new-britain" } }]);
    expect(songCardCredits({ ...base, byline: "John Newton", knownByRecording: true }).line).toEqual([{ text: "Judy Collins", suffix: " (1970)", link: { kind: "artist", key: "Judy Collins" } }]);
    expect(songCardCredits({ ...base, byline: "John Newton", knownByRecording: null }).line[0].text).toBe("New Britain");
  });
  it("treats a row from before byline existed as known by its recording", () => {
    expect(songCardCredits({ title: "x", displayArtist: "Van Morrison", composers: [], cultures: [], recordingArtists: null }).line).toEqual([{ text: "Van Morrison", link: null }]);
  });
  it("leaves Traditional to the tune line when the song has a named tune", () => {
    const c = songCardCredits({ title: "Come Thou Fount of Every Blessing", byline: "Robert Robinson", displayArtist: "Sufjan Stevens", composers: ["Robert Robinson", "Traditional"], cultures: ["American", "English"], recordingArtists, identity: { tune: "Nettleton", tune_slug: "nettleton" } });
    expect(c.writers).toEqual([{ text: "R. Robinson", link: { kind: "person", key: "Robert Robinson" } }]);
    expect(c.line).toEqual([{ lead: "Tune: ", text: "Nettleton", link: { kind: "tune", key: "nettleton" } }]);
  });
  it("names one culture for a traditional song, linked to that culture's traditional songs", () => {
    const c = songCardCredits({ title: "Rio Grande", byline: "Traditional English", displayArtist: null, composers: ["Traditional"], cultures: ["English", "American"], recordingArtists: [], identity: { first_line: "Oh, say were you ever in Rio Grande?" } });
    expect(c.writers).toEqual([{ text: "Trad. English", link: { kind: "culture", key: "English", traditional: true } }]);
    expect(c.line).toEqual([{ text: "“Oh, say were you ever in Rio Grande…”", link: null }]);
  });
  describe("a chosen card line", () => {
    const base = {
      title: "This Land Is Your Land", byline: "Woody Guthrie", displayArtist: "Woody Guthrie", composers: ["Woody Guthrie", "Traditional"], cultures: ["American"],
      recordingArtists: [{ name: "Woody Guthrie", year: 1944 }],
      identity: { tune: "Old Hymn", tune_slug: "old-hymn", source: null, first_line: "As I was walking that ribbon of highway" },
    };
    it("shows the recordings, overriding the byline", () => {
      expect(songCardCredits({ ...base, cardLine: "recordings" }).line.map((c) => c.text)).toEqual(["Woody Guthrie"]);
    });
    it("puts the writers in full under the title and keeps them in brackets", () => {
      const c = songCardCredits({ ...base, cardLine: "writers" });
      expect(c.writers.map((w) => w.text)).toEqual(["W. Guthrie"]); // its tune carries "Traditional"
      expect(c.line).toEqual([
        { text: "Traditional American", link: { kind: "culture", key: "American", traditional: true } },
        { text: "Woody Guthrie", link: { kind: "person", key: "Woody Guthrie" } },
      ]);
    });
    it("shows a chosen first line even when it repeats the title", () => {
      const sevivon = { title: "Sevivon Sov, Sov, Sov", byline: "Traditional Jewish", displayArtist: null, composers: ["Traditional"], cultures: [], recordingArtists: [], identity: { first_line: "Sevivon sov sov sov" } };
      expect(songCardCredits({ ...sevivon, cardLine: "first_line" }).line).toEqual([{ text: "“Sevivon sov sov sov…”", link: null }]);
      expect(songCardCredits({ ...sevivon, cardLine: null, knownByRecording: false }).line).toEqual([]);
    });
    it("shows only the chosen one of tune, scripture and first line, or nothing", () => {
      expect(songCardCredits({ ...base, cardLine: "tune" }).line[0].text).toBe("Old Hymn");
      expect(songCardCredits({ ...base, cardLine: "first_line" }).line[0].text).toBe("“As I was walking that ribbon of highway…”");
      expect(songCardCredits({ ...base, cardLine: "scripture" }).line).toEqual([]);
      expect(songCardCredits({ ...base, cardLine: "none" }).line).toEqual([]);
    });
    it("shows the chorus/hook when chosen, trimmed like a first line, and nothing when the song has none", () => {
      const hooked = { ...base, identity: { ...base.identity, hook: "This land was made for you and me." } };
      expect(songCardCredits({ ...hooked, cardLine: "hook" }).line).toEqual([{ text: "“This land was made for you and me…”", link: null }]);
      expect(songCardCredits({ ...hooked, identity: { ...hooked.identity, line: "hook" } }).line[0].text).toBe("“This land was made for you and me…”");
      expect(songCardCredits({ ...base, cardLine: "hook" }).line).toEqual([]);
      expect(songCardCredits({ ...hooked, cardLine: null, knownByRecording: false }).line[0].text).toBe("Old Hymn");
    });
    it("reads the saved choice from the card identity, and an explicit null means automatic", () => {
      expect(songCardCredits({ ...base, identity: { ...base.identity, line: "first_line" } }).line[0].text).toBe("“As I was walking that ribbon of highway…”");
      expect(songCardCredits({ ...base, identity: { ...base.identity, line: "first_line" }, cardLine: null, knownByRecording: true }).line[0].text).toBe("Woody Guthrie");
    });
  });
});

describe("a traditional song's origin (song_origins, migration 233)", () => {
  const sephardi = { origin: "Jewish (Sephardi)", origin_kind: "community", origin_key: "Sephardi" };
  const sevivon = { title: "Sevivon Sov, Sov, Sov", byline: "Traditional Jewish", displayArtist: null, composers: ["Traditional"], cultures: ["Israeli"], recordingArtists: [] };

  it("uses the database's origin over the first culture, so cards match the song page", () => {
    const c = songCardCredits({ ...sevivon, identity: { origin: "Jewish", origin_kind: "community", origin_key: "Jewish" } });
    expect(c.writers).toEqual([{ text: "Trad. Jewish", link: { kind: "community", key: "Jewish", traditional: true } }]);
  });

  it("names a sub-community with its faith and links to the sub-community's traditional songs", () => {
    const c = songCardCredits({ ...sevivon, title: "Tzur Mishelo", cultures: [], identity: { ...sephardi, line: "writers" } });
    expect(c.line).toEqual([{ text: "Traditional Jewish (Sephardi)", link: { kind: "community", key: "Sephardi", traditional: true } }]);
  });

  it("falls back to the first culture for rows from before the origin existed", () => {
    expect(songCardCredits({ ...sevivon, identity: {} }).writers)
      .toEqual([{ text: "Trad. Israeli", link: { kind: "culture", key: "Israeli", traditional: true } }]);
  });

  it("links a song page's Traditional byline to the origin's page", () => {
    expect(bylineCredits("Traditional Jewish (Sephardi)", { people: ["Traditional"], artists: [] }, songOrigin({ text: "Jewish (Sephardi)", kind: "community", key: "Sephardi" })))
      .toEqual([{ text: "Traditional Jewish (Sephardi)", link: { kind: "community", key: "Sephardi", traditional: true } }]);
  });

  it("ignores an incomplete origin", () => {
    expect(songOrigin({ text: "Jewish", kind: null, key: "Jewish" })).toBeNull();
  });
});

describe("bylineCredits", () => {
  it("links each writer or artist named in the line, keeping names with commas whole", () => {
    expect(bylineCredits("Peter, Paul and Mary", { people: [], artists: ["Peter, Paul and Mary"] }))
      .toEqual([{ text: "Peter, Paul and Mary", link: { kind: "artist", key: "Peter, Paul and Mary" } }]);
    expect(bylineCredits("John Newton, William Cowper", { people: ["William Cowper", "John Newton"], artists: [] })).toEqual([
      { text: "John Newton", link: { kind: "person", key: "John Newton" } },
      { text: ", ", link: null },
      { text: "William Cowper", link: { kind: "person", key: "William Cowper" } },
    ]);
  });
  it("leaves unknown names plain", () => {
    expect(bylineCredits("Some Choir", { people: [], artists: [] })).toEqual([{ text: "Some Choir", link: null }]);
  });
  it("links a traditional line to that culture's traditional songs, or to all of them", () => {
    expect(bylineCredits("Traditional Irish", { people: ["Traditional"], artists: [] }))
      .toEqual([{ text: "Traditional Irish", link: { kind: "culture", key: "Irish", traditional: true } }]);
    // A page cached before migration 282 still has the old dot.
    expect(bylineCredits("Traditional · Irish", { people: ["Traditional"], artists: [] }))
      .toEqual([{ text: "Traditional Irish", link: { kind: "culture", key: "Irish", traditional: true } }]);
    expect(traditionalCredit("Traditional", null)).toEqual({ text: "Traditional", link: { kind: "person", key: "Traditional" } });
  });
});

describe("songRowText", () => {
  it("drops recording years, which only cards show", () => {
    const t = songRowText({ title: "Moondance", byline: "Van Morrison", displayArtist: "Van Morrison", composers: ["Van Morrison"], cultures: [], recordingArtists: [{ name: "Van Morrison", year: 1970 }, { name: "Michael Bublé", year: 2003 }] });
    expect(t).toMatchObject({ writers: "V. Morrison", line: "Van Morrison, Michael Bublé" });
  });
  it("leads with the show and keeps the identity line for songs not known by a recording", () => {
    expect(songRowText({ title: "x", displayArtist: "Julie Andrews", byline: "Julie Andrews", composers: [], cultures: [], recordingArtists: [], productions: ["The Sound of Music"] }).line).toBe("from The Sound of Music · Julie Andrews");
    expect(songRowText({ title: "Rio Grande", byline: "Traditional English", displayArtist: null, composers: ["Traditional"], cultures: ["English"], recordingArtists: [], identity: { first_line: "Oh, say were you ever in Rio Grande?" } }))
      .toMatchObject({ writers: "Trad. English", line: "“Oh, say were you ever in Rio Grande…”" });
  });
  it("hands the show titles and the credits over separately for italics", () => {
    const r = songRowText({ title: "My Shot", displayArtist: "Original Broadway Cast", composers: ["Lin-Manuel Miranda"], cultures: [], recordingArtists: [{ name: "Original Broadway Cast", year: 2015 }], byline: "Original Broadway Cast", productions: ["Hamilton"] });
    expect(r.shows).toEqual(["Hamilton"]);
    expect(r.credits).toBe("Original Broadway Cast");
    expect(r.line).toBe("from Hamilton · Original Broadway Cast");
  });
});

describe("cardRowText", () => {
  it("reads song_cards' card data the way every list and set row shows it", () => {
    const card = { byline: "Traditional English", composers: ["Traditional"], cultures: ["English"], recording_artists: [], card_identity: { tune: "New Britain", tune_slug: "new-britain" } };
    expect(cardRowText({ title: "Amazing Grace", displayArtist: null, card })).toMatchObject({ writers: "", line: "Tune: New Britain" });
    expect(cardRowText({ title: "My Favorite Things", displayArtist: "Julie Andrews", productions: ["The Sound of Music"], card: { composers: ["Richard Rodgers"], recording_artists: [{ name: "Julie Andrews", year: 1965 }] } }))
      .toMatchObject({ writers: "R. Rodgers", line: "from The Sound of Music · Julie Andrews", shows: ["The Sound of Music"] });
  });
  it("copes with missing fields", () => {
    expect(cardRowText({ title: "x", displayArtist: "Someone", card: {} })).toMatchObject({ writers: "", line: "Someone" });
  });
  it("leaves the maqam out of a set row, where it shows beside the key, and keeps the poet", () => {
    const card = { composers: [], card_identity: { maqam: "Hicaz", maqam_family: "Maqam", usul: "Sofyan", usul_family: "Usul", poets: ["Yunus Emre"] } };
    expect(cardRowText({ title: "x", displayArtist: null, card })).toMatchObject({ writers: "Yunus Emre", line: "Maqam: Hicaz · Usul: Sofyan" });
    expect(cardRowText({ title: "x", displayArtist: null, card, omitMaqam: true })).toMatchObject({ writers: "Yunus Emre", line: "Usul: Sofyan" });
  });
  it("names a traditional poet's tradition, as for any traditional song", () => {
    const card = { composers: ["Traditional"], cultures: ["Israeli"], card_identity: { maqam: "Hicaz", maqam_family: "Maqam", poets: ["Traditional"], origin: "Jewish", origin_kind: "community", origin_key: "Jewish" } };
    expect(cardRowText({ title: "x", displayArtist: null, card }).writers).toBe("Trad. Jewish");
  });
});

describe("a song's maqam and usul (migration 256)", () => {
  const base = {
    title: "Ey Garip Bülbül Diyarın Kandedir",
    displayArtist: null,
    composers: ["Ali Şirüganî Dede", "Niyazi Mısri"],
    cultures: ["Turkish"],
    recordingArtists: [{ name: "Kani Karaca", year: 1985 }],
  };
  const identity = { maqam: "Hicaz", maqam_family: "Maqam", usul: "Düyek", usul_family: "Usul", poets: ["Niyazi Mısri"] };

  it("shows the maqam and usul under the title instead of recordings, and credits the poet alone, in full", () => {
    const c = songCardCredits({ ...base, knownByRecording: true, identity });
    expect(c.writers).toEqual([{ text: "Niyazi Mısri", link: { kind: "person", key: "Niyazi Mısri" } }]);
    expect(c.line).toEqual([
      { lead: "Maqam: ", text: "Hicaz", link: { kind: "mode", key: "Hicaz" } },
      { lead: "Usul: ", text: "Düyek", sep: " · ", link: { kind: "rhythm", key: "Düyek" } },
    ]);
    expect(songRowText({ ...base, knownByRecording: true, identity })).toMatchObject({ writers: "Niyazi Mısri", line: "Maqam: Hicaz · Usul: Düyek" });
  });

  it("keeps the usual writers when no poet is recorded, and an editor's chosen line", () => {
    const c = songCardCredits({ ...base, cardLine: "recordings", identity: { maqam: "Rast", maqam_family: "Maqam", poets: [] } });
    expect(c.writers.map((w) => w.text)).toEqual(["A. Şirüganî Dede", "N. Mısri"]);
    expect(c.line.map((l) => l.text)).toEqual(["Kani Karaca"]);
  });

  it("names a family only when it's singular", () => {
    expect(songCardCredits({ ...base, identity: { maqam: "Yaman", maqam_family: "Raga" } }).line[0].lead).toBe("Raga: ");
    expect(songCardCredits({ ...base, identity: { maqam: "Tone 8", maqam_family: "Orthodox tones" } }).line[0].lead).toBeUndefined();
  });
});

describe("a hymn's words and music (settings of one text to different tunes)", () => {
  const base = {
    title: "Love Divine, All Loves Excelling",
    displayArtist: null,
    composers: ["Charles Wesley", "Rowland H. Prichard"],
    cultures: [],
    recordingArtists: [],
    cardLine: "tune" as const,
  };
  const identity = { tune: "Hyfrydol", tune_slug: "hyfrydol", words: ["Charles Wesley"], music: ["Rowland H. Prichard"] };

  it("credits the words and the music apart, so the tune's composer doesn't read as a co-author", () => {
    const c = songCardCredits({ ...base, identity });
    expect(c.writers).toEqual([
      { lead: "Words: ", text: "C. Wesley", link: { kind: "person", key: "Charles Wesley" } },
      { lead: "Music: ", sep: " · ", text: "R. H. Prichard", link: { kind: "person", key: "Rowland H. Prichard" } },
    ]);
    expect(songRowText({ ...base, identity }).writers).toBe("Words: C. Wesley · Music: R. H. Prichard");
  });

  it("names a traditional side's tradition, so the dot still only parts words from music", () => {
    const c = songRowText({ ...base, title: "Canticle of the Turning", composers: ["Rory Cooney", "Traditional"], cultures: ["Irish"], identity: { tune: "Star of County Down", words: ["Rory Cooney"], music: ["Traditional"], origin: "Irish", origin_kind: "culture", origin_key: "Irish" } });
    expect(c.writers).toBe("Words: R. Cooney · Music: Trad. Irish");
  });

  it("lists several writers on each side and shortens Traditional", () => {
    const c = songRowText({ ...base, composers: ["Samuel E. Goldfarb", "Israel Goldfarb", "Traditional"], identity: { tune: "Shalom Aleichem (Goldfarb)", words: ["Traditional"], music: ["Samuel E. Goldfarb", "Israel Goldfarb"] } });
    expect(c.writers).toBe("Words: Trad. · Music: S. E. Goldfarb, I. Goldfarb");
  });

  it("keeps one plain list when only one side is known or both are the same people", () => {
    expect(songRowText({ ...base, composers: ["Debbie Friedman"], identity: { tune: "Oseh Shalom (Friedman)", words: [], music: ["Debbie Friedman"] } }).writers).toBe("D. Friedman");
    expect(songRowText({ ...base, composers: ["Fanny Crosby"], identity: { tune: "X", words: ["Fanny Crosby"], music: ["Fanny Crosby"] } }).writers).toBe("F. Crosby");
  });

  it("keeps one plain list when someone wrote both words and music", () => {
    expect(songRowText({ ...base, composers: ["Bono", "The Edge"], identity: { tune: null, words: ["Bono"], music: ["Bono", "The Edge"] } }).writers).toBe("Bono, T. Edge");
    expect(songRowText({ ...base, composers: ["John Lennon", "Yoko Ono"], identity: { tune: null, words: ["John Lennon", "Yoko Ono"], music: ["John Lennon"] } }).writers).toBe("J. Lennon, Y. Ono");
  });

  it("credits words and music apart on any song when different people wrote them", () => {
    expect(songRowText({ ...base, composers: ["Craig Taubman", "Shlomo Halevi Alkabetz"], identity: { tune: null, words: ["Shlomo Halevi Alkabetz"], music: ["Craig Taubman"] } }).writers)
      .toBe("Words: S. Halevi Alkabetz · Music: C. Taubman");
  });

  it("credits words no one wrote to their prayer, or else the verse they quote", () => {
    const job = { book: "Job", chapter_start: 25, verse_start: 2, chapter_end: null, verse_end: null, citation: null, relation: "quoted", corpus: "tanakh" } as const;
    expect(songRowText({ ...base, composers: ["Debbie Friedman"], identity: { text_slug: "oseh-shalom", words: [], music: ["Debbie Friedman"], source: job, prayers: [{ name: "Amidah", slug: "amidah" }, { name: "Kaddish", slug: "kaddish" }] } }).writers)
      .toBe("Words: Amidah and Kaddish · Music: D. Friedman");
    const jagoda = songCardCredits({ ...base, title: "Oseh Shalom", byline: null, displayArtist: null, recordingArtists: [], composers: ["Elana Jagoda"], cultures: [],
      identity: { words: [], music: ["Elana Jagoda"], added_words: ["Elana Jagoda"], prayers: [{ name: "Kaddish", slug: "kaddish" }] } }).writers;
    expect(jagoda.map((c) => `${c.sep ?? ""}${c.lead ?? ""}${c.text}`)).toEqual(["Words: Kaddish", "E. Jagoda", " · Music: E. Jagoda"]);
    expect(jagoda[0].link).toEqual({ kind: "prayer", key: "kaddish" });
    expect(songRowText({ ...base, composers: ["Tanchum Portnoy"], identity: { text_slug: "etz-chayim-hi", words: [], music: ["Tanchum Portnoy"], source: { ...job, book: "Proverbs", chapter_start: 3, verse_start: 18 } } }).writers)
      .toBe("Words: Proverbs 3:18 · Music: T. Portnoy");
    expect(songRowText({ ...base, composers: ["Uzi Hitman", "Traditional"], cultures: ["Jewish"], identity: { text_slug: "adon-olam", words: ["Traditional"], music: ["Uzi Hitman"], prayers: [{ name: "Concluding hymns", slug: "concluding-hymns" }], origin: "Jewish", origin_kind: "community", origin_key: "Jewish" } }).writers)
      .toBe("Words: Trad. Jewish · Music: U. Hitman");
  });

  it("credits an ilahi's poet alone even before its maqam is known", () => {
    expect(songRowText({ ...base, composers: ["Yunus Emre", "Dede Efendi"], identity: { poets: ["Yunus Emre"], words: ["Yunus Emre"], music: ["Dede Efendi"] } }).writers).toBe("Yunus Emre");
  });
});

describe("songCardCredits with a tune's origin", () => {
  it("names the melody's own tradition, not the words'", () => {
    const { writers } = songCardCredits({ title: "Amazing Grace", byline: null, displayArtist: null, composers: ["John Newton", "Traditional"], cultures: ["English"], recordingArtists: [],
      identity: { tune: "New Britain", words: ["John Newton"], music: ["Traditional"], origin: "English", origin_kind: "culture", origin_key: "English", music_origin: "American", music_origin_kind: "culture", music_origin_key: "American" } });
    expect(writers.map((c) => `${c.lead ?? ""}${c.text}`)).toEqual(["Words: J. Newton", "Music: Trad. American"]);
  });
});

