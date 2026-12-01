import { describe, expect, it, vi } from "vitest";
import { addHintField, addHintLines, addSongSpellingNote, cleanTuneName, confirmedFirstLine, isPlaceholderArtist, isVersionLink, KNOWN_AS, loadAddHintSuggestions, parseAddHints, suggestNames } from "./songAddHints";
import { decideEnrichment, reviewEnrichment, type EnrichmentSources } from "./songEnrichmentRules";

const base = (over: Partial<EnrichmentSources> = {}): EnrichmentSources => ({
  gpt: null, claude: null, musicbrainz: null, spotifyReleaseYear: null, lyrics: null, ...over,
});

describe("parseAddHints", () => {
  it("keeps a known answer, a tidy first line and the event's tags", () => {
    expect(parseAddHints({ known_as: "hymn", first_line_hint: "  Lights  along the harbour " }, ["Christmas", "Christmas", " "]))
      .toEqual({ known_as: "hymn", first_line: "Lights along the harbour", context: ["Christmas"] });
  });
  it("drops anything outside the choices, and returns null when nothing is left", () => {
    expect(parseAddHints({ known_as: "opera", first_line_hint: "x" })).toBeNull();
  });
  it("keeps the answer's own extra field and a version link, and nothing else", () => {
    expect(parseAddHints({ known_as: "prayer", hint: "  Sufi ", version_url: "https://dilbeyti.com/en/besteler/259" }))
      .toEqual({ known_as: "prayer", community: "Sufi", version_url: "https://dilbeyti.com/en/besteler/259" });
    expect(parseAddHints({ known_as: "show", hint: "Harbour Lights the Musical" })).toEqual({ known_as: "show", show: "Harbour Lights the Musical" });
    expect(parseAddHints({ known_as: "hymn", hint: "St Anne" })).toEqual({ known_as: "hymn", hymn_tune: "St Anne" });
    expect(parseAddHints({ known_as: "traditional", hint: "Irish" })).toEqual({ known_as: "traditional", origin: "Irish" });
    // The artist travels as the song's artist, and a field with no answer is dropped.
    expect(parseAddHints({ known_as: "recording", hint: "Mara Quill" })).toEqual({ known_as: "recording" });
    expect(parseAddHints({ hint: "Irish" })).toBeNull();
    expect(parseAddHints({ version_url: "https://example.com/song" })).toBeNull();
  });
});

