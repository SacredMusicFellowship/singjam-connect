import { describe, expect, it } from "vitest";
import { kindsFor, resultsTable, savedTags, scoreField, scoreSong, totals, type KeySong } from "./enrichmentEval";

const song = (over: Partial<KeySong> = {}, key: Partial<KeySong["key"]> = {}): KeySong => ({
  id: "s1", kind: "hymn", title: "Harbour Hymn", tune: null, artist: null, scored_recording_year: false,
  key: {
    composers: ["John B. Dykes"], lyricists: ["Mara Quill"], genres: ["Sacred"], languages: ["English"], cultures: [], forms: ["Hymn"],
    communities: ["Christian"], productions: [], year_written: 1861, recording_year: null, first_line: "Lights along the harbour, shining through the night",
    ...key,
  },
  ...over,
});

describe("scoreField", () => {
  it("matches people on surname and first initial, and lists as sets", () => {
    expect(scoreField("composers", song(), ["John Bacchus Dykes"])).toBe("right");
    expect(scoreField("composers", song(), ["Arthur Sullivan"])).toBe("wrong");
    expect(scoreField("genres", song({}, { genres: ["Sacred", "Folk"] }), ["folk", "Sacred"])).toBe("right");
    expect(scoreField("genres", song({}, { genres: ["Sacred", "Folk"] }), ["Sacred"])).toBe("wrong");
  });
  it("calls a missing answer blank, and anything added to a field the song lacks wrong", () => {
    expect(scoreField("lyricists", song(), [])).toBe("blank");
    expect(scoreField("productions", song(), ["Harbour Lights the Musical"])).toBe("wrong");
    expect(scoreField("productions", song(), undefined)).toBe("skip");
  });
  it("skips a year or first line nobody knows, and the recording year of a song not known by a recording", () => {
    expect(scoreField("year_written", song({}, { year_written: null }), 1900)).toBe("skip");
    expect(scoreField("year_written", song(), 1861)).toBe("right");
    expect(scoreField("year_written", song(), 1862)).toBe("wrong");
    expect(scoreField("recording_year", song({}, { recording_year: 1999 }), 1999)).toBe("skip");
    expect(scoreField("recording_year", song({ scored_recording_year: true }, { recording_year: 1999 }), 2000)).toBe("wrong");
  });
  it("skips a field the sources disagree on for that song", () => {
    expect(scoreField("cultures", song({ skip: ["cultures"] }, { cultures: ["Irish"] }), ["English"])).toBe("skip");
    expect(scoreField("genres", song({ skip: ["cultures"] }), ["Pop"])).toBe("wrong");
  });
  it("lets a name the key also accepts sit beside the key's own", () => {
    const disney = song({ accept: { genres: ["Film & TV"] } }, { genres: ["Disney & Animation"] });
    expect(scoreField("genres", disney, ["Disney & Animation", "Film & TV"])).toBe("right");
    expect(scoreField("genres", disney, ["Disney & Animation"])).toBe("right");
    expect(scoreField("genres", disney, ["Film & TV"])).toBe("blank");
    expect(scoreField("genres", disney, ["Disney & Animation", "Pop"])).toBe("wrong");
  });
  it("counts a first line right when one begins the other", () => {
    expect(scoreField("first_line", song(), "Lights along the harbour")).toBe("right");
    expect(scoreField("first_line", song(), "Lights Along the Harbour, shining through the night, O Lord")).toBe("right");
    expect(scoreField("first_line", song(), "Darkness over the water")).toBe("wrong");
    expect(scoreField("first_line", song({}, { first_line: "Oh, my life is changing every day" }), "Oh my life is changing everyday")).toBe("right");
    expect(scoreField("first_line", song(), null)).toBe("blank");
  });
});

describe("savedTags", () => {
  it("keeps only the tag names the catalogue holds, as the fill saves them", () => {
    const catalogue = { genres: new Set(["sacred", "film & tv"]) };
    expect(savedTags({ genres: ["Sacred", "Film", "Israeli Folk"], composers: ["Mara Quill"] }, catalogue)).toEqual({ genres: ["Sacred"], composers: ["Mara Quill"] });
    expect(scoreSong(song(), { genres: ["Sacred", "Film"] }, 0, catalogue).verdicts.genres).toBe("right");
  });
});

describe("totals and the results table", () => {
  it("adds up verdicts by field and kind, leaving skips out, and leads with the wrong count", () => {
    const a = scoreSong(song(), { composers: ["John Dykes"], lyricists: [], genres: ["Pop"], year_written: 1861 }, 0.05);
    const t = totals([a]);
    expect(t.byField.composers).toEqual({ right: 1, blank: 0, wrong: 0 });
    expect(t.byField.genres).toEqual({ right: 0, blank: 0, wrong: 1 });
    expect(t.byField.productions).toEqual({ right: 0, blank: 0, wrong: 0 });
    expect(t.byKind.hymn.wrong).toBe(1);
    expect(t.usd).toBeCloseTo(0.05);
    expect(resultsTable(t, 1)).toMatch(/^\*\*1 wrong fields\*\* of 8 scored, 1 songs, \$0\.05/);
  });
});

describe("kindsFor", () => {
  it("ticks what a member would, and nothing for a recording", () => {
    expect(kindsFor(song())).toEqual(["hymn"]);
    expect(kindsFor(song({ kind: "nigun" }))).toEqual(["community"]);
    expect(kindsFor(song({ kind: "children", scored_recording_year: true }))).toEqual([]);
    expect(kindsFor(song({ kind: "show", scored_recording_year: true }))).toEqual(["show"]);
  });
});
