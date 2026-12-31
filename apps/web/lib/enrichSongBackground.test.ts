import { afterEach, describe, expect, it, vi } from "vitest";

const { enrichSong, runEnrichmentReview } = vi.hoisted(() => ({ enrichSong: vi.fn(), runEnrichmentReview: vi.fn() }));
vi.mock("./songEnrichment", () => ({ enrichSong, runEnrichmentReview }));
const { runCatalogReview } = vi.hoisted(() => ({ runCatalogReview: vi.fn() }));
vi.mock("./catalogEnrichment", () => ({ runCatalogReview }));
const { requestRefreshFromServer } = vi.hoisted(() => ({ requestRefreshFromServer: vi.fn() }));
vi.mock("./requestCatalogueRefresh", () => ({ requestRefreshFromServer }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({}) }));

import { handler } from "../netlify/functions/enrich-song-background";

const call = (body: object, secret = "s3cret") =>
  handler({ httpMethod: "POST", headers: { "x-enrich-secret": secret }, body: JSON.stringify(body) });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("enrich-song-background", () => {
  it("runs a review when asked for one, and doesn't fill the song", async () => {
    vi.stubEnv("ENRICH_SECRET", "s3cret");
    await call({ songId: "song-1", review: "2026-11-05T00:00:00.000Z" });
    expect(runEnrichmentReview).toHaveBeenCalledWith(expect.anything(), "song-1", "2026-11-05T00:00:00.000Z");
    expect(enrichSong).not.toHaveBeenCalled();
  });

  it("fills a new song otherwise, then refreshes its page, even when filling it failed", async () => {
    vi.stubEnv("ENRICH_SECRET", "s3cret");
    requestRefreshFromServer.mockResolvedValue({ ok: true });
    enrichSong.mockResolvedValue({ decision: {}, usage: [] });
    await call({ songId: "song-1", spotifyReleaseYear: 1964 });
    expect(enrichSong).toHaveBeenCalledWith(expect.anything(), "song-1", { spotifyReleaseYear: 1964 });
    expect(runEnrichmentReview).not.toHaveBeenCalled();
    expect(requestRefreshFromServer).toHaveBeenCalledWith({ songIds: ["song-1"] });

    enrichSong.mockRejectedValue(new Error("model down"));
    await call({ songId: "song-2" });
    expect(requestRefreshFromServer).toHaveBeenLastCalledWith({ songIds: ["song-2"] });
  });

  it("runs a text, tune or prayer review, and nothing for an unknown kind", async () => {
    vi.stubEnv("ENRICH_SECRET", "s3cret");
    await call({ catalogKind: "tune", catalogId: "tune-1", review: "2026-12-18T00:00:00.000Z" });
    expect(runCatalogReview).toHaveBeenCalledWith(expect.anything(), "tune", "tune-1", "2026-12-18T00:00:00.000Z");
    expect(await call({ catalogKind: "song", catalogId: "x", review: "t" })).toEqual({ statusCode: 400 });
    expect(enrichSong).not.toHaveBeenCalled();
  });

  it("refuses a request without the secret", async () => {
    vi.stubEnv("ENRICH_SECRET", "s3cret");
    expect(await call({ songId: "song-1", review: "t" }, "wrong")).toEqual({ statusCode: 401 });
    expect(runEnrichmentReview).not.toHaveBeenCalled();
  });
});
