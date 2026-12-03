import { describe, expect, it, vi } from "vitest";
import { addHintField, addHintLines, addSongSpellingNote, cleanTuneName, confirmedFirstLine, hintKinds, hintWriters, isPlaceholderArtist, isVersionLink, KNOWN_AS, listedName, loadAddHintSuggestions, parseAddHints, suggestNames } from "./songAddHints";
import { decideEnrichment, reviewEnrichment, type EnrichmentSources } from "./songEnrichmentRules";

const base = (over: Partial<EnrichmentSources> = {}): EnrichmentSources => ({
  gpt: null, claude: null, musicbrainz: null, spotifyReleaseYear: null, lyrics: null, ...over,
});

const lists = { community: ["Jewish", "Sufi"], origin: ["Irish", "Appalachian"] };

describe("parseAddHints", () => {
  it("keeps the ticks in form order, each tick's field, a tidy first line and the event's tags", () => {
    expect(parseAddHints({ kinds: ["show", "hymn", "opera"], hints: { hymn_tune: " St  Anne ", show: "Harbour Lights" }, first_line_hint: "  Lights  along the harbour " }, ["Christmas", "Christmas", " "]))
      .toEqual({ kinds: ["hymn", "show"], hymn_tune: "St Anne", show: "Harbour Lights", first_line: "Lights along the harbour", context: ["Christmas"] });
  });
  it("drops a field whose tick wasn't sent, and returns null when nothing is left", () => {
    expect(parseAddHints({ kinds: ["hymn"], hints: { show: "Harbour Lights" } })).toEqual({ kinds: ["hymn"] });
    expect(parseAddHints({ kinds: ["opera"], first_line_hint: "x" })).toBeNull();
    expect(parseAddHints({ hints: { origin: "Irish" } }, [], lists)).toBeNull();
  });
  it("keeps a culture or tradition only when it's one of ours, in our spelling", () => {
    expect(parseAddHints({ kinds: ["community", "traditional"], hints: { community: " sufi ", origin: "Atlantean" } }, [], lists))
      .toEqual({ kinds: ["traditional", "community"], community: "Sufi" });
    expect(parseAddHints({ kinds: ["community"], hints: { community: "Debbie Friedman" } }, [], lists)).toEqual({ kinds: ["community"] });
  });
  it("keeps the typed writers and a version link", () => {
    expect(parseAddHints({ writers_hint: " Mara Quill and Tobin Reed ", version_url: "https://dilbeyti.com/en/besteler/259" }))
      .toEqual({ writers: "Mara Quill and Tobin Reed", version_url: "https://dilbeyti.com/en/besteler/259" });
    expect(parseAddHints({ version_url: "https://example.com/song" })).toBeNull();
  });
  it("reads one answer and its field from an app built before ticks", () => {
    expect(parseAddHints({ known_as: "prayer", hint: "Sufi" }, [], lists)).toEqual({ kinds: ["community"], community: "Sufi" });
    expect(parseAddHints({ known_as: "hymn", hint: "St Anne" })).toEqual({ kinds: ["hymn"], hymn_tune: "St Anne" });
    expect(parseAddHints({ known_as: "recording", hint: "Mara Quill" })).toBeNull();
  });
});

describe("hintKinds", () => {
  it("reads ticks, and a song saved before ticks with its one answer", () => {
    expect(hintKinds({ kinds: ["hymn", "community"] })).toEqual(["hymn", "community"]);
    expect(hintKinds({ known_as: "prayer" })).toEqual(["community"]);
    expect(hintKinds({ known_as: "recording" })).toEqual([]);
    expect(hintKinds(null)).toEqual([]);
  });
});

describe("hintWriters", () => {
  it("splits the typed writers into names", () => {
    expect(hintWriters({ writers: "Mara Quill, Tobin Reed and Ada Fenn" })).toEqual(["Mara Quill", "Tobin Reed", "Ada Fenn"]);
    expect(hintWriters({ writers: "Quill & Reed" })).toEqual(["Quill", "Reed"]);
    expect(hintWriters({})).toEqual([]);
  });
});

describe("listedName", () => {
  it("finds a name in the list whatever its case", () => {
    expect(listedName(["Jewish", "Sufi"], " jewish ")).toBe("Jewish");
    expect(listedName(["Jewish"], "Jew")).toBeNull();
    expect(listedName(["Jewish"], "")).toBeNull();
  });
});

describe("the add form's choices", () => {
  it("offers four ticks, each with its own field", () => {
    expect(KNOWN_AS.map((k) => k.value)).toEqual(["traditional", "hymn", "show", "community"]);
    expect(addHintField("community")).toBe("community");
    expect(addHintField("traditional")).toBe("origin");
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
  it("passes each tick's field and the version link to the models as hints", () => {
    expect(addHintLines({ kinds: ["community"], community: "Sufi", version_url: "https://dilbeyti.com/en/besteler/259" }, null)).toEqual([
      "The person adding it says it's sung in a faith community: the Sufi tradition.",
      "They sing it like this version: https://dilbeyti.com/en/besteler/259",
    ]);
    expect(addHintLines({ kinds: ["show"], show: "Harbour Lights" }, null)).toEqual([
      'The person adding it says it\'s from the show or film "Harbour Lights" (check it).',
    ]);
    expect(addHintLines({ kinds: ["hymn"], hymn_tune: "St Anne" }, null)).toEqual([
      "The person adding it says it's a hymn.",
      'They sing it to the tune they call "St Anne".',
    ]);
  });
  it("gives a line for every tick, and still reads a song saved before ticks", () => {
    expect(addHintLines({ kinds: ["traditional", "community"], origin: "Irish", community: "Jewish" }, null)).toEqual([
      "The person adding it says it's a traditional or folk song.",
      "The person adding it says it's sung in a faith community: the Jewish tradition.",
      "They say it comes from the Irish culture (from memory, may be inexact).",
    ]);
    expect(addHintLines({ known_as: "prayer", community: "Sufi" }, null)).toEqual([
      "The person adding it says it's sung in a faith community: the Sufi tradition.",
    ]);
  });
  it("never tells the models who they say wrote it", () => {
    expect(addHintLines({ writers: "Mara Quill" }, null)).toEqual([]);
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
