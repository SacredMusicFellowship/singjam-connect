import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockFindTextSettings, mockSettingWithRecording, mockGetUser, mockBearerGetUser, mockFrom, mockFindOnSpotify, mockTrigger, mockFindExisting, mockFindKnownArtist, mockFindTextTunes, mockSpotifyTrack, mockTagNames } = vi.hoisted(() => ({
  mockTagNames: vi.fn(),
  mockFindTextSettings: vi.fn(),
  mockSettingWithRecording: vi.fn(),
  mockFindExisting: vi.fn(),
  mockFindTextTunes: vi.fn(),
  mockSpotifyTrack: vi.fn(),
  mockFindKnownArtist: vi.fn(),
  mockGetUser: vi.fn(),
  mockBearerGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockFindOnSpotify: vi.fn(),
  mockTrigger: vi.fn(),
}));

vi.mock("@/lib/songLookup", () => ({
  findOnSpotify: mockFindOnSpotify, findExistingSong: mockFindExisting, findKnownArtist: mockFindKnownArtist,
  findTextTunes: mockFindTextTunes, spotifyTrack: mockSpotifyTrack,
  findTextSettings: mockFindTextSettings, settingWithRecording: mockSettingWithRecording,
  resolveArtist: async (db: any, name: string) => (await mockFindKnownArtist(db, name)) ?? { id: null, name },
  findOrCreateArtist: async (db: any, name: string) => {
    const known = await mockFindKnownArtist(db, name);
    if (known) return known.id;
    const { data } = await db.from("artists").insert({ name }).select("id").single();
    return data?.id ?? null;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const { refreshSongPages } = vi.hoisted(() => ({ refreshSongPages: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/refreshCatalogue", () => ({ refreshSongPages }));
vi.mock("@/lib/triggerSongEnrichment", () => ({ triggerSongEnrichment: mockTrigger }));
vi.mock("@singjam/core", async (actual) => ({ ...(await actual<typeof import("@singjam/core")>()), loadAddHintSuggestions: mockTagNames }));

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: vi.fn().mockResolvedValue({ auth: { getUser: mockGetUser } }),
}));

vi.mock("@/lib/supabase/bearer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/bearer")>()),
  supabaseFromBearer: vi.fn(() => ({ auth: { getUser: mockBearerGetUser } })),
}));

vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: vi.fn(() => ({ from: mockFrom })),
}));

import { POST } from "./route";

// Chain that resolves the duplicate-check query (select→ilike→ilike/is→limit→maybeSingle).
function dupeChain(existing: any) {
  const c: any = {};
  for (const m of ["select", "ilike", "is", "limit"]) c[m] = vi.fn().mockReturnValue(c);
  c.maybeSingle = vi.fn().mockResolvedValue({ data: existing });
  return c;
}

function req(body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/songs/submit", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  refreshSongPages.mockResolvedValue(undefined);
  mockFindOnSpotify.mockResolvedValue(null);
  mockFindExisting.mockResolvedValue(null);
  mockFindKnownArtist.mockResolvedValue(null);
  mockFindTextTunes.mockResolvedValue(null);
  mockSpotifyTrack.mockResolvedValue(null);
  mockFindTextSettings.mockResolvedValue(null);
  mockSettingWithRecording.mockResolvedValue(null);
  mockTagNames.mockImplementation(async (_db: unknown, field: string) => (field === "community" ? ["Jewish", "Sufi"] : ["Irish", "Appalachian"]));
});


