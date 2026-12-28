import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queueListRefresh, refreshIfChanged } from "./requestCatalogueRefresh";

const fetchMock = vi.fn();
const waiting = (rows: { id: number }[], error: Error | null = null) => {
  const q: any = { select: () => q, is: () => q, limit: async () => ({ data: error ? null : rows, error }) };
  return { from: () => q } as any;
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("ENRICH_SECRET", "s3cret");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://singjam.test");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("the hourly refresh", () => {
  it("doesn't call the site when nothing is waiting", async () => {
    expect(await refreshIfChanged(waiting([]))).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks the site to refresh when something is waiting", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true, changes: 1 }));
    expect(await refreshIfChanged(waiting([{ id: 1 }]))).toEqual({ ok: true, changes: 1 });
    expect(fetchMock).toHaveBeenCalledWith("https://singjam.test/api/songs/revalidate", expect.objectContaining({
      method: "POST", headers: expect.objectContaining({ "x-enrich-secret": "s3cret" }),
    }));
  });

  it("fails when the site or the log can't be reached", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
    await expect(refreshIfChanged(waiting([{ id: 1 }]))).rejects.toThrow("500");
    await expect(refreshIfChanged(waiting([], new Error("down")))).rejects.toThrow("down");
  });
});

describe("the weekly list refresh", () => {
  it("queues a change that reaches no song", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    await queueListRefresh({ from: () => ({ insert }) } as any);
    expect(insert).toHaveBeenCalledWith({ song_ids: [], source: "weekly" });
  });
});
