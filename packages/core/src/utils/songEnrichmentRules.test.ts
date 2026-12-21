import { describe, it, expect } from "vitest";
import { decideEnrichment, fallbackGenres, isAdLib, verifiedFirstLine, withoutMisfitForms, type EnrichmentSources, type ModelAnswer } from "./songEnrichmentRules";

const base = (over: Partial<EnrichmentSources> = {}): EnrichmentSources => ({
  gpt: null, claude: null, musicbrainz: null, spotifyReleaseYear: null, lyrics: null, ...over,
});
const hi = <T,>(v: T) => ({ v, c: "high" as const });
const med = <T,>(v: T) => ({ v, c: "medium" as const });

describe("decideEnrichment — recording year", () => {
  it("takes a year two sources agree on", () => {
    expect(decideEnrichment(base({ gpt: { recording_year: hi(1969) }, musicbrainz: { recordingYear: 1969, composers: [], lyricists: [] } })).recording_year).toBe(1969);
  });
  it("prefers the earliest agreed year when a reissue also has two votes", () => {
    expect(decideEnrichment(base({ gpt: { recording_year: hi(1963) }, claude: { recording_year: hi(1963) }, musicbrainz: { recordingYear: 2010, composers: [], lyricists: [] }, spotifyReleaseYear: 2010 })).recording_year).toBe(1963);
  });
  it("leaves it out when every source disagrees, or there's only one", () => {
    expect(decideEnrichment(base({ gpt: { recording_year: hi(1965) }, claude: { recording_year: hi(1966) } })).recording_year).toBeUndefined();
    expect(decideEnrichment(base({ spotifyReleaseYear: 1994 })).recording_year).toBeUndefined();
  });
});

describe("decideEnrichment — year written and songwriters", () => {
  it("needs both models to agree on the year written, and it can't be after the recording", () => {
    expect(decideEnrichment(base({ gpt: { year_written: hi(1961) }, claude: { year_written: hi(1961) } })).year_written).toBe(1961);
    expect(decideEnrichment(base({ gpt: { year_written: hi(1961) }, claude: { year_written: hi(1962) } })).year_written).toBeUndefined();
    const late: ModelAnswer = { year_written: hi(1999), recording_year: hi(1990) };
    expect(decideEnrichment(base({ gpt: late, claude: late })).year_written).toBeUndefined();
  });
  it("uses MusicBrainz's credits when a model names one of the same people", () => {
    const d = decideEnrichment(base({ gpt: { composers: hi(["Bill Withers"]) }, musicbrainz: { recordingYear: null, composers: ["Bill Withers"], lyricists: [] } }));
    expect(d.composers).toEqual(["Bill Withers"]);
    expect(d.lyricists).toEqual(["Bill Withers"]);
  });
  it("otherwise needs both models to name the same writers", () => {
    expect(decideEnrichment(base({ gpt: { composers: hi(["A", "B"]) }, claude: { composers: hi(["B", "A"]) } })).composers).toEqual(["A", "B"]);
    expect(decideEnrichment(base({ gpt: { composers: hi(["A"]) }, claude: { composers: hi(["C"]) } })).composers).toBeUndefined();
  });  it("keeps the writers typed when adding only once a source credits them, in the source's spelling", () => {
    const mb = { recordingYear: null, composers: ["Mara Quill"], lyricists: ["Tobin Reed"] };
    const d = decideEnrichment(base({ musicbrainz: mb, writersHint: ["mara quill"] }));
    expect(d.composers).toEqual(["Mara Quill"]);
    expect(d.lyricists).toEqual(["Tobin Reed"]);
    expect(decideEnrichment(base({ nli: { composers: ["Ada Fenn"] }, writersHint: ["Ada Fenn"] })).composers).toEqual(["Ada Fenn"]);
  });
  it("never saves typed writers no source names: the sources' writers win", () => {
    expect(decideEnrichment(base({ writersHint: ["Mara Quill"] })).composers).toBeUndefined();
    expect(decideEnrichment(base({ musicbrainz: { recordingYear: null, composers: ["Ada Fenn"], lyricists: [] }, writersHint: ["Mara Quill"] })).composers).toEqual(["Ada Fenn"]);
    expect(decideEnrichment(base({ gpt: { composers: hi(["A"]) }, claude: { composers: hi(["A"]) }, writersHint: ["Mara Quill"] })).composers).toEqual(["A"]);
  });
});

