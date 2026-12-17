import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/spotify", () => ({ getSpotifyToken: vi.fn().mockResolvedValue("token") }));

import { findExistingSong, findKnownArtist, findOnSpotify, findTextTunes } from "./songLookup";

const track = (name: string, artist: string) => ({
  name,
  artists: [{ name: artist }],
  album: { album_type: "album", release_date: "1987-04-13" },
  external_urls: { spotify: `https://open.spotify.com/track/${name.replace(/\W/g, "")}` },
});

// Answers the exact-artist search with `exact` and the plain search with `plain`.
function spotify(exact: any[], plain: any[]) {
  const queries: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const q = new URL(url).searchParams.get("q")!;
    queries.push(q);
    return { ok: true, json: async () => ({ tracks: { items: q.startsWith("track:") ? exact : plain } }) };
  }));
  return queries;
}

beforeEach(() => vi.unstubAllGlobals());

describe("findOnSpotify", () => {
  it("finds the recording when the artist is misspelled", async () => {
    const queries = spotify([], [track("Everywhere", "Fleetwood Mac"), track("Young, Wild & Free", "Snoop Dogg")]);
    expect(await findOnSpotify("Everywhere", "Fleewood Mac")).toMatchObject({ title: "Everywhere", artist: "Fleetwood Mac", release_year: 1987 });
    expect(queries).toEqual(["track:Everywhere artist:Fleewood Mac", "Everywhere Fleewood Mac"]);
  });

  it("won't take a different song or a different act from the plain search", async () => {
    spotify([], [track("Young, Wild & Free", "Snoop Dogg"), track("Everywhere", "Michelle Branch")]);
    expect(await findOnSpotify("Everywhere", "Fleewood Mac")).toBeNull();
  });

  it("skips a cover the artist filter guessed and finds the typed artist's own recording", async () => {
    spotify([track("Jolene (With Dolly Parton)", "Bad Wolves")], [track("Jolene", "Dolly Parton")]);
    expect(await findOnSpotify("Jolene", "Doly Parton")).toMatchObject({ title: "Jolene", artist: "Dolly Parton" });
  });

  it("returns nothing rather than an unrelated track the filter guessed", async () => {
    spotify([track("Everything & Everywhere Is Grace", "Fire-Toolz")], []);
    expect(await findOnSpotify("Everywhere", "Tool")).toBeNull();
  });

  it("still takes a same-titled track credited under another name", async () => {
    spotify([track("Proud Mary", "Creedence Clearwater Revival")], []);
    expect(await findOnSpotify("Proud Mary", "CCR")).toMatchObject({ artist: "Creedence Clearwater Revival" });
  });

  it("uses the exact search when it finds something", async () => {
    const queries = spotify([track("Jolene", "Dolly Parton")], []);
    expect(await findOnSpotify("Jolene", "Dolly Parton")).toMatchObject({ artist: "Dolly Parton" });
    expect(queries).toHaveLength(1);
  });
});

// similar_artists returns these; search_songs finds nothing (a misspelled title);
// the artist's own songs come from song_recording_artists.
function library(artists: { id: string; name: string }[], songsByArtist: Record<string, any[]> = {}) {
  return {
    rpc: async (fn: string) => ({ data: fn === "similar_artists" ? artists : [], error: null }),
    from: () => {
      let artistId = "";
      const q: any = {
        select: () => q,
        eq: (_: string, v: string) => ((artistId = v), q),
        order: () => q,
        range: async (from: number) => ({ data: from === 0 ? songsByArtist[artistId] ?? [] : [], error: null }),
      };
      return q;
    },
  } as any;
}

describe("findKnownArtist", () => {
  it("returns our spelling of a misspelled artist", async () => {
    const db = library([{ id: "fm", name: "Fleetwood Mac" }, { id: "mm", name: "Mac Miller" }]);
    expect(await findKnownArtist(db, "Fleewood Mac")).toEqual({ id: "fm", name: "Fleetwood Mac" });
  });
  it("returns nothing for an artist we don't have", async () => {
    expect(await findKnownArtist(library([{ id: "mm", name: "Mac Miller" }]), "Phoebe Bridgers")).toBeNull();
  });
  it("throws rather than let a duplicate be created when the database fails", async () => {
    const db = { rpc: async () => ({ data: null, error: new Error("down") }) } as any;
    await expect(findKnownArtist(db, "Fleewood Mac")).rejects.toThrow("down");
  });
});

