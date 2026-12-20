import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockNotify } = vi.hoisted(() => ({ mockNotify: vi.fn() }));
vi.mock("@/lib/notifications", () => ({ createNotification: mockNotify }));
beforeEach(() => { mockNotify.mockReset(); mockNotify.mockResolvedValue(undefined); });
import { reportSong, resolveSongReport, openSongReportCount } from "./songReports";

// A small in-memory stand-in for the PostgREST calls songReports makes.
function fakeDb(seed: { songs?: any[]; reports?: any[]; profiles?: any[] } = {}) {
  const tables: Record<string, any[]> = { songs: seed.songs ?? [{ id: "s1", title: "Amazing Grace" }], song_reports: seed.reports ?? [], profiles: seed.profiles ?? [] };
  let nextId = 1;
  const filtered = (table: string, filters: ((r: any) => boolean)[]) => tables[table].filter((x) => filters.every((f) => f(x)));
  const withSong = (r: any) => ({ ...r, songs: tables.songs.find((s) => s.id === r.song_id) ?? null });
  return {
    tables,
    from: (table: string) => ({
      select: (_cols?: string, opts?: { head?: boolean }) => {
        const filters: ((r: any) => boolean)[] = [];
        const chain: any = {
          eq: (c: string, v: any) => (filters.push((r) => r[c] === v), chain),
          in: (c: string, vs: any[]) => (filters.push((r) => vs.includes(r[c])), chain),
          overlaps: (c: string, vs: any[]) => (filters.push((r) => (r[c] ?? []).some((x: any) => vs.includes(x))), chain),
          maybeSingle: async () => ({ data: filtered(table, filters)[0] ?? null, error: null }),
          then: (resolve: any, reject: any) =>
            Promise.resolve(opts?.head ? { count: filtered(table, filters).length, error: null } : { data: filtered(table, filters), error: null }).then(resolve, reject),
        };
        return chain;
      },
      insert: async (row: any) => {
        tables[table].push({ id: `r${nextId++}`, status: "open", ...row });
        return { error: null };
      },
      update: (vals: any) => {
        const filters: ((r: any) => boolean)[] = [];
        const chain: any = {
          eq: (c: string, v: any) => (filters.push((r) => r[c] === v), chain),
          select: async () => {
            const hit = filtered(table, filters);
            hit.forEach((r) => Object.assign(r, vals));
            return { data: hit.map(withSong), error: null };
          },
        };
        return chain;
      },
    }),
  } as any;
}

const editors = [{ id: "ed", role: "song_editor" }, { id: "boss", role: "admin" }, { id: "m1", role: "member" }];

describe("reportSong", () => {
  it("saves the report and tells song editors and admins in the app only", async () => {
    const db = fakeDb({ profiles: editors });
    await reportSong(db, "s1", { areas: ["tags", "songwriters", "chart"], note: " John Newton ", sourceUrl: "https://hymnary.org/text/amazing_grace" }, "m1");
    expect(db.tables.song_reports).toEqual([
      expect.objectContaining({ song_id: "s1", reporter_id: "m1", areas: ["songwriters", "tags"], note: "John Newton", source_url: "https://hymnary.org/text/amazing_grace", status: "open" }),
    ]);
    expect(mockNotify.mock.calls.map((c) => c[0].userId).sort()).toEqual(["boss", "ed", "m1"].filter((id) => id !== "m1"));
    expect(mockNotify.mock.calls[0][0]).toMatchObject({ type: "song_report", push: false, title: "Someone reported a problem with “Amazing Grace”", body: "Songwriters · Tags: John Newton" });
  });

  it("doesn't tell an editor about their own report", async () => {
    const db = fakeDb({ profiles: editors });
    await reportSong(db, "s1", { areas: ["title"], note: "x" }, "ed");
    expect(mockNotify.mock.calls.map((c) => c[0].userId)).toEqual(["boss"]);
  });

  it("turns away a report that repeats an area the member already has open on the song", async () => {
    const db = fakeDb();
    await reportSong(db, "s1", { areas: ["tags", "title"], note: "Not a hymn" }, "m1");
    await expect(reportSong(db, "s1", { areas: ["words", "tags"], note: "Again" }, "m1")).rejects.toMatchObject({
      status: 409,
      message: "You've already reported Tags. A song editor will take a look.",
    });
    await reportSong(db, "s1", { areas: ["words"], note: "Different area" }, "m1");
    await reportSong(db, "s1", { areas: ["tags"], note: "Someone else" }, "m2");
    db.tables.song_reports[0].status = "fixed";
    await reportSong(db, "s1", { areas: ["tags"], note: "Wrong again" }, "m1");
    expect(db.tables.song_reports).toHaveLength(4);
  });

  it("refuses a chord chart report alone, an empty note or a missing song", async () => {
    const db = fakeDb();
    await expect(reportSong(db, "s1", { areas: ["chart"], note: "x" }, "m1")).rejects.toMatchObject({ status: 400 });
    await expect(reportSong(db, "s1", { areas: ["title"], note: " " }, "m1")).rejects.toMatchObject({ status: 400 });
    await expect(reportSong(db, "nope", { areas: ["title"], note: "x" }, "m1")).rejects.toMatchObject({ status: 404 });
    expect(db.tables.song_reports).toHaveLength(0);
  });
});

describe("resolveSongReport", () => {
  const seed = () => fakeDb({ reports: [{ id: "r1", song_id: "s1", reporter_id: "m1", areas: ["title"], note: "x", status: "open" }] });

  it("marks it fixed and tells the reporter", async () => {
    const db = seed();
    await resolveSongReport(db, "r1", "ed", "fixed");
    expect(db.tables.song_reports[0]).toMatchObject({ status: "fixed", resolved_by: "ed", reply: null });
    expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({
      userId: "m1", type: "song_review", title: "We fixed “Amazing Grace”", body: "Thanks for reporting it. A song editor made the change.", link: "/songs/s1",
    }));
  });

  it("passes on the editor's reply when it isn't a problem", async () => {
    const db = seed();
    await resolveSongReport(db, "r1", "ed", "dismissed", " Hymnary agrees with us ");
    expect(db.tables.song_reports[0]).toMatchObject({ status: "dismissed", reply: "Hymnary agrees with us" });
    expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({ title: "We checked “Amazing Grace”", body: "Hymnary agrees with us" }));
  });

  it("won't settle a report twice", async () => {
    const db = seed();
    await resolveSongReport(db, "r1", "ed", "fixed");
    await expect(resolveSongReport(db, "r1", "boss", "dismissed")).rejects.toMatchObject({ status: 409 });
    expect(db.tables.song_reports[0].status).toBe("fixed");
    expect(mockNotify).toHaveBeenCalledTimes(1);
    await expect(resolveSongReport(db, "nope", "ed", "fixed")).rejects.toMatchObject({ status: 404 });
  });

  it("still settles the report when the notification fails", async () => {
    mockNotify.mockRejectedValue(new Error("down"));
    const db = seed();
    await resolveSongReport(db, "r1", "ed", "fixed");
    expect(db.tables.song_reports[0].status).toBe("fixed");
  });
});

describe("openSongReportCount", () => {
  it("counts only open reports", async () => {
    const db = fakeDb({ reports: [{ id: "a", status: "open" }, { id: "b", status: "fixed" }, { id: "c", status: "open" }] });
    expect(await openSongReportCount(db)).toBe(2);
  });
});
