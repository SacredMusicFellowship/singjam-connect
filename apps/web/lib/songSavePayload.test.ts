import { describe, expect, it } from "vitest";
import { initialLyricistIds, songSavePayload, type SongForm } from "./songSavePayload";

const people = [{ id: "trad", name: "Traditional" }, { id: "p1", name: "John Lennon" }];
const artists = [{ id: "a1", name: "The Beatles" }];
const form = (over: Partial<SongForm> = {}): SongForm => ({
  title: "  Twist and Shout ", displayArtist: "", firstLine: "", hook: "", notes: "", geniusUrl: "", chordChartUrl: "", scoreUrl: "", translationUrl: "",
  year: "", yearWritten: "1961", tonalities: ["Major"], meters: [], vibe: null,
  knownByRecording: null, genres: [], themes: [], languages: [], cultures: [], forms: [], occasions: [], communities: [], composers: [], lyricists: [],
  pendingComposerNames: [], pendingLyricistNames: [], 
  recordingArtists: [], pendingRecordingArtists: [], productions: [], pendingProductionNames: [], productionYears: {},
  hadRecordingArtists: false, ...over,
});
const build = (over: Partial<SongForm> = {}) => songSavePayload(form(over), { people, artists });

describe("songSavePayload", () => {
  it("trims the title and parses years", () => {
    const p = build();
    expect(p.fields.title).toBe("Twist and Shout");
    expect(p.fields.year_written).toBe(1961);
    expect(p.fields.year).toBeNull();
  });

  it("sends how exact the written year is, exact when there is no year, and leaves it alone when absent", () => {
    expect(build({ yearWritten: "1850", yearWrittenPrecision: "century" }).fields).toMatchObject({ year_written: 1850, year_written_precision: "century" });
    expect(build({ yearWritten: "", yearWrittenPrecision: "century" }).fields).toMatchObject({ year_written: null, year_written_precision: "exact" });
    expect(build({}).fields).not.toHaveProperty("year_written_precision");
  });

  it("sends the linked text and tune, clearing them with null and leaving them alone when absent", () => {
    expect(build({ textId: "t1", tuneId: "" }).fields).toMatchObject({ text_id: "t1", tune_id: null });
    expect(build({}).fields).not.toHaveProperty("text_id");
  });

  it("sends the card line, null for automatic, and leaves it alone when absent", () => {
    expect(build({ cardLine: "first_line" }).fields).toMatchObject({ card_line: "first_line" });
    expect(build({ cardLine: null }).fields).toMatchObject({ card_line: null });
    expect(build({}).fields).not.toHaveProperty("card_line");
  });

  it("sends the song's own scripture, an empty list to clear it, and leaves it alone when absent", () => {
    expect(build()).not.toHaveProperty("sources");
    expect(build({ sources: [] }).sources).toEqual([]);
    expect(build({ sources: [{ corpus: "liturgy", book: null, chapter_start: null, verse_start: null, citation: null, relation: "quoted", prayer_id: "p1" }] }).sources?.[0]?.prayer_id).toBe("p1");
    expect(build({ addedLyricists: ["l1"] }).added_lyricist_ids).toEqual(["l1"]);
    expect(build({}).added_lyricist_ids).toBeUndefined();
    expect(build({ sources: [{ corpus: "tanakh", book: "Psalms", chapter_start: 121, verse_start: 1, verse_end: 2, relation: "quoted" }] }).sources).toEqual([
      { corpus: "tanakh", book: "Psalms", chapter_start: 121, verse_start: 1, chapter_end: null, verse_end: 2, citation: null, relation: "quoted", prayer_id: null },
    ]);
  });
  it("sends where the notes came from only when given", () => {
    expect(build({ notesSource: "wikipedia" }).fields).toMatchObject({ notes_source: "wikipedia" });
    expect(build({}).fields).not.toHaveProperty("notes_source");
  });

  it("sends every tag type as one tags object", () => {
    expect(build({ genres: ["Folk"], forms: ["Hymn"], communities: ["Jewish"] }).tags).toEqual({
      genre: ["Folk"], theme: [], language: [], culture: [], form: ["Hymn"], occasion: [], community: ["Jewish"],
    });
  });

  it("sends where the melody and words come from, whoever wrote them, as a culture or a community", () => {
    expect(build({ composers: ["p1"], musicOrigin: { name: "Welsh", type: "culture" } }).music_tag).toEqual({ type: "culture", name: "Welsh" });
    expect(build({ composers: ["trad"], musicOrigin: { name: "Sephardi", type: "community" } }).music_tag).toEqual({ type: "community", name: "Sephardi" });
    expect(build({ lyricsOrigin: { name: " Scottish ", type: "culture" } }).lyric_tag).toEqual({ type: "culture", name: "Scottish" });
    expect(build({ musicOrigin: null }).music_tag).toBeNull();
  });

  it("leaves a saved origin alone when the form doesn't touch it", () => {
    const p = build();
    expect(p).not.toHaveProperty("music_tag");
    expect(p).not.toHaveProperty("lyric_tag");
  });

  it("keeps a recording's stored Spotify link unless the form has one", () => {
    const p = build({
      recordingArtists: [
        { id: "a1", year: 1963, youtube_url: null },
        { id: "a2", year: 1962, youtube_url: null, spotify_url: "https://open.spotify.com/track/x" },
      ],
    });
    expect(p.recordings[0]).not.toHaveProperty("spotify_url");
    expect(p.recordings[1]).toHaveProperty("spotify_url", "https://open.spotify.com/track/x");
  });

  it("drops pending artists already listed or repeated", () => {
    const p = build({
      recordingArtists: [{ id: "a1", year: 1963, youtube_url: null }],
      pendingRecordingArtists: [
        { name: "the beatles", year: null, spotify_url: null },
        { name: "The Isley Brothers", year: 1962, spotify_url: null },
        { name: "The Isley Brothers ", year: 1962, spotify_url: null },
      ],
    });
    expect(p.recordings.map((r) => ("name" in r ? r.name : r.artist_id))).toEqual(["a1", "The Isley Brothers"]);
  });

  it("uses recording artists for display_artist, else the typed artist only for a song that had none", () => {
    expect(build({ recordingArtists: [{ id: "a1", year: null, youtube_url: null }] }).fields.display_artist).toBe("The Beatles");
    expect(build({ displayArtist: " Someone " }).fields.display_artist).toBe("Someone");
    expect(build({ displayArtist: "Someone", hadRecordingArtists: true }).fields.display_artist).toBeNull();
  });

  it("sends existing productions by id and new ones by name and year", () => {
    const p = build({ productions: ["pr1"], pendingProductionNames: ["Hamilton"], productionYears: { pr1: "1939", "new:Hamilton": "2015" } });
    expect(p.productions).toEqual([{ id: "pr1", year: 1939 }, { id: null, name: "Hamilton", year: 2015 }]);
  });
});

describe("initialLyricistIds", () => {
  const song = (over: Partial<Parameters<typeof initialLyricistIds>[0]> = {}) =>
    ({ song_composers: [{ person_id: "p1" }], song_lyricists: [], ...over });

  it("starts a song with no lyricists on its composers", () => {
    expect(initialLyricistIds(song())).toEqual(["p1"]);
  });

  it("keeps the lyricists a song already has", () => {
    expect(initialLyricistIds(song({ song_lyricists: [{ person_id: "p2" }] }))).toEqual(["p2"]);
  });

  it("leaves the words uncredited on a setting of a text, prayer or verse", () => {
    expect(initialLyricistIds(song({ text_id: "t1" }))).toEqual([]);
    expect(initialLyricistIds(song({ song_sources: [{ corpus: "liturgy" }] }))).toEqual([]);
  });
});
