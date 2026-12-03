import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockRequireRole, db } = vi.hoisted(() => ({
  mockRequireRole: vi.fn(),
  db: {
    recording: null as { artist_id: string } | null,
    updates: [] as { table: string; values: Record<string, unknown>; filters: [string, unknown][] }[],
  },
}));

vi.mock("@/lib/auth", () => ({ requireRole: mockRequireRole }));
vi.mock("@/lib/songLookup", () => ({
  findKnownArtist: async () => ({ id: "artist-1", name: "Mara Quill" }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: (table: string) => {
      let update: (typeof db.updates)[number] | null = null;
      const builder: any = {
        select: () => builder,
        insert: (values: Record<string, unknown>) => {
          db.updates.push({ table, values, filters: [] });
          return builder;
        },
        update: (values: Record<string, unknown>) => {
          update = { table, values, filters: [] };
          db.updates.push(update);
          return builder;
        },
        eq: (col: string, val: unknown) => {
          update?.filters.push([col, val]);
          return builder;
        },
        then: (resolve: (v: { error: null; data: unknown }) => void) =>
          resolve({ error: null, data: db.recording ? [db.recording] : [] }),
      };
      return builder;
    },
  }),
}));

import { PATCH } from "./route";

const SONG_ID = "song-1";
const call = (body: unknown) =>
  PATCH(
    new Request("http://localhost/api/songs/song-1/media", { method: "PATCH", body: JSON.stringify(body) }),
    { params: Promise.resolve({ id: SONG_ID }) }
  );

describe("PATCH /api/songs/[id]/media", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireRole.mockResolvedValue({ ok: true, user: { id: "editor" } });
    db.recording = null;
    db.updates = [];
  });

  it("saves a Spotify link on the named artist's recording", async () => {
    db.recording = { artist_id: "artist-1" };

    const res = await call({ performer: "Mara Quill", spotify_url: " https://open.spotify.com/track/abc " });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, target: "recording" });
    expect(db.updates).toEqual([
      {
        table: "song_recording_artists",
        values: { spotify_url: "https://open.spotify.com/track/abc" },
        filters: [["song_id", SONG_ID], ["artist_id", "artist-1"]],
      },
    ]);
  });

  it("saves a YouTube link on an existing version for the named performer", async () => {
    db.recording = { artist_id: "artist-1" };

    const res = await call({ performer: "Mara Quill", youtube_url: "https://www.youtube.com/watch?v=abcdefghijk" });

    expect(await res.json()).toMatchObject({ success: true, target: "recording" });
    expect(db.updates[0].table).toBe("song_recording_artists");
  });

  it("creates a recording version when the song has none", async () => {
    const res = await call({ performer: "Mara Quill", youtube_url: "https://www.youtube.com/watch?v=abcdefghijk" });

    expect(await res.json()).toEqual({ success: true, target: "recording", position: 0 });
    expect(db.updates).toEqual([
      { table: "song_recording_artists", values: { song_id: SONG_ID, artist_id: "artist-1", position: 0, youtube_url: "https://www.youtube.com/watch?v=abcdefghijk", youtube_ok: true }, filters: [] },
    ]);
  });

  it("requires the performer before saving a link", async () => {
    const res = await call({ spotify_url: "https://open.spotify.com/track/abc" });

    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/performer/);
    expect(db.updates).toEqual([]);
  });

  it("only lets admins and song editors set links", async () => {
    const { NextResponse } = await import("next/server");
    mockRequireRole.mockResolvedValue({ ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) });

    const res = await call({ spotify_url: "https://open.spotify.com/track/abc" });

    expect(mockRequireRole).toHaveBeenCalledWith("admin", "song_editor");
    expect(res.status).toBe(403);
    expect(db.updates).toEqual([]);
  });
});