describe("the add form's choices", () => {
  it("offers five answers, each with one extra field, and the artist field before any answer", () => {
    expect(KNOWN_AS.map((k) => k.value)).toEqual(["recording", "traditional", "hymn", "show", "prayer"]);
    expect(addHintField(null)).toBe("artist");
    expect(addHintField("prayer")).toBe("community");
    expect(addHintField("show")).toBe("show");
  });
  it("accepts a recording or a score page as a version link", () => {
    expect(isVersionLink("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(isVersionLink("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC")).toBe(true);
    expect(isVersionLink("https://hymnary.org/text/amazing_grace_how_sweet_the_sound")).toBe(true);
    expect(isVersionLink("https://example.com/song")).toBe(false);
    expect(isVersionLink("  ")).toBe(false);
  });
  it("suggests names that start with what was typed first, then ones that contain it", () => {
    const names = ["Sufi", "Jewish", "Jewish (Sephardi)", "Sikh", "Messianic Jewish"];
    expect(suggestNames(names, "jew")).toEqual(["Jewish", "Jewish (Sephardi)", "Messianic Jewish"]);
    expect(suggestNames(names, "s", 2)).toEqual(["Sufi", "Sikh"]);
    expect(suggestNames(names, "Sufi")).toEqual([]);
    expect(suggestNames(names, " ")).toEqual([]);
  });
});

describe("isPlaceholderArtist", () => {
  it("treats Spotify's stand-in credits as no artist", () => {
    for (const n of ["Traditional", "Trad.", "Anonymous", "Various Artists", "Traditional Carol"]) expect(isPlaceholderArtist(n)).toBe(true);
    expect(isPlaceholderArtist("The Traditional Fools")).toBe(false);
    expect(isPlaceholderArtist(null)).toBe(false);
  });
});

describe("addHintLines", () => {
  it("tells the models a traditional song's recording is one version of it", () => {
    expect(addHintLines({ known_as: "traditional", context: ["Christmas"] }, "Mara Quill")).toEqual([
      "The person adding it says it's a traditional or folk song; Mara Quill's recording is one version of it, so describe the song itself.",
      "It was added for an event tagged: Christmas.",
    ]);
  });
  it("tells the models a song added as another tune is about the words", () => {
    expect(addHintLines({ other_tune: true, tune: "Harbour Lights" }, null)).toEqual([
      'These words are sung here to a different tune from the usual one (they call it "Harbour Lights"); describe the words, not any one melody.',
    ]);
  });
});

describe("loadAddHintSuggestions", () => {
  function db(rows: { name: string | null }[]) {
    const calls: [string, unknown[]][] = [];
    const q: any = {};
    for (const m of ["select", "eq", "not", "order"]) q[m] = vi.fn((...a: unknown[]) => { calls.push([m, a]); return q; });
    q.range = vi.fn(() => Promise.resolve({ data: rows, error: null }));
    return { from: vi.fn((t: string) => { calls.push(["from", [t]]); return q; }), calls };
  }
  it("reads community tags for a prayer, shows for a show, and nothing for an artist", async () => {
    const d = db([{ name: "Sufi" }, { name: "Jewish" }, { name: "Sufi" }]);
    expect(await loadAddHintSuggestions(d, "community")).toEqual(["Sufi", "Jewish"]);
    expect(d.calls).toContainEqual(["eq", ["type", "community"]]);
    const s = db([{ name: "Harbour Lights" }]);
    await loadAddHintSuggestions(s, "show");
    expect(s.calls[0]).toEqual(["from", ["productions"]]);
    expect(await loadAddHintSuggestions(db([]), "artist")).toEqual([]);
  });
});

describe("addHintLines for the extra fields", () => {
  it("passes each answer's field and the version link to the models as hints", () => {
    expect(addHintLines({ known_as: "prayer", community: "Sufi", version_url: "https://dilbeyti.com/en/besteler/259" }, null)).toEqual([
      "The person adding it says it's a prayer or chant sung by the Sufi community; describe the liturgical or devotional text, not a pop recording.",
      "They sing it like this version: https://dilbeyti.com/en/besteler/259",
    ]);
    expect(addHintLines({ known_as: "show", show: "Harbour Lights" }, null)).toEqual([
      'The person adding it says it\'s from the show or film "Harbour Lights" (check it).',
    ]);
    expect(addHintLines({ known_as: "hymn", hymn_tune: "St Anne" }, null)).toEqual([
      "The person adding it says it's a hymn, carol or worship song.",
      'They sing it to the tune they call "St Anne".',
    ]);
  });
});

describe("cleanTuneName", () => {
  it("keeps a tune name tidied, and refuses one too short or long", () => {
    expect(cleanTuneName("  Harbour   Lights ")).toBe("Harbour Lights");
    expect(cleanTuneName("x")).toBeNull();
    expect(cleanTuneName("a".repeat(81))).toBeNull();
    expect(cleanTuneName(42)).toBeNull();
  });
});

describe("confirmedFirstLine", () => {
  it("counts a remembered line the lyrics hold", () => {
    expect(confirmedFirstLine("Lights along the harbour", "Lights along the harbour\nshine for us tonight", [])).toBe("Lights along the harbour");
  });
  it("counts a remembered line a hymnal's first line begins or ends it", () => {
    expect(confirmedFirstLine("Angels we have heard on high, sweetly singing", null, ["Angels we have heard on high"])).not.toBeNull();
  });
  it("doesn't count a line nothing prints, or one too short to tell songs apart", () => {
    expect(confirmedFirstLine("Lights along the harbour", "Something else entirely", [])).toBeNull();
    expect(confirmedFirstLine("Oh yeah", "Oh yeah", [])).toBeNull();
  });
});

describe("the first-line hint in enrichment", () => {
  it("fills the first line from the hint once the lyrics hold it", () => {
    const d = decideEnrichment(base({ lyrics: "Ooh\nLights along the harbour\nshine for us tonight", firstLineHint: "Lights along the harbour" }));
    expect(d.first_line).toBe("Lights along the harbour");
  });
  it("leaves it empty when nothing confirms it, but offers it unticked in a review", () => {
    const src = base({ firstLineHint: "Lights along the harbour" });
    expect(decideEnrichment(src).first_line).toBeUndefined();
    const r = reviewEnrichment(src, []);
    expect(r.suggestions.first_line).toBe("Lights along the harbour");
    expect(r.agreed).not.toContain("first_line");
  });
});

describe("addSongSpellingNote", () => {
  const found = { artist: "Fleetwood Mac", artist_known: true, spotify_url: "https://open.spotify.com/track/x", existing: null };
  it("says nothing when the typed artist was found as typed", () => {
    expect(addSongSpellingNote("fleetwood mac", found)).toBeNull();
  });
  it("shows what was typed when the artist was corrected", () => {
    expect(addSongSpellingNote("Fleewood Mac", found)).toEqual({ tone: "info", text: "You typed “Fleewood Mac”." });
  });
  it("warns when neither Spotify nor the library knows the artist", () => {
    expect(addSongSpellingNote("Fleewood Mac", { ...found, artist: "Fleewood Mac", artist_known: false, spotify_url: null })).toMatchObject({ tone: "warning" });
  });
  it("warns about the title when the artist is known but Spotify has no such song", () => {
    expect(addSongSpellingNote("Fleetwood Mac", { ...found, spotify_url: null })?.text).toMatch(/title's spelling/);
  });
  it("says nothing for a traditional song, an existing song or an older server", () => {
    expect(addSongSpellingNote("", { ...found, artist: null, spotify_url: null })).toBeNull();
    expect(addSongSpellingNote("Traditional", { ...found, artist: null, spotify_url: null })).toBeNull();
    expect(addSongSpellingNote("Fleewood Mac", { ...found, existing: { id: "s1" } })).toBeNull();
    expect(addSongSpellingNote("Fleetwood Mac", { artist: "Fleetwood Mac", spotify_url: null, existing: null })).toBeNull();
  });
});