describe("findExistingSong", () => {
  const db = library([{ id: "fm", name: "Fleetwood Mac" }], {
    fm: [{ song_id: "s1", songs: { slug: "everywhere", title: "Everywhere", display_artist: "Fleetwood Mac", song_alternate_titles: [] } }],
  });
  it("finds the artist's song under a misspelled title and artist", async () => {
    expect(await findExistingSong(db, ["Everywere"], "Fleewood Mac")).toMatchObject({ id: "s1", match: "possible" });
  });
  it("calls it the same song when only the artist was misspelled", async () => {
    expect(await findExistingSong(db, ["Everywhere"], "Fleewood Mac")).toMatchObject({ id: "s1", match: "same" });
  });
  it("leaves a different song by the artist alone", async () => {
    expect(await findExistingSong(db, ["Dreams"], "Fleetwood Mac")).toBeNull();
  });
});

describe("findTextTunes", () => {
  // s1, s2 and s4 share a text (two named tunes, one unnamed); s3 has no text.
  const rows = [
    { id: "s2", slug: "harbour-hymn-2", title: "Harbour Hymn", display_artist: null, tune_id: "t-w", tunes: { name: "Westerly" }, text_id: "x1" },
    { id: "s1", slug: "harbour-hymn", title: "Harbour Hymn", display_artist: null, tune_id: "t-b", tunes: { name: "Beacon" }, text_id: "x1" },
    { id: "s4", slug: "harbour-hymn-3", title: "Harbour Hymn", display_artist: null, tune_id: null, tunes: null, text_id: "x1" },
    { id: "s3", slug: "lone-song", title: "Lone Song", display_artist: "Mara Quill", tune_id: null, tunes: null, text_id: null },
  ];
  const settings = [
    { id: "j1", slug: "peace-song", title: "Peace Song", display_artist: null, tune_id: null, tunes: null, text_id: "x2",
      song_composers: [{ people: { name: "Nessa Calder" } }], song_recording_artists: [{ position: 1, artists: { name: "Second Choir" } }, { position: 0, artists: { name: "Harbour Choir" } }] },
    { id: "j2", slug: "peace-song-2", title: "Peace Song", display_artist: "Abel Wren", tune_id: null, tunes: null, text_id: "x2",
      song_composers: [{ people: { name: "Abel Wren" } }], song_recording_artists: [] },
    { id: "j3", slug: "peace-song-3", title: "Peace Song", display_artist: null, tune_id: null, tunes: null, text_id: "x2",
      song_composers: [{ people: { name: "Traditional" } }], song_recording_artists: [{ position: 0, artists: { name: "Unknown recording artist" } }] },
  ];
  rows.push(...(settings as any[]));
  const db = {
    rpc: async () => ({ data: [{ song_id: "j3", origin: "Jewish (Moroccan)" }], error: null }),
    from: () => {
      const filters: Record<string, unknown> = {};
      const q: any = {
        select: () => q,
        eq: (col: string, v: unknown) => { filters[col] = v; return q; },
        order: () => q,
        maybeSingle: async () => ({ data: rows.find((r) => r.id === filters.id) ?? null, error: null }),
        then: (resolve: (v: unknown) => void) => resolve({ data: rows.filter((r) => r.text_id === filters.text_id), error: null }),
      };
      return q;
    },
  } as any;

  it("lists every song of the text, named tunes A–Z and an unnamed one last", async () => {
    const found = await findTextTunes(db, "s1");
    expect(found?.text_id).toBe("x1");
    expect(found?.tunes.map((t) => t.tune)).toEqual(["Beacon", "Westerly", null]);
  });

  it("names a song with no tune by its composer or tradition, and its first recording", async () => {
    const found = await findTextTunes(db, "j1");
    expect(found?.tunes.map((t) => [t.tune, t.display_artist])).toEqual([
      ["Abel Wren", null],
      ["Nessa Calder", "Harbour Choir"],
      ["Traditional Jewish (Moroccan)", null],
    ]);
  });

  it("returns nothing for a song with no text", async () => {
    expect(await findTextTunes(db, "s3")).toBeNull();
  });
});