describe("POST /api/songs/submit", () => {
  it("returns 401 when neither cookie session nor bearer token authenticates", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const res = await POST(req({ title: "Proud Mary" }));
    expect(res.status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("returns 400 when the title is blank", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const res = await POST(req({ title: "  " }));
    expect(res.status).toBe(400);
  });

  it("authenticates via bearer token when there is no cookie session (native)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    mockBearerGetUser.mockResolvedValue({ data: { user: { id: "u2" } } });
    // Existing match short-circuits to 409 — enough to prove auth passed the gate.
    mockFindExisting.mockResolvedValue({ id: "song-1", slug: "proud-mary", title: "Proud Mary", display_artist: "CCR", match: "same" });

    const res = await POST(req({ title: "Proud Mary", artist: "CCR" }, { Authorization: "Bearer tok" }));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ id: "song-1", slug: "proud-mary" });
  });

  it("adds a confirmed song, keeps an official YouTube link, and starts enrichment", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "proud-mary" } : { id: "a1" } }) }) };
      });
      return c;
    });

    const res = await POST(req({ title: "Proud Mary", artist: "Creedence Clearwater Revival", confirmed: true, spotify_url: "https://open.spotify.com/track/x", release_year: 1969, youtube_id: "5hid10y4bWs", youtube_official: true }));

    expect(res.status).toBe(200);
    expect(mockFindOnSpotify).not.toHaveBeenCalled();
    expect(inserts.songs).toMatchObject({ title: "Proud Mary", display_artist: "Creedence Clearwater Revival", submitted_by: "u1" });
    expect(inserts.songs).not.toHaveProperty("needs_review");
    expect(inserts.song_recording_artists).toMatchObject([{ spotify_url: "https://open.spotify.com/track/x", youtube_url: "https://www.youtube.com/watch?v=5hid10y4bWs", youtube_ok: true }]);
    expect(inserts.songs).not.toHaveProperty("youtube_url");
    expect(mockTrigger).toHaveBeenCalledWith("s1", 1969);
  });

  it("saves a member's hints with the set's jam tags", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    const setId = "11111111-2222-3333-4444-555555555555";
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: table === "sets" ? { jam_id: "jam-1" } : null });
      c.then = (resolve: (v: unknown) => void) => resolve({ data: table === "jam_tags" ? [{ tags: { name: "Christmas" } }, { tags: { name: "Christian" } }] : null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "harbour-carol" } : { id: "a1" } }) }) };
      });
      return c;
    });

    const res = await POST(req({ title: "Harbour Carol", artist: "Mara Quill", confirmed: true, known_as: "traditional", first_line_hint: "Lights along the harbour", set_id: setId }));

    expect(res.status).toBe(200);
    expect(inserts.songs).not.toHaveProperty("known_by_recording");
    expect(inserts.songs).toMatchObject({
      first_line: null,
      add_hints: { kinds: ["traditional"], first_line: "Lights along the harbour", context: ["Christmas", "Christian"] },
    });
  });

  it("saves every tick with its field and the typed writers as hints, keeping only a culture or tradition we hold", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.single = vi.fn().mockResolvedValue({ data: { role: "member" } });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "harbour-song" } : { id: "a1" } }) }) };
      });
      return c;
    });

    const res = await POST(req({
      title: "Harbour Song", artist: "Mara Quill", confirmed: true,
      kinds: ["community", "traditional"], hints: { community: "jewish", origin: "Atlantean" }, writers_hint: "Mara Quill and Tobin Reed",
    }));

    expect(res.status).toBe(200);
    expect(inserts.songs.add_hints).toEqual({ kinds: ["traditional", "community"], community: "Jewish", writers: "Mara Quill and Tobin Reed" });
    expect(inserts).not.toHaveProperty("song_composers");
  });

  it("still reads one answer and its field from an app built before ticks", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "harbour-song" } : { id: "a1" } }) }) };
      });
      return c;
    });

    await POST(req({ title: "Harbour Song", confirmed: true, known_as: "prayer", hint: "Sufi" }));
    expect(inserts.songs.add_hints).toEqual({ kinds: ["community"], community: "Sufi" });
  });

  it("saves a confirmed cover on a separate version for its performer", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "x" } : { id: row.name } }) }) };
      });
      return c;
    });

    await POST(req({ title: "Ripple", artist: "Grateful Dead", confirmed: true, youtube_id: "abcdefghijk", youtube_performer: "Mara Quill" }));

    expect(inserts.song_recording_artists).toMatchObject([
      { artist_id: "Grateful Dead", youtube_url: null },
      { artist_id: "Mara Quill", youtube_url: "https://www.youtube.com/watch?v=abcdefghijk", youtube_ok: true },
    ]);
    expect(inserts.songs).not.toHaveProperty("youtube_url");
  });

  it("keeps a cover by someone unnamed as a preview when the song has its artist", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "x" } : { id: row.name } }) }) };
      });
      return c;
    });

    await POST(req({ title: "Ripple", artist: "Grateful Dead", confirmed: true, youtube_id: "abcdefghijk", youtube_official: false }));

    expect(inserts.song_recording_artists).toEqual([
      { song_id: "s1", artist_id: "Grateful Dead", position: 0, spotify_url: null, youtube_url: null },
    ]);
    expect(inserts.artists).toEqual({ name: "Grateful Dead" });
  });

  it("uses the unknown performer for a confirmed video with no named artist", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: { id: "s1", slug: "harbour-carol" } }) }) };
      });
      return c;
    });

    await POST(req({ title: "Harbour Carol", artist: "Traditional", confirmed: true, youtube_id: "abcdefghijk", youtube_official: false }));

    expect(inserts.songs).toMatchObject({ display_artist: null });
    expect(inserts.songs).not.toHaveProperty("youtube_url");
    expect(inserts.artists).toEqual({ name: "Unknown recording artist" });
    expect(inserts.song_recording_artists).toMatchObject([{ youtube_url: "https://www.youtube.com/watch?v=abcdefghijk", youtube_ok: true }]);
  });

  it("files a misspelled artist under the artist we already have, whatever the client sent", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockFindKnownArtist.mockResolvedValue({ id: "fm", name: "Fleetwood Mac" });
    const inserts: Record<string, any> = {};
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn((row: any) => {
        inserts[table] = row;
        return { select: () => ({ single: async () => ({ data: { id: "s1", slug: "everywhere" } }) }) };
      });
      return c;
    });

    await POST(req({ title: "Everywhere", artist: "Fleewood Mac", confirmed: true }));

    expect(mockFindExisting).toHaveBeenCalledWith(expect.anything(), ["Everywhere", "Everywhere"], "Fleetwood Mac");
    expect(inserts.songs.display_artist).toBe("Fleetwood Mac");
    expect(inserts.song_recording_artists[0].artist_id).toBe("fm");
    expect(inserts.artists).toBeUndefined();
  });

  it("matches an unconfirmed title on Spotify first (older clients)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockFindOnSpotify.mockResolvedValue({ title: "Proud Mary", artist: "Creedence Clearwater Revival", spotify_url: "u", release_year: 1969 });
    mockFindExisting.mockResolvedValue({ id: "song-1", slug: "proud-mary", title: "Proud Mary", display_artist: "Creedence Clearwater Revival", match: "same" });

    const res = await POST(req({ title: "proud mary", artist: "ccr" }));

    expect(mockFindOnSpotify).toHaveBeenCalledWith("proud mary", "ccr");
    expect(res.status).toBe(409);
  });

  it("looks for an existing copy under both the typed and the matched title, and won't duplicate a same-song match", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockFindExisting.mockResolvedValue({ id: "s-old", slug: "the-sounds-of-silence", title: "The Sounds of Silence", display_artist: "Simon & Garfunkel", match: "same" });

    const res = await POST(req({ title: "The Sound of Silence", artist: "Simon & Garfunkel", confirmed: true, add_anyway: true }));

    expect(mockFindExisting).toHaveBeenCalledWith(expect.anything(), ["The Sound of Silence", "The Sound of Silence"], "Simon & Garfunkel");
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ slug: "the-sounds-of-silence" });
  });

  it("lets a possible match through when the user says it's a different song", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockFindExisting.mockResolvedValue({ id: "s-old", slug: "summertime", title: "Summertime", display_artist: null, match: "possible" });
    mockFrom.mockImplementation((table: string) => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s1", slug: "summertime-1" } : { id: "a1" } }) }) }));
      return c;
    });

    const blocked = await POST(req({ title: "Summertime", artist: "Ella Fitzgerald", confirmed: true }));
    const added = await POST(req({ title: "Summertime", artist: "Ella Fitzgerald", confirmed: true, add_anyway: true }));

    expect(blocked.status).toBe(409);
    expect(added.status).toBe(200);
  });

  describe("another tune of a text we hold", () => {
    const hymn = { id: "s-beacon", slug: "harbour-hymn", title: "Harbour Hymn", display_artist: null, match: "possible" };
    const family = {
      text_id: "x1",
      tunes: [{ id: "s-beacon", slug: "harbour-hymn", title: "Harbour Hymn", display_artist: null, tune_id: "t-beacon", tune: "Beacon" }],
    };
    function db(tuneFound: { id: string } | null = null) {
      const inserts: Record<string, any> = {};
      mockFrom.mockImplementation((table: string) => {
        const c: any = {};
        for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
        c.maybeSingle = vi.fn().mockResolvedValue({ data: table === "tunes" ? tuneFound : null, error: null });
        c.insert = vi.fn((row: any) => {
          inserts[table] = row;
          return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s-new", slug: "harbour-hymn-2" } : { id: "a1" } }) }) };
        });
        return c;
      });
      return inserts;
    }
    beforeEach(() => {
      mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
      mockFindExisting.mockResolvedValue(hymn);
      mockFindTextTunes.mockResolvedValue(family);
    });

    it("needs a link to a recording of the tune", async () => {
      db();
      const res = await POST(req({ title: "Harbour Hymn", confirmed: true, add_anyway: true, new_tune: { recording_url: "not a link" } }));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/link to a recording/);
    });

    it("adds it to the text with the video as its own, and tells enrichment it's another tune", async () => {
      const inserts = db();
      const res = await POST(req({
        title: "harbour hymn", artist: "Mara Quill", confirmed: true, add_anyway: true, youtube_id: "abcdefghijk",
        new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ", name: " Westerly " },
      }));
      expect(res.status).toBe(200);
      expect(inserts.songs).toMatchObject({
        title: "Harbour Hymn", display_artist: null, text_id: "x1", tune_id: null,
        add_hints: { other_tune: true, tune: "Westerly" },
      });
      expect(inserts.song_recording_artists).toMatchObject([{ youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }]);
    });

    it("links a tune we have by its name, and opens the song already sung to it", async () => {
      let inserts = db({ id: "t-westerly" });
      await POST(req({ title: "Harbour Hymn", confirmed: true, add_anyway: true, new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ", name: "Westerly" } }));
      expect(inserts.songs).toMatchObject({ tune_id: "t-westerly", add_hints: { other_tune: true } });
      expect(inserts.songs.add_hints).not.toHaveProperty("tune");

      inserts = db({ id: "t-beacon" });
      const res = await POST(req({ title: "Harbour Hymn", confirmed: true, add_anyway: true, new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ", name: "Beacon" } }));
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ id: "s-beacon" });
      expect(inserts.songs).toBeUndefined();
    });

    it("adds a same-titled song by a recording artist the usual way, off the text", async () => {
      const inserts = db();
      const res = await POST(req({ title: "Harbour Hymn", artist: "Mara Quill", confirmed: true, add_anyway: true }));
      expect(res.status).toBe(200);
      expect(mockFindTextTunes).not.toHaveBeenCalled();
      expect(inserts.songs).toMatchObject({ display_artist: "Mara Quill", text_id: null });
    });

    it("needs the link when there's no artist, even without a tune sent", async () => {
      db();
      const res = await POST(req({ title: "Harbour Hymn", confirmed: true, add_anyway: true }));
      expect(res.status).toBe(400);
    });

    it("takes the performer of a Spotify link as the recording", async () => {
      mockSpotifyTrack.mockResolvedValue({ title: "Harbour Hymn", artist: "Mara Quill", spotify_url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", release_year: 2019 });
      const inserts = db();
      await POST(req({ title: "Harbour Hymn", confirmed: true, add_anyway: true, new_tune: { recording_url: "spotify:track:4uLU6hMCjMI75M1A2tKUQC" } }));
      expect(inserts.songs).toMatchObject({ display_artist: "Mara Quill", text_id: "x1" });
      expect(inserts.song_recording_artists).toMatchObject([{ spotify_url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" }]);
    });
  });

  describe("another setting added from a text's page", () => {
    const TEXT = "8b0b6c51-3c4e-4e8e-9f55-0c2f7d1a2b3c";
    const settings = { text_id: TEXT, slug: "harbour-psalm", title: "Harbour Psalm", tuneNames: false, tunes: [] };
    function db() {
      const inserts: Record<string, any> = {};
      mockFrom.mockImplementation((table: string) => {
        const c: any = {};
        for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
        c.maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
        c.insert = vi.fn((row: any) => {
          inserts[table] = row;
          return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s-new", slug: "harbour-psalm-ada-fenn" } : { id: "a1" } }) }) };
        });
        return c;
      });
      return inserts;
    }
    beforeEach(() => {
      mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
      mockFindTextSettings.mockResolvedValue(settings);
    });

    it("adds it to the text under the text's title, named by who sings it, with the composer as a hint", async () => {
      const inserts = db();
      const res = await POST(req({
        title: "anything", text_id: TEXT, confirmed: true, writers_hint: "Ada Fenn", youtube_performer: "Harbour Choir",
        new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ", name: "Not a tune name" },
      }));
      expect(res.status).toBe(200);
      expect(mockFindExisting).not.toHaveBeenCalled();
      expect(inserts.songs).toMatchObject({ title: "Harbour Psalm", display_artist: "Harbour Choir", text_id: TEXT, tune_id: null, add_hints: { other_tune: true, writers: "Ada Fenn" } });
      // A text whose melodies don't go by tune names keeps no tune name.
      expect(inserts.songs.add_hints).not.toHaveProperty("tune");
    });

    it("opens the setting that already has that recording", async () => {
      db();
      mockSettingWithRecording.mockResolvedValue({ id: "s-old", slug: "harbour-psalm-old" });
      const res = await POST(req({ title: "Harbour Psalm", text_id: TEXT, confirmed: true, new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ" } }));
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ slug: "harbour-psalm-old" });
    });

    it("asks who sings it when nothing else tells it apart", async () => {
      mockFrom.mockImplementation((table: string) => {
        const c: any = {};
        for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
        c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
        c.insert = vi.fn(() => ({ select: () => ({ single: async () => (table === "songs" ? { data: null, error: { code: "23505", message: "duplicate key" } } : { data: { id: "a1" } }) }) }));
        return c;
      });
      const res = await POST(req({ title: "Harbour Psalm", text_id: TEXT, confirmed: true, new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ" } }));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/who sings it/);
    });

    it("is a 404 for a text we don't have", async () => {
      mockFindTextSettings.mockResolvedValue(null);
      const res = await POST(req({ title: "Harbour Psalm", text_id: TEXT, confirmed: true, new_tune: { recording_url: "https://youtu.be/dQw4w9WgXcQ" } }));
      expect(res.status).toBe(404);
    });
  });

  describe("other words added from a tune's page", () => {
    const TUNE = "4f1c2a8e-7b3d-4c6e-9a1f-2d3e4f5a6b7c";
    const tune = { id: TUNE, slug: "fernhollow", name: "Fernhollow", tune_credits: [{ role: "composer", person_id: "p-pell" }, { role: "arranger", person_id: "p-arr" }] };
    function db({ found = tune, same = null }: { found?: any; same?: any } = {}) {
      const inserts: Record<string, any> = {};
      mockFrom.mockImplementation((table: string) => {
        const c: any = {};
        for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
        c.maybeSingle = vi.fn().mockResolvedValue({ data: table === "tunes" ? found : table === "songs" ? same : null, error: null });
        c.insert = vi.fn((row: any) => {
          inserts[table] = row;
          return { select: () => ({ single: async () => ({ data: table === "songs" ? { id: "s-new", slug: "evening-lantern" } : { id: "a1" } }) }) };
        });
        return c;
      });
      return inserts;
    }
    beforeEach(() => mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } }));

    it("adds the words on the tune, credits the tune's composer, and asks enrichment only for who wrote the words", async () => {
      const inserts = db();
      const res = await POST(req({ title: "Evening Lantern", tune_id: TUNE, confirmed: true, writers_hint: "Ada Fenn" }));
      expect(res.status).toBe(200);
      expect(mockFindExisting).not.toHaveBeenCalled();
      expect(inserts.songs).toMatchObject({ title: "Evening Lantern", display_artist: null, text_id: null, tune_id: TUNE, add_hints: { other_words: true, tune: "Fernhollow", writers: "Ada Fenn" } });
      expect(inserts.song_composers).toEqual([{ song_id: "s-new", person_id: "p-pell" }]);
      expect(inserts.song_recording_artists).toBeUndefined();
    });

    it("keeps a recording linked with them", async () => {
      const inserts = db();
      const res = await POST(req({ title: "Evening Lantern", tune_id: TUNE, confirmed: true, recording_url: "https://youtu.be/dQw4w9WgXcQ", youtube_performer: "Harbour Choir" }));
      expect(res.status).toBe(200);
      expect(inserts.song_recording_artists).toEqual([expect.objectContaining({ youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })]);
    });

    it("opens the song when these words are already sung to the tune", async () => {
      db({ same: { id: "s-old", slug: "evening-lantern-old" } });
      const res = await POST(req({ title: "Evening Lantern", tune_id: TUNE, confirmed: true }));
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ slug: "evening-lantern-old" });
    });

    it("refuses a link that isn't a recording, and is a 404 for a tune we don't have", async () => {
      db();
      expect((await POST(req({ title: "Evening Lantern", tune_id: TUNE, confirmed: true, recording_url: "not a link" }))).status).toBe(400);
      db({ found: null });
      expect((await POST(req({ title: "Evening Lantern", tune_id: TUNE, confirmed: true }))).status).toBe(404);
    });
  });

  it("answers 409, not 500, when the title is already taken by a song with no artist or tune", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockFrom.mockImplementation(() => {
      const c: any = {};
      for (const m of ["select", "ilike", "is", "limit", "eq"]) c[m] = vi.fn().mockReturnValue(c);
      c.maybeSingle = vi.fn().mockResolvedValue({ data: null });
      c.insert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: null, error: { code: "23505", message: "duplicate key" } }) }) }));
      return c;
    });
    const res = await POST(req({ title: "Harbour Hymn", confirmed: true }));
    expect(res.status).toBe(409);
  });
});
