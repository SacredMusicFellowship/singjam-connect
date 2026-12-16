import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { mockCalls } from "@singjam/test-fixtures/msw";
import { mockServer } from "@singjam/test-fixtures/msw/node";

const { db } = vi.hoisted(() => ({
  db: {
    userId: "owner" as string | null,
    playlistId: null as string | null,
    trackIds: [] as string[],
    setUpdates: [] as Record<string, unknown>[],
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: async () => ({ auth: { getUser: async () => ({ data: { user: db.userId ? { id: db.userId } : null } }) } }),
}));
vi.mock("@/lib/resend", () => ({ resend: { emails: { send: vi.fn() } }, FROM_ADDRESS: "test@singjam.test" }));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: (table: string) => {
      const builder: any = {
        select: () => builder,
        eq: () => builder,
        in: () => builder,
        maybeSingle: async () => ({ data: null }),
        single: async () => ({ data: { owner_user_id: "owner", name: "Harbour Night", spotify_playlist_id: db.playlistId } }),
        order: async () => ({
          data: db.trackIds.map((id, i) => ({
            song_id: `song-${i}`,
            position: i,
            songs: { song_recording_artists: [{ position: 0, spotify_url: `https://open.spotify.com/track/${id}` }] },
          })),
        }),
        update: (values: Record<string, unknown>) => {
          if (table === "sets") db.setUpdates.push(values);
          return builder;
        },
      };
      return builder;
    },
  }),
}));

import { POST } from "./route";

const NEW_ID = "mockplaylist000000000001";
const sync = () => POST(new Request("http://localhost/api/sets/set-1/playlists/spotify", { method: "POST" }), { params: Promise.resolve({ id: "set-1" }) });
const apiCalls = () =>
  mockCalls("spotify")
    .filter((c) => new URL(c.url).hostname === "api.spotify.com")
    .map((c) => ({ call: `${c.method} ${new URL(c.url).pathname}`, body: JSON.parse(c.body) }));

describe("POST /api/sets/[id]/playlists/spotify", () => {
  beforeEach(() => {
    vi.stubEnv("SPOTIFY_CLIENT_ID", "fake");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "fake");
    vi.stubEnv("SPOTIFY_REFRESH_TOKEN", "fake");
    Object.assign(db, { userId: "owner", playlistId: null, trackIds: ["trackA", "trackB"], setUpdates: [] });
  });

  it("creates a playlist for a set that has none", async () => {
    const res = await sync();
    expect(await res.json()).toMatchObject({ url: `https://open.spotify.com/playlist/${NEW_ID}`, added: 2, total: 2 });
    expect(apiCalls()).toEqual([
      { call: "POST /v1/me/playlists", body: { name: "Harbour Night", description: "Created from SingJam", public: false } },
      { call: `POST /v1/playlists/${NEW_ID}/items`, body: { uris: ["spotify:track:trackA", "spotify:track:trackB"] } },
    ]);
    expect(db.setUpdates).toContainEqual({ spotify_playlist_id: NEW_ID });
  });

  it("replaces the songs of an existing playlist, 100 at a time", async () => {
    Object.assign(db, { playlistId: "existing", trackIds: Array.from({ length: 101 }, (_, i) => `track${i}`) });
    const res = await sync();
    expect(await res.json()).toMatchObject({ url: "https://open.spotify.com/playlist/existing", added: 101 });
    const calls = apiCalls();
    expect(calls.map((c) => c.call)).toEqual(["PUT /v1/playlists/existing/items", "POST /v1/playlists/existing/items"]);
    expect(calls.map((c) => c.body.uris.length)).toEqual([100, 1]);
  });

  it("makes a new playlist when Spotify can't find the old one (deleted, or on another account)", async () => {
    db.playlistId = "gone";
    mockServer.use(http.put("https://api.spotify.com/v1/playlists/gone/items", () => new HttpResponse(null, { status: 404 })));
    const res = await sync();
    expect(await res.json()).toMatchObject({ url: `https://open.spotify.com/playlist/${NEW_ID}` });
    expect(db.setUpdates).toContainEqual({ spotify_playlist_id: NEW_ID });
  });

  it("keeps the old playlist when Spotify fails for another reason", async () => {
    db.playlistId = "existing";
    mockServer.use(http.put("https://api.spotify.com/v1/playlists/existing/items", () => new HttpResponse(null, { status: 500 })));
    expect((await sync()).status).toBe(502);
    expect(db.setUpdates).toEqual([]);
  });

  it("turns away someone who can't edit the set", async () => {
    db.userId = "stranger";
    expect((await sync()).status).toBe(403);
    expect(apiCalls()).toEqual([]);
  });
});