describe("decideEnrichment — tags and musical fields", () => {
  it("keeps tonality, meter and vibe only when the models agree", () => {
    const d = decideEnrichment(base({ gpt: { tonality: hi("Major"), meter: med("4"), vibe: hi("Ballad") }, claude: { tonality: hi("Minor"), meter: hi("4"), vibe: hi("Ballad") } }));
    expect(d).toMatchObject({ meter: "4", vibe: "Ballad" });
    expect(d.tonality).toBeUndefined();
  });
  it("tags nothing when only one model chose genres or themes", () => {
    const d = decideEnrichment(base({ gpt: { genres: hi(["Pop"]), themes: hi(["Love"]) }, claude: null }));
    expect(d.genres).toBeUndefined();
    expect(d.themes).toBeUndefined();
  });

  it("drops a parent beside its child before the cap, so the child's place isn't lost", () => {
    const d = decideEnrichment(base({
      gpt: { genres: hi(["R&B", "Soul", "Motown"]), communities: hi(["Christian", "Evangelical"]) },
      claude: { genres: hi(["Soul", "R&B"]), communities: hi(["Christian", "Evangelical"]) },
    }));
    expect(d.genres).toEqual(["Soul", "Motown"]);
    expect(d.communities).toEqual(["Evangelical"]);
  });
  it("caps genres and themes at 3 from the approved lists, shared picks first", () => {
    const d = decideEnrichment(base({ gpt: { genres: hi(["Rock", "Pop", "Soul", "Funk"]), themes: hi(["Love", "Made Up Theme"]) }, claude: { genres: hi(["Soul"]), themes: hi(["Love"]) } }));
    expect(d.genres).toEqual(["Soul", "Rock", "Pop"]);
    expect(d.themes).toEqual(["Love"]);
  });
});

describe("decideEnrichment — cultures, forms, occasions and communities", () => {
  it("keeps only what both models name from the approved lists", () => {
    const d = decideEnrichment(base({
      gpt: { forms: hi(["Hymn", "Carol"]), communities: hi(["Christian", "Black Church (US)"]), occasions: med(["Funeral and memorial"]), cultures: hi(["English"]) },
      claude: { forms: hi(["Hymn"]), communities: hi(["Christian"]), occasions: med(["Funeral and memorial", "Wedding"]), cultures: hi(["Jewish"]) },
    }));
    expect(d.forms).toEqual(["Hymn"]);
    expect(d.communities).toEqual(["Christian"]);
    expect(d.occasions).toEqual(["Funeral and memorial"]);
    expect(d.cultures).toBeUndefined();
  });
  it("ignores names outside the lists, such as a group heading", () => {
    const pick = { occasions: hi(["Gatherings"]), communities: hi(["Jewish movements"]) };
    const d = decideEnrichment(base({ gpt: pick, claude: pick }));
    expect(d.occasions).toBeUndefined();
    expect(d.communities).toBeUndefined();
  });
});

