import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { answers, limit } = vi.hoisted(() => ({ answers: { song: null as any, id: null as string | null }, limit: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/components/SongPageContent", () => ({ default: () => null }));
vi.mock("@/lib/supabase/anon", () => ({ supabaseAnon: () => { const q: any = { from: () => q, select: () => q, not: () => q, order: () => q, limit }; return q; } }));
vi.mock("@/lib/supabase/catalogue", () => ({
  songTag: (id: string) => id,
  supabaseCatalogue: () => {
    const q: any = { from: () => q, select: () => q, eq: () => q, maybeSingle: async () => ({ data: answers.song, error: null }) };
    q.rpc = async (name: string) => ({ data: name === "resolve_song_slug" ? answers.id : null, error: null });
    return q;
  },
}));

import SongPage, { generateStaticParams } from "./page";

const open = (slug: string) => SongPage({ params: Promise.resolve({ slug }) });

beforeEach(() => { limit.mockReset(); answers.song = null; answers.id = null; });

describe("a song's page", () => {
  it("is a 404 when no song has the address, or it was deleted", async () => {
    await expect(open("no-such-song")).rejects.toThrow("NOT_FOUND");
    answers.id = "deleted";
    await expect(open("deleted-song")).rejects.toThrow("NOT_FOUND");
  });

  it("is still served while the song fills itself in", async () => {
    answers.id = "new";
    answers.song = { id: "new", enrichment_started_at: new Date().toISOString(), enrichment_finished_at: null };
    await expect(open("new-song")).resolves.toBeTruthy();
  });
});

describe("the song pages built ahead", () => {
  const failed = { data: null, error: new Error("timeout") };
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("waits a moment and tries again after a failed read", async () => {
    limit.mockResolvedValueOnce(failed).mockResolvedValueOnce({ data: [{ slug: "jolene" }], error: null });
    const built = generateStaticParams();
    await vi.advanceTimersByTimeAsync(2900);
    expect(limit).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(await built).toEqual([{ slug: "jolene" }]);
  });

  it("fails the build when every try fails", async () => {
    limit.mockResolvedValue(failed);
    const built = expect(generateStaticParams()).rejects.toThrow("timeout");
    await vi.runAllTimersAsync();
    await built;
    expect(limit).toHaveBeenCalledTimes(3);
  });
});
