import { describe, it, expect } from "vitest";
import { wikidataFacts, wikidataGenres, type WikidataItem } from "./wikidata";
import { decideEnrichment, type EnrichmentSources } from "./songEnrichmentRules";

const WORK = "Q105543609", SINGLE = "Q134556";
const item = (over: Partial<WikidataItem>): WikidataItem => ({
  id: "Q1", names: [], types: [WORK], performers: [], composers: [], lyricists: [], inception: [], published: [], languages: [], genres: [], ...over,
});

const mountain = item({
  id: "Q2828126", names: ["Ain't No Mountain High Enough"], performers: ["Marvin Gaye"],
  composers: ["Nickolas Ashford", "Valerie Simpson"], lyricists: ["Nickolas Ashford", "Valerie Simpson"],
  published: [1967], languages: ["English"], genres: ["pop music"],
});

describe("wikidataFacts", () => {
  it("reads the song's writers, language, genre and first release when its artist performed it", () => {
    expect(wikidataFacts([mountain], { title: "Ain’t No Mountain High Enough", artists: ["Marvin Gaye & Tammi Terrell"] })).toEqual({
      url: "https://www.wikidata.org/wiki/Q2828126",
      composers: ["Nickolas Ashford", "Valerie Simpson"],
      lyricists: ["Nickolas Ashford", "Valerie Simpson"],
      yearWritten: null,
      recordingYear: 1967,
      languages: ["English"],
      genres: ["Pop"],
    });
  });

  it("skips a song of the same title by another artist, and recordings that aren't the song itself", () => {
    const kiss = item({ names: ["Kiss From a Rose"], performers: ["Angela Aki"], composers: ["Angela Aki"] });
    expect(wikidataFacts([kiss], { title: "Kiss From a Rose", artists: ["Seal"] })).toBeNull();
    expect(wikidataFacts([item({ names: ["Dreams"], types: [SINGLE], performers: ["Fleetwood Mac"] })], { title: "Dreams", artists: ["Fleetwood Mac"] })).toBeNull();
  });

  it("takes no recording year from a work an earlier artist released first", () => {
    const standByMe = item({ names: ["Stand by Me"], performers: ["Ben E. King", "Susan Boyle"], published: [1961] });
    expect(wikidataFacts([standByMe], { title: "Stand by Me", artists: ["Susan Boyle"] })?.recordingYear).toBeNull();
  });

  it("dates a song without an artist by when it was printed", () => {
    const hymn = item({ names: ["Love Divine, All Loves Excelling"], types: ["Q856713"], lyricists: ["Charles Wesley"], published: [1747] });
    expect(wikidataFacts([hymn], { title: "Love Divine, All Loves Excelling", artists: [] })).toMatchObject({ yearWritten: 1747, recordingYear: null, lyricists: ["Charles Wesley"] });
  });

  it("drops a fact two items of the song disagree on (one carol text, two tunes)", () => {
    const kirkpatrick = item({ id: "Q791656", names: ["Away in a Manger"], composers: ["William J. Kirkpatrick"], published: [1885] });
    const murray = item({ id: "Q131385839", names: ["Away in a Manger"], composers: ["James R. Murray"], published: [1885] });
    expect(wikidataFacts([kirkpatrick, murray], { title: "Away in a Manger", artists: [] })).toMatchObject({ composers: [], yearWritten: 1885 });
  });

  it("reads Judaeo-Spanish as Ladino", () => {
    const ocho = item({ names: ["Ocho Kandelikas"], languages: ["Judaeo-Spanish"] });
    expect(wikidataFacts([ocho], { title: "Ocho Kandelikas", artists: [] })?.languages).toEqual(["Ladino"]);
  });
});

describe("wikidataGenres", () => {
  it("keeps only genres the catalogue has", () => {
    expect(wikidataGenres(["pop music", "folk rock", "psychedelic pop", "rhythm and blues", "Christian hymn"])).toEqual(["Pop", "Folk Rock", "R&B"]);
  });
});

describe("decideEnrichment with Wikidata", () => {
  const base = (over: Partial<EnrichmentSources>): EnrichmentSources => ({ gpt: null, claude: null, musicbrainz: null, spotifyReleaseYear: null, lyrics: null, ...over });
  const hi = <T,>(v: T) => ({ v, c: "high" as const });
  const wd = (over: Partial<NonNullable<EnrichmentSources["wikidata"]>>) => ({
    url: "", composers: [], lyricists: [], yearWritten: null, recordingYear: null, languages: [], genres: [], ...over,
  });

  it("takes writers one model names and Wikidata confirms, in the model's spelling", () => {
    const d = decideEnrichment(base({
      gpt: { composers: hi(["Anthony J. Showalter"]), lyricists: hi(["Elisha Hoffman", "Anthony J. Showalter"]) },
      claude: { composers: hi(["Someone Else"]) },
      wikidata: wd({ composers: ["Anthony Johnson Showalter"], lyricists: ["Elisha Hoffman", "Anthony Johnson Showalter"] }),
    }));
    expect(d.composers).toEqual(["Anthony J. Showalter"]);
    expect(d.lyricists).toEqual(["Elisha Hoffman", "Anthony J. Showalter"]);
  });

  it("needs the same writers, not just some of them", () => {
    const d = decideEnrichment(base({ gpt: { composers: hi(["Charles Fox"]) }, wikidata: wd({ composers: ["Charles Fox", "Norman Gimbel"] }) }));
    expect(d.composers).toBeUndefined();
  });

  it("takes a hymn's words when a model and Wikidata name the same writer", () => {
    expect(decideEnrichment(base({ claude: { lyricists: hi(["Charles Wesley"]) }, wikidata: wd({ lyricists: ["Charles Wesley"] }) })).lyricists).toEqual(["Charles Wesley"]);
  });

  it("counts Wikidata as a vote on years, languages and genres", () => {
    const d = decideEnrichment(base({
      gpt: { year_written: hi(1747), recording_year: hi(1967), languages: hi(["English"]), genres: hi(["Pop", "Soul"]) },
      claude: { year_written: hi(1748), languages: hi(["French"]), genres: hi(["Motown"]) },
      wikidata: wd({ yearWritten: 1747, recordingYear: 1967, languages: ["English"], genres: ["Soul"] }),
    }));
    expect(d).toMatchObject({ year_written: 1747, recording_year: 1967, languages: ["English"] });
    expect(d.genres?.[0]).toBe("Soul");
  });

  it("with one model missing, tags only genres Wikidata confirms", () => {
    expect(decideEnrichment(base({ gpt: { genres: hi(["Pop", "Soul"]) }, wikidata: wd({ genres: ["Soul"] }) })).genres).toEqual(["Soul"]);
    expect(decideEnrichment(base({ gpt: { genres: hi(["Pop"]) } })).genres).toBeUndefined();
  });
});