describe("decideEnrichment — lyrics", () => {
  const lyrics = "Oh\nWhen the night has come\nAnd the land is dark\nStand by me, oh stand by me";
  it("takes a model's first line when it opens the published lyrics, and a hook found in them", () => {
    const d = decideEnrichment(base({ gpt: { first_line: hi("When the night has come"), hook: hi("Stand by me") }, lyrics }));
    expect(d).toMatchObject({ first_line: "When the night has come", hook: "Stand by me" });
  });
  it("prefers a model's line found in the lyrics over a spoken introduction at their top", () => {
    const live = "This one next tells a story of a lot of different people\nHang down your head, Tom Dooley\nHang down your head and cry";
    expect(decideEnrichment(base({ gpt: { first_line: hi("Hang down your head, Tom Dooley") }, lyrics: live })).first_line).toBe("Hang down your head, Tom Dooley");
  });
  it("rejects a hook that isn't in the lyrics", () => {
    expect(decideEnrichment(base({ gpt: { hook: hi("Lean on me") }, lyrics })).hook).toBeUndefined();
  });
  it("rejects a hook the lyrics sing only once (a verse line), unless both models quote it", () => {
    expect(decideEnrichment(base({ gpt: { hook: hi("And the land is dark") }, lyrics })).hook).toBeUndefined();
    const both = { gpt: { hook: hi("And the land is dark") }, claude: { hook: hi("And the land is dark") }, lyrics };
    expect(decideEnrichment(base(both)).hook).toBe("And the land is dark");
  });
  it("without published lyrics, needs both models to quote the same words", () => {
    expect(decideEnrichment(base({ gpt: { first_line: hi("Gosto muito de te ver") }, claude: { first_line: hi("Gosto muito de você") } })).first_line).toBeUndefined();
    expect(decideEnrichment(base({ gpt: { first_line: hi("Have you seen the ghost of John?") }, claude: { first_line: hi("Have you seen the ghost of John") } })).first_line).toBe("Have you seen the ghost of John?");
  });
  it("finishes quickly on a long run of vocable-like letters", () => {
    for (const top of ["m" + "mm".repeat(50_000), "h" + "mahm".repeat(50_000), "a" + "hmm".repeat(50_000), "mm".repeat(50_000) + "x"]) {
      const start = performance.now();
      decideEnrichment(base({ lyrics: `${top}\nAnd the land is dark` }));
      expect(performance.now() - start).toBeLessThan(500);
    }
  });
});

describe("decideEnrichment — a recording artist who wrote the song", () => {
  const carlebach = { composers: med(["Shlomo Carlebach"]), lyricists: { v: ["Traditional"], c: "low" as const } };
  it("accepts the artist as composer when both models name them and one is sure", () => {
    const d = decideEnrichment(base({ artist: "Shlomo Carlebach", gpt: { composers: hi(["Shlomo Carlebach"]) }, claude: carlebach }));
    expect(d.composers).toEqual(["Shlomo Carlebach"]);
  });
  it("doesn't copy the composer into the words when a model says someone else wrote them", () => {
    const d = decideEnrichment(base({ artist: "Shlomo Carlebach", gpt: { composers: hi(["Shlomo Carlebach"]) }, claude: carlebach }));
    expect(d.lyricists).toBeUndefined();
  });
  it("still needs both models to be sure when the composer isn't the artist", () => {
    expect(decideEnrichment(base({ artist: "Neshama Carlebach", gpt: { composers: hi(["Shlomo Carlebach"]) }, claude: carlebach })).composers).toBeUndefined();
    expect(decideEnrichment(base({ artist: "Shlomo Carlebach", gpt: { composers: med(["Shlomo Carlebach"]) }, claude: carlebach })).composers).toBeUndefined();
  });
  it("keeps composers as lyricists when nobody names anyone else", () => {
    const d = decideEnrichment(base({ gpt: { composers: hi(["Carole King"]) }, claude: { composers: hi(["Carole King"]) } }));
    expect(d.lyricists).toEqual(["Carole King"]);
  });
});

describe("decideEnrichment — traditional songs", () => {
  it("takes Traditional when both models are fairly sure of it", () => {
    const d = decideEnrichment(base({ gpt: { composers: med(["Traditional"]) }, claude: { composers: hi(["Traditional"]) } }));
    expect(d.composers).toEqual(["Traditional"]);
    expect(d.lyricists).toEqual(["Traditional"]);
  });
  it("keeps the words blank when a model names who wrote them", () => {
    const d = decideEnrichment(base({ gpt: { composers: hi(["Traditional"]), lyricists: med(["Rory Cooney"]) }, claude: { composers: med(["Traditional"]) } }));
    expect(d.composers).toEqual(["Traditional"]);
    expect(d.lyricists).toBeUndefined();
  });
  it("still needs both models, each at least fairly sure, and nobody else named", () => {
    expect(decideEnrichment(base({ gpt: { composers: hi(["Traditional"]) }, claude: { composers: { v: ["Traditional"], c: "low" as const } } })).composers).toBeUndefined();
    expect(decideEnrichment(base({ gpt: { composers: hi(["Traditional"]) }, claude: null })).composers).toBeUndefined();
    expect(decideEnrichment(base({ gpt: { composers: med(["Traditional"]) }, claude: { composers: med(["Traditional", "Abraham Zevi Idelsohn"]) } })).composers).toBeUndefined();
  });
});

