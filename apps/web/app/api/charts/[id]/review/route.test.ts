import { expect, it, vi } from "vitest";

const { refreshSongPages, setLive } = vi.hoisted(() => ({ refreshSongPages: vi.fn().mockResolvedValue(undefined), setLive: vi.fn() }));
// One report on song s1's chart, read by the real reviewChart.
const rows: Record<string, unknown> = {
  chord_chart_submissions: { id: "sub", song_id: "s1", url: "https://tabs.ultimate-guitar.com/tab/x/y-chords-1", submitted_by: "ed", status: "pending", reviewed_at: null },
  songs: { id: "s1", title: "Jolene", chord_chart_url: "https://tabs.ultimate-guitar.com/tab/x/y-chords-1", chord_chart_pending: true },
};
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: (table: string) => {
      const q: any = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: rows[table], error: null }), then: (done: any) => done({ data: [], error: null }) };
      q.update = (values: object) => { if (table === "songs") setLive(values); return q; };
      return q;
    },
  }),
}));
vi.mock("@/lib/refreshCatalogue", () => ({ refreshSongPages }));
vi.mock("@/lib/auth", () => ({ requireRole: async () => ({ ok: true, user: { id: "ed" } }) }));

import { POST } from "./route";

it("refreshes the page of the song whose chart was reviewed", async () => {
  const res = await POST(new Request("https://singjam.org/api/charts/sub/review", { method: "POST", body: JSON.stringify({ action: "approve" }) }), { params: Promise.resolve({ id: "sub" }) });
  expect(res.status).toBe(200);
  expect(setLive).toHaveBeenCalled();
  expect(refreshSongPages).toHaveBeenCalledWith(expect.anything(), ["s1"]);
});
