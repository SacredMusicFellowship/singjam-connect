import { beforeEach, describe, expect, it, vi } from "vitest";

const { refreshSongPages, submitChart, setChartAsEditor } = vi.hoisted(() => ({ refreshSongPages: vi.fn(), submitChart: vi.fn(), setChartAsEditor: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => "admin-client" }));
vi.mock("@/lib/refreshCatalogue", () => ({ refreshSongPages }));
vi.mock("@/lib/requestUser", () => ({ requestUser: async () => ({ id: "u1" }) }));
vi.mock("@/lib/auth", () => ({ requireRole: async () => ({ ok: true, user: { id: "ed" } }) }));
vi.mock("@/lib/chordCharts", async (actual) => ({ ...(await actual<typeof import("@/lib/chordCharts")>()), submitChart, setChartAsEditor }));

import { ChartError } from "@/lib/chordCharts";
import { POST, PUT } from "./route";

const send = (method: "POST" | "PUT") =>
  (method === "POST" ? POST : PUT)(new Request("https://singjam.org/api/songs/s1/charts", { method, body: JSON.stringify({ url: "x" }) }), { params: Promise.resolve({ id: "s1" }) });

beforeEach(() => { vi.clearAllMocks(); refreshSongPages.mockResolvedValue(undefined); });

describe("a song's chart", () => {
  it("shows on the song's page once a member adds it", async () => {
    submitChart.mockResolvedValue({ live: true });
    expect(await (await send("POST")).json()).toEqual({ live: true });
    expect(refreshSongPages).toHaveBeenCalledWith("admin-client", ["s1"]);
  });

  it("shows even when the step after saving it fails", async () => {
    submitChart.mockRejectedValue(new ChartError("timeout", 500));
    expect((await send("POST")).status).toBe(500);
    expect(refreshSongPages).toHaveBeenCalledWith("admin-client", ["s1"]);
  });

  it("shows on the song's page once a song editor changes it", async () => {
    expect((await send("PUT")).status).toBe(200);
    expect(refreshSongPages).toHaveBeenCalledWith("admin-client", ["s1"]);
  });
});