describe("decideEnrichment — MusicBrainz's writers on their own", () => {
  const mb = (composers: string[], lyricists: string[] = []) => ({ recordingYear: null, composers, lyricists });
  it("takes them when no model knows the writers", () => {
    const d = decideEnrichment(base({ musicbrainz: mb(["Joe Dart", "Cory Wong"]) }));
    expect(d.composers).toEqual(["Joe Dart", "Cory Wong"]);
    expect(d.lyricists).toBeUndefined();
  });
  it("takes its lyricists only when it names them", () => {
    const d = decideEnrichment(base({ claude: { composers: { v: ["Someone Else"], c: "low" as const } }, musicbrainz: mb(["Jack Stratton"], ["Jack Stratton"]) }));
    expect(d.composers).toEqual(["Jack Stratton"]);
    expect(d.lyricists).toEqual(["Jack Stratton"]);
  });
  it("takes them when a fairly sure model names one of them", () => {
    expect(decideEnrichment(base({ gpt: { composers: med(["Cory Wong"]) }, musicbrainz: mb(["Marti Fischer", "Cory Wong"]) })).composers).toEqual(["Marti Fischer", "Cory Wong"]);
  });
  it("leaves them out when a fairly sure model names someone else or calls it Traditional", () => {
    expect(decideEnrichment(base({ gpt: { composers: med(["Alan Price"]) }, musicbrainz: mb(["Eric Burdon"]) })).composers).toBeUndefined();
    expect(decideEnrichment(base({ claude: { composers: med(["Traditional"]) }, musicbrainz: mb(["Alan Price"]) })).composers).toBeUndefined();
    expect(decideEnrichment(base({ musicbrainz: mb(["Traditional"]) })).composers).toBeUndefined();
  });
});

describe("decideEnrichment — forms enrichment never picks", () => {
  it("leaves Ballad out even when both models name it", () => {
    const d = decideEnrichment(base({ gpt: { forms: hi(["Ballad", "Drinking song"]) }, claude: { forms: hi(["Ballad", "Drinking song"]) } }));
    expect(d.forms).toEqual(["Drinking song"]);
    expect(decideEnrichment(base({ gpt: { forms: hi(["Ballad"]) }, claude: { forms: hi(["Ballad"]) } })).forms).toBeUndefined();
  });
});

describe("withoutMisfitForms", () => {
  it("drops Hymn and Worship song from spirituals only", () => {
    expect(withoutMisfitForms(["Hymn", "Worship song", "Call and response"], ["Spiritual"])).toEqual(["Call and response"]);
    expect(withoutMisfitForms(["Hymn"], ["Traditional Gospel"])).toEqual(["Hymn"]);
  });
});

describe("verifiedFirstLine", () => {
  const answer = { first_line: "Ezekiel saw the wheel, way up in the middle of the air", url: "https://example.org/a" };
  it("keeps a line a citation quotes, with that citation's page", () => {
    const cites = [{ url: "https://example.org/b", cited_text: "Ezekiel saw the wheel, Way up in the middle of the air. Ezekiel saw..." }];
    expect(verifiedFirstLine(answer, cites)).toEqual({ first_line: answer.first_line, url: "https://example.org/b" });
  });
  it("falls back to the fetched page text", () => {
    expect(verifiedFirstLine(answer, [], { "https://example.org/a": "<p>Ezekiel saw the wheel, way up in the middle of the air</p>" })?.url).toBe("https://example.org/a");
  });
  it("rejects a line no page holds, a section label, or a fragment", () => {
    expect(verifiedFirstLine(answer, [{ url: "x", cited_text: "Ezekiel saw de wheel" }])).toBeNull();
    expect(verifiedFirstLine({ first_line: "Chorus: Ezekiel saw the wheel" }, [{ url: "x", cited_text: "Chorus: Ezekiel saw the wheel" }])).toBeNull();
    expect(verifiedFirstLine({ first_line: "Ezekiel" }, [{ url: "x", cited_text: "Ezekiel" }])).toBeNull();
  });
});

