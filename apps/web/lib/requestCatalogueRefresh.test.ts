import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queueListRefresh, requestRefreshFromServer } from "./requestCatalogueRefresh";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("ENRICH_SECRET", "s3cret");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://singjam.test");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("the hourly refresh", () => {
  it("asks the site to refresh, with the server's secret", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true, changes: 1 }));
    expect(await requestRefreshFromServer()).toEqual({ ok: true, changes: 1 });
    expect(fetchMock).toHaveBeenCalledWith("https://singjam.test/api/songs/revalidate", expect.objectContaining({
      method: "POST", headers: expect.objectContaining({ "x-enrich-secret": "s3cret" }),
    }));
  });

  it("fails when the site does", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
    await expect(requestRefreshFromServer()).rejects.toThrow("500");
  });
});

describe("the weekly list refresh", () => {
  it("queues a change that reaches no song", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    await queueListRefresh({ from: () => ({ insert }) } as any);
    expect(insert).toHaveBeenCalledWith({ song_ids: [], source: "weekly" });
  });
});
