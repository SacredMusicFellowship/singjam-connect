import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockRequireRole, mockSpotifyTrack, mockYoutubePerformer, mockFindOrCreateArtist, db } = vi.hoisted(() => ({
  mockRequireRole: vi.fn(),
  mockSpotifyTrack: vi.fn(),
  mockYoutubePerformer: vi.fn(),
  mockFindOrCreateArtist: vi.fn(async (_db: unknown, name: string) => `id:${name}`),
  db: {
    recording: null as { artist_id: string } | null,
    song: { title: "Harbour Hymn", display_artist: null, song_composers: [], song_lyricists: [] } as Record<string, unknown>,
    writes: [] as { table: string; kind: string; values: Record<string, unknown>; filters: [string, unknown][] }[],
  },
}));

vi.mock("@/lib/auth", () => ({ requireRole: mockRequireRole }));
vi.mock("@/lib/songLookup", () => ({ spotifyTrack: mockSpotifyTrack, findOrCreateArtist: mockFindOrCreateArtist }));
vi.mock("@/lib/youtubePerformer", () => ({ youtubePerformer: mockYoutubePerformer }));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: (table: string) => {
      let write: (typeof db.writes)[number] | null = null;
      const builder: any = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        maybeSingle: async () => ({ data: table === "songs" ? db.song : db.recording, error: null }),
        update: (values: Record<string, unknown>) => {
          write = { table, kind: "update", values, filters: [] };
          db.writes.push(write);
          return builder;
        },
        insert: (values: Record<string, unknown>) => {
          db.writes.push({ table, kind: "insert", values, filters: [] });
          return builder;
        },
        eq: (col: string, val: unknown) => {
          write?.filters.push([col, val]);
          return builder;
        },
        then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
      };
      return builder;
    },
  }),
}));

import { PATCH } from "./route";

const SONG_ID = "song-1";
const VIDEO = "https://www.youtube.com/watch?v=abcdefghijk";
const call = (body: unknown) =>
  PATCH(
    new Request("http://localhost/api/songs/song-1/media", { method: "PATCH", body: JSON.stringify(body) }),
    { params: Promise.resolve({ id: SONG_ID }) }
  );

describe("PATCH /api/songs/[id]/media", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireRole.mockResolvedValue({ ok: true, user: { id: "editor" } });
    mockSpotifyTrack.mockResolvedValue(null);
    mockYoutubePerformer.mockResolvedValue({ artist: null, channel: null });
    db.recording = null;
    db.writes = [];
  });

  it("saves a Spotify link on the song's first recording", async () => {
    db.recording = { artist_id: "artist-1" };

    const res = await call({ spotify_url: " https://open.spotify.com/track/abc " });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, target: "recording" });
    expect(db.writes).toEqual([
      {
        table: "song_recording_artists",
        kind: "update",
        values: { spotify_url: "https://open.spotify.com/track/abc" },
        filters: [["song_id", SONG_ID], ["artist_id", "artist-1"]],
      },
    ]);
  });

  it("saves a YouTube link on the first recording without asking who performs it", async () => {
    db.recording = { artist_id: "artist-1" };

    await call({ youtube_url: VIDEO });

    expect(mockYoutubePerformer).not.toHaveBeenCalled();
    expect(db.writes).toEqual([
      { table: "song_recording_artists", kind: "update", values: { youtube_url: VIDEO, youtube_ok: true }, filters: [["song_id", SONG_ID], ["artist_id", "artist-1"]] },
    ]);
  });

  it("makes a recording for the performer the video names when the song has none", async () => {
    mockYoutubePerformer.mockResolvedValue({ artist: "Mara Quill", channel: "MaraQuillVEVO" });

    const res = await call({ youtube_url: VIDEO });

    expect(await res.json()).toEqual({ success: true, target: "recording" });
    expect(db.writes).toEqual([
      { table: "song_recording_artists", kind: "insert", values: { youtube_url: VIDEO, youtube_ok: true, song_id: SONG_ID, artist_id: "id:Mara Quill", position: 0 }, filters: [] },
    ]);
  });

  it("asks who sings a video it can't tell, offering the uploader's name", async () => {
    mockYoutubePerformer.mockResolvedValue({ artist: null, channel: "Harbour Choir Archive" });

    const res = await call({ youtube_url: VIDEO });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ needs_performer: true, channel: "Harbour Choir Archive" });
    expect(db.writes).toEqual([]);
  });

  it("makes the recording for the performer the editor names", async () => {
    await call({ youtube_url: VIDEO, performer: " Mara Quill " });

    expect(mockYoutubePerformer).not.toHaveBeenCalled();
    expect(db.writes[0]).toMatchObject({ kind: "insert", values: { artist_id: "id:Mara Quill" } });
  });

  it("files a video under the unknown recording artist when the editor leaves the name blank", async () => {
    await call({ youtube_url: VIDEO, performer: "" });

    expect(mockFindOrCreateArtist).toHaveBeenCalledWith(expect.anything(), "Unknown recording artist");
    expect(db.writes[0]).toMatchObject({ kind: "insert", values: { artist_id: "id:Unknown recording artist" } });
  });

  it("makes a recording for a Spotify track's artist when the song has none", async () => {
    mockSpotifyTrack.mockResolvedValue({ title: "Harbour Hymn", artist: "Mara Quill", spotify_url: "x", release_year: null });

    await call({ spotify_url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" });

    expect(mockSpotifyTrack).toHaveBeenCalledWith("4uLU6hMCjMI75M1A2tKUQC");
    expect(db.writes).toEqual([
      { table: "song_recording_artists", kind: "insert", values: { spotify_url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", song_id: SONG_ID, artist_id: "id:Mara Quill", position: 0 }, filters: [] },
    ]);
  });

  it("asks for a recording when a Spotify track's artist can't be found", async () => {
    const res = await call({ spotify_url: "https://open.spotify.com/track/abc" });

    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/recording/);
    expect(db.writes).toEqual([]);
  });

  it("only lets admins and song editors set links", async () => {
    const { NextResponse } = await import("next/server");
    mockRequireRole.mockResolvedValue({ ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) });

    const res = await call({ spotify_url: "https://open.spotify.com/track/abc" });

    expect(mockRequireRole).toHaveBeenCalledWith("admin", "song_editor");
    expect(res.status).toBe(403);
    expect(db.writes).toEqual([]);
  });
});