describe("decideEnrichment — composers the National Library of Israel credits", () => {
  const disagree = { gpt: { composers: hi(["Nurit Hirsh"]) }, claude: { composers: hi(["Debbie Friedman"]) } };

  it("takes the model's composer the library credits on the song, in Hebrew", () => {
    expect(decideEnrichment(base({ ...disagree, nli: { composers: ["נורית הירש"] } })).composers).toEqual(["Nurit Hirsh"]);
  });

  it("counts a model only fairly sure of it once the library agrees", () => {
    expect(decideEnrichment(base({ gpt: { composers: med(["Flory Jagoda"]) }, claude: null, nli: { composers: ["Flory Jagoda"] } })).composers)
      .toEqual(["Flory Jagoda"]);
  });

  it("names no composer when the models disagree and the library credits neither", () => {
    expect(decideEnrichment(base(disagree)).composers).toBeUndefined();
    expect(decideEnrichment(base({ ...disagree, nli: { composers: ["Shlomo Carlebach"] } })).composers).toBeUndefined();
  });
});

describe("isAdLib", () => {
  it("knows a line of sounds sung without words", () => {
    expect(isAdLib("Huh, yeah, woo, hey, huh")).toBe(true);
    expect(isAdLib("Ooh-ooh, uh-huh, mmm-hmm")).toBe(true);
    expect(isAdLib("Whoa-oh-oh (for the longest-)")).toBe(true);
    expect(isAdLib("Hoo-ooh-ooh-ooh-hoo, hoo-ooh-ooh-ooh-hoo")).toBe(true);
    expect(isAdLib("Oh, what a beautiful morning")).toBe(false);
    expect(isAdLib("Hey Jude, don't make it bad")).toBe(false);
  });
});

describe("decideEnrichment — a first line from lyrics alone", () => {
  const lyrics = (opening: string) => `${opening}\nClock strikes upon the hour and the sun begins to fade\nStill enough time to figure out`;

  it("skips an opening ad-lib for the first sung line", () => {
    expect(decideEnrichment(base({ lyrics: lyrics("Huh, yeah, woo, hey, huh") })).first_line)
      .toBe("Clock strikes upon the hour and the sun begins to fade");
    expect(decideEnrichment(base({ lyrics: lyrics("Whoa-oh-oh (for the longest-)") })).first_line)
      .toBe("Clock strikes upon the hour and the sun begins to fade");
  });

  it("still takes a model's line confirmed after the ad-lib", () => {
    expect(decideEnrichment(base({ lyrics: lyrics("Ooh-ooh, uh-huh, mmm-hmm"), gpt: { first_line: hi("Clock strikes upon the hour") } })).first_line)
      .toBe("Clock strikes upon the hour");
  });
});

describe("decideEnrichment — a low-confidence composer the library credits", () => {
  it("counts once the National Library of Israel credits the same person", () => {
    const low = { gpt: { composers: hi(["Traditional"]) }, claude: { composers: { v: ["Israel Goldfarb"], c: "low" as const } } };
    expect(decideEnrichment(base({ ...low, nli: { composers: ["Israel Goldfarb"] } })).composers).toEqual(["Israel Goldfarb"]);
    expect(decideEnrichment(base(low)).composers).toBeUndefined();
  });
});

describe("fallbackGenres", () => {
  it("gives a faith community's song with no agreed genre the umbrella Sacred", () => {
    expect(fallbackGenres([], ["Jewish"])).toEqual(["Sacred"]);
  });
  it("keeps a decided genre, and gives none without a confirmed community", () => {
    expect(fallbackGenres(["Contemporary Jewish"], ["Jewish"])).toEqual(["Contemporary Jewish"]);
    expect(fallbackGenres([], [])).toEqual([]);
  });
});
