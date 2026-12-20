import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockNotify } = vi.hoisted(() => ({ mockNotify: vi.fn() }));
vi.mock("@/lib/notifications", () => ({ createNotification: mockNotify }));
beforeEach(() => { mockNotify.mockReset(); mockNotify.mockResolvedValue(undefined); });
import { reportSong, resolveSongReports, songsToReviewCount } from "./songReports";

// A small in-memory stand-in for the PostgREST calls songReports makes.
function fakeDb(seed: { songs?: any[]; reports?: any[]; profiles?: any[]; charts?: any[] } = {}) {
  const tables: Record<string, any[]> = { songs: seed.songs ?? [{ id: "s1", title: "Amazing Grace" }], song_reports: seed.reports ?? [], profiles: seed.profiles ?? [], chord_chart_submissions: seed.charts ?? [] };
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
          order: () => chain,
          range: () => chain,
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

describe("resolveSongReports", () => {
  const seed = () => fakeDb({
    songs: [{ id: "s1", title: "Amazing Grace" }, { id: "s2", title: "Jolene" }],
    reports: [
      { id: "r1", song_id: "s1", reporter_id: "m1", areas: ["title"], note: "x", status: "open" },
      { id: "r2", song_id: "s1", reporter_id: "m2", areas: ["songwriters"], note: "y", status: "open" },
      { id: "r3", song_id: "s1", reporter_id: "m1", areas: ["tags"], note: "z", status: "open" },
      { id: "r4", song_id: "s1", reporter_id: "m3", areas: ["words"], note: "old", status: "dismissed" },
      { id: "r5", song_id: "s2", reporter_id: "m1", areas: ["title"], note: "other song", status: "open" },
    ],
  });

  it("settles every open report on the song and tells each reporter once", async () => {
    const db = seed();
    await resolveSongReports(db, "s1", "ed", "fixed");
    expect(db.tables.song_reports.map((r: any) => [r.id, r.status])).toEqual([["r1", "fixed"], ["r2", "fixed"], ["r3", "fixed"], ["r4", "dismissed"], ["r5", "open"]]);
    expect(db.tables.song_reports[0]).toMatchObject({ resolved_by: "ed", reply: null });
    expect(mockNotify.mock.calls.map((c) => c[0].userId).sort()).toEqual(["m1", "m2"]);
    expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({
      type: "song_review", title: "We fixed “Amazing Grace”", body: "Thanks for reporting it. A song editor made the change.", link: "/songs/s1",
    }));
  });

  it("passes the editor's reply to every reporter when it isn't a problem", async () => {
    const db = seed();
    await resolveSongReports(db, "s1", "ed", "dismissed", " Hymnary agrees with us ");
    expect(db.tables.song_reports[1]).toMatchObject({ status: "dismissed", reply: "Hymnary agrees with us" });
    expect(mockNotify.mock.calls.every((c) => c[0].title === "We checked “Amazing Grace”" && c[0].body === "Hymnary agrees with us")).toBe(true);
  });

  it("doesn't tell the editor about their own report", async () => {
    const db = seed();
    await resolveSongReports(db, "s1", "m2", "fixed");
    expect(mockNotify.mock.calls.map((c) => c[0].userId)).toEqual(["m1"]);
  });

  it("won't settle a song's reports twice", async () => {
    const db = seed();
    await resolveSongReports(db, "s1", "ed", "fixed");
    await expect(resolveSongReports(db, "s1", "boss", "dismissed")).rejects.toMatchObject({ status: 409 });
    expect(mockNotify).toHaveBeenCalledTimes(2);
    await expect(resolveSongReports(db, "nope", "ed", "fixed")).rejects.toMatchObject({ status: 404 });
  });

  it("still settles the reports when a notification fails", async () => {
    mockNotify.mockRejectedValue(new Error("down"));
    const db = seed();
    await resolveSongReports(db, "s1", "ed", "fixed");
    expect(db.tables.song_reports[0].status).toBe("fixed");
  });
});

describe("songsToReviewCount", () => {
  it("counts each song once, whether it has open reports, a reported chart or both", async () => {
    const db = fakeDb({
      reports: [
        { id: "a", song_id: "s1", status: "open" },
        { id: "b", song_id: "s1", status: "open" },
        { id: "c", song_id: "s2", status: "fixed" },
        { id: "d", song_id: "s3", status: "open" },
      ],
      charts: [
        { id: "x", song_id: "s3", status: "pending" },
        { id: "y", song_id: "s4", status: "pending" },
        { id: "z", song_id: "s5", status: "approved" },
      ],
    });
    expect(await songsToReviewCount(db)).toBe(3);
  });
});
