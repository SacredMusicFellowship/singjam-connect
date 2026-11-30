import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockRequireRole, db } = vi.hoisted(() => ({
  mockRequireRole: vi.fn(),
  db: {
    recording: null as { artist_id: string } | null,
    updates: [] as { table: string; values: Record<string, unknown>; filters: [string, unknown][] }[],
  },
}));

vi.mock("@/lib/auth", () => ({ requireRole: mockRequireRole }));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: (table: string) => {
      let update: (typeof db.updates)[number] | null = null;
      const builder: any = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        maybeSingle: async () => ({ data: db.recording, error: null }),
        update: (values: Record<string, unknown>) => {
          update = { table, values, filters: [] };
          db.updates.push(update);
          return builder;
        },
        eq: (col: string, val: unknown) => {
          update?.filters.push([col, val]);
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

  it("saves a Spotify link on the song's first recording", async () => {
    db.recording = { artist_id: "artist-1" };

    const res = await call({ spotify_url: " https://open.spotify.com/track/abc " });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, target: "recording" });
    expect(db.updates).toEqual([
      {
        table: "song_recording_artists",
        values: { spotify_url: "https://open.spotify.com/track/abc" },
        filters: [["song_id", SONG_ID], ["artist_id", "artist-1"]],
      },
    ]);
  });

  it("saves a YouTube link on the first recording when there is one", async () => {
    db.recording = { artist_id: "artist-1" };

    const res = await call({ youtube_url: "https://www.youtube.com/watch?v=abcdefghijk" });

    expect(await res.json()).toEqual({ success: true, target: "recording" });
    expect(db.updates[0].table).toBe("song_recording_artists");
  });

  it("keeps a YouTube link on the song when it has no recording", async () => {
    const res = await call({ youtube_url: "https://www.youtube.com/watch?v=abcdefghijk" });

    expect(await res.json()).toEqual({ success: true, target: "song" });
    expect(db.updates).toEqual([
      { table: "songs", values: { youtube_url: "https://www.youtube.com/watch?v=abcdefghijk" }, filters: [["id", SONG_ID]] },
    ]);
  });

  it("asks for a recording before saving a Spotify link on a song without one", async () => {
    const res = await call({ spotify_url: "https://open.spotify.com/track/abc" });

    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/recording/);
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
