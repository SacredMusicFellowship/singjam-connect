import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockNotify } = vi.hoisted(() => ({ mockNotify: vi.fn() }));
vi.mock("@/lib/notifications", () => ({ createNotification: mockNotify }));
beforeEach(() => mockNotify.mockReset());
import { commentOnChart, pendingChartCount, reportChart, reviewChart, setChartAsEditor, submitChart, ChartError } from "./chordCharts";

// A tiny in-memory stand-in for the few PostgREST calls chordCharts makes.
function fakeDb(seed: { songs: any[]; subs?: any[] }) {
  const tables: Record<string, any[]> = { songs: seed.songs, chord_chart_submissions: seed.subs ?? [], chord_chart_comments: [] };
  let nextId = 1;
  const query = (table: string) => {
    const filters: ((r: any) => boolean)[] = [];
    let orderCol: string | null = null, asc = true;
    const rows = () => {
      let r = tables[table].filter((x) => filters.every((f) => f(x)));
      if (orderCol) r = [...r].sort((a, b) => (a[orderCol!] > b[orderCol!] ? 1 : -1) * (asc ? 1 : -1));
      return r;
    };
    const chain: any = {
      select: () => chain,
      eq: (c: string, v: any) => (filters.push((r) => r[c] === v), chain),
      neq: (c: string, v: any) => (filters.push((r) => r[c] !== v), chain),
      in: (c: string, vs: any[]) => (filters.push((r) => vs.includes(r[c])), chain),
      then: (resolve: any, reject: any) => Promise.resolve({ data: rows(), error: null }).then(resolve, reject),
      order: (c: string, o?: { ascending?: boolean }) => ((orderCol ??= c), (asc = o?.ascending ?? asc), chain),
      limit: () => chain,
      maybeSingle: async () => ({ data: rows()[0] ?? null }),
    };
    return chain;
  };
  return {
    tables,
    from: (table: string) => ({
      select: () => query(table).select(),
      insert: (row: any) => {
        const defaults = table === "chord_chart_submissions" ? { status: "pending", reviewed_at: null } : {};
        const stored = { id: `${table}-${nextId++}`, created_at: new Date(Date.now() + nextId).toISOString(), ...defaults, ...row };
        tables[table].push(stored);
        const done = Promise.resolve({ error: null });
        return { then: done.then.bind(done), select: () => ({ single: async () => ({ data: stored, error: null }) }) };
      },
      update: (vals: any) => ({
        eq: async (c: string, v: any) => {
          tables[table].filter((r) => r[c] === v).forEach((r) => Object.assign(r, vals));
          return { error: null };
        },
      }),
    }),
  } as any;
}

const UG = "https://tabs.ultimate-guitar.com/tab/x/y-chords-1";
const UG2 = "https://tabs.ultimate-guitar.com/tab/x/y-chords-2";
const UG_OFFICIAL = "https://tabs.ultimate-guitar.com/tab/x/y-official-3";

describe("submitChart", () => {
  it("puts a chart live as unreviewed on a song without one", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: null, chord_chart_pending: false }] });
    expect(await submitChart(db, "s1", UG, "u1")).toEqual({ live: true });
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: true });
    expect(db.tables.chord_chart_submissions[0]).toMatchObject({ url: UG, submitted_by: "u1", status: "pending" });
  });

  it("holds a replacement for an approved chart until it's reviewed", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: false }] });
    expect(await submitChart(db, "s1", UG2, "u1")).toEqual({ live: false });
    expect(db.tables.songs[0].chord_chart_url).toBe(UG);
  });

  it("refuses anything that isn't an Ultimate Guitar tab", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: null, chord_chart_pending: false }] });
    await expect(submitChart(db, "s1", "https://example.com/chart.png", "u1")).rejects.toBeInstanceOf(ChartError);
  });

  it("turns away a UG Official chart, saying why, and records nothing", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: null, chord_chart_pending: false }] });
    await expect(submitChart(db, "s1", UG_OFFICIAL, "u1")).rejects.toThrow(/UG Pro/);
    expect(db.tables.chord_chart_submissions).toHaveLength(0);
    expect(db.tables.songs[0].chord_chart_url).toBeNull();
  });
});

describe("reviewChart", () => {
  const seed = () => fakeDb({
    songs: [{ id: "s1", chord_chart_url: UG2, chord_chart_pending: true }],
    subs: [
      { id: "old", song_id: "s1", url: UG, submitted_by: null, status: "approved", reviewed_at: "2026-01-01", created_at: "2026-01-01" },
      { id: "new", song_id: "s1", url: UG2, submitted_by: "u1", status: "pending", reviewed_at: null, created_at: "2026-11-01" },
    ],
  });

  it("approving makes the chart reviewed", async () => {
    const db = seed();
    await reviewChart(db, "new", { id: "ed", role: "song_editor" }, "approve");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG2, chord_chart_pending: false });
    expect(db.tables.chord_chart_submissions[1]).toMatchObject({ status: "approved", reviewed_by: "ed" });
  });

  it("won't approve a UG Official chart, but it can still be rejected", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG_OFFICIAL, chord_chart_pending: true }],
      subs: [{ id: "off", song_id: "s1", url: UG_OFFICIAL, submitted_by: "u1", status: "pending", reviewed_at: null, created_at: "2026-11-01" }],
    });
    await expect(reviewChart(db, "off", { id: "ed", role: "admin" }, "approve")).rejects.toThrow(/UG Pro/);
    await expect(reviewChart(db, "off", { id: "ed", role: "admin" }, "replace", UG_OFFICIAL)).rejects.toThrow(/UG Pro/);
    await reviewChart(db, "off", { id: "ed", role: "admin" }, "reject");
    expect(db.tables.chord_chart_submissions[0].status).toBe("rejected");
  });

  it("rejecting the live chart puts the last approved one back", async () => {
    const db = seed();
    await reviewChart(db, "new", { id: "ed", role: "admin" }, "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: false });
  });

  it("a replacement goes up unreviewed, for someone else to check", async () => {
    const db = seed();
    const UG3 = "https://tabs.ultimate-guitar.com/tab/x/y-chords-3";
    await reviewChart(db, "new", { id: "ed", role: "song_editor" }, "replace", UG3);
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG3, chord_chart_pending: true });
    expect(db.tables.chord_chart_submissions.at(-1)).toMatchObject({ url: UG3, submitted_by: "ed", status: "pending" });
  });

  it("rejecting the live chart with nothing approved puts the newest waiting chart up, unreviewed", async () => {
    const UG3 = "https://tabs.ultimate-guitar.com/tab/x/y-chords-3";
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: true }],
      subs: [
        { id: "live", song_id: "s1", url: UG, submitted_by: "u1", status: "pending", created_at: "2026-11-01" },
        { id: "waiting", song_id: "s1", url: UG3, submitted_by: "u2", status: "pending", created_at: "2026-11-02" },
      ],
    });
    await reviewChart(db, "live", { id: "ed", role: "song_editor" }, "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG3, chord_chart_pending: true });
  });

  it("rejecting the live chart never puts a UG Official chart back up", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG2, chord_chart_pending: true }],
      subs: [
        { id: "old", song_id: "s1", url: UG, submitted_by: null, status: "approved", reviewed_at: "2026-01-01", created_at: "2026-01-01" },
        { id: "off", song_id: "s1", url: UG_OFFICIAL, submitted_by: null, status: "approved", reviewed_at: "2026-06-01", created_at: "2026-06-01" },
        { id: "wait", song_id: "s1", url: "https://tabs.ultimate-guitar.com/tab/x/y-official-4", submitted_by: "u2", status: "pending", reviewed_at: null, created_at: "2026-10-01" },
        { id: "new", song_id: "s1", url: UG2, submitted_by: "u1", status: "pending", reviewed_at: null, created_at: "2026-11-01" },
      ],
    });
    await reviewChart(db, "new", { id: "ed", role: "admin" }, "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: false });
  });

  it("rejecting the only chart takes it down", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: true }],
      subs: [{ id: "live", song_id: "s1", url: UG, submitted_by: "u1", status: "pending", created_at: "2026-11-01" }],
    });
    await reviewChart(db, "live", { id: "ed", role: "song_editor" }, "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: null, chord_chart_pending: false });
  });

  it("reports a failed write instead of succeeding", async () => {
    const db = seed();
    const from = db.from;
    db.from = (t: string) => (t === "songs" ? { ...from(t), update: () => ({ eq: async () => ({ error: { message: "boom" } }) }) } : from(t));
    await expect(reviewChart(db, "new", { id: "ed", role: "admin" }, "approve")).rejects.toMatchObject({ status: 500 });
  });

  it("lets an admin approve a chart they added", async () => {
    const db = seed();
    await reviewChart(db, "new", { id: "u1", role: "admin" }, "approve");
    expect(db.tables.chord_chart_submissions[1]).toMatchObject({ status: "approved", reviewed_by: "u1" });
  });

  it("won't let a song editor review their own chart, or a member review at all", async () => {
    const db = seed();
    await expect(reviewChart(db, "new", { id: "u1", role: "song_editor" }, "approve")).rejects.toMatchObject({ status: 403 });
    await expect(reviewChart(db, "new", { id: "m", role: "member" }, "approve")).rejects.toMatchObject({ status: 403 });
  });
});

describe("reportChart", () => {
  it("sends the live chart back to review, with the note as a report comment", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: false }],
      subs: [{ id: "a", song_id: "s1", url: UG, submitted_by: null, status: "approved", created_at: "2026-01-01" }],
    });
    await reportChart(db, "s1", "wrong key", "r1");
    expect(db.tables.songs[0].chord_chart_pending).toBe(true);
    expect(db.tables.chord_chart_submissions[0]).toMatchObject({ status: "pending" });
    expect(db.tables.chord_chart_submissions[0].note).toBeUndefined();
    expect(db.tables.chord_chart_comments[0]).toMatchObject({ submission_id: "a", author_id: "r1", kind: "report", body: "wrong key" });
  });

  it("records a chart with no record before reporting it, and fills in a blank note", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: false }] });
    await reportChart(db, "s1", "  ", "r1");
    const sub = db.tables.chord_chart_submissions[0];
    expect(sub).toMatchObject({ url: UG, status: "pending" });
    expect(db.tables.chord_chart_comments[0]).toMatchObject({ submission_id: sub.id, kind: "report", body: "Something's wrong with this chart" });
  });
});

describe("comments", () => {
  const seed = () => fakeDb({
    songs: [{ id: "s1", chord_chart_url: UG2, chord_chart_pending: true }],
    subs: [{ id: "new", song_id: "s1", url: UG2, submitted_by: "u1", status: "pending", created_at: "2026-11-01" }],
  });

  it("a reviewer can comment, even on a chart they added", async () => {
    const db = seed();
    await commentOnChart(db, "new", "u1", " check the bridge ");
    expect(db.tables.chord_chart_comments[0]).toMatchObject({ submission_id: "new", author_id: "u1", kind: "comment", body: "check the bridge" });
  });

  it("refuses an empty or overlong comment, or one on a missing chart", async () => {
    const db = seed();
    await expect(commentOnChart(db, "new", "ed", "   ")).rejects.toMatchObject({ status: 400 });
    await expect(commentOnChart(db, "new", "ed", "x".repeat(1001))).rejects.toMatchObject({ status: 400 });
    await expect(commentOnChart(db, "nope", "ed", "hi")).rejects.toMatchObject({ status: 404 });
  });

  it("keeps a reject or replace reason as a comment", async () => {
    const db = seed();
    await reviewChart(db, "new", { id: "ed", role: "song_editor" }, "reject", undefined, "wrong key");
    expect(db.tables.chord_chart_comments[0]).toMatchObject({ submission_id: "new", author_id: "ed", kind: "reject", body: "wrong key" });
  });

  it("adds no comment when no reason is given", async () => {
    const db = seed();
    await reviewChart(db, "new", { id: "ed", role: "song_editor" }, "reject", undefined, "  ");
    expect(db.tables.chord_chart_comments).toHaveLength(0);
  });

  it("a reason can't sneak past the own-chart rule", async () => {
    const db = seed();
    await expect(reviewChart(db, "new", { id: "u1", role: "song_editor" }, "reject", undefined, "mine")).rejects.toMatchObject({ status: 403 });
    expect(db.tables.chord_chart_comments).toHaveLength(0);
  });
});

describe("setChartAsEditor", () => {
  it("records an editor's new chart as approved by them and puts it live", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: false }] });
    await setChartAsEditor(db, "s1", ` ${UG2} `, "ed");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG2, chord_chart_pending: false });
    expect(db.tables.chord_chart_submissions[0]).toMatchObject({ url: UG2, submitted_by: "ed", status: "approved", reviewed_by: "ed" });
  });

  it("approves a waiting submission of the same link instead of adding another", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: true }],
      subs: [{ id: "w", song_id: "s1", url: UG, submitted_by: "u1", status: "pending", created_at: "2026-11-01" }],
    });
    await setChartAsEditor(db, "s1", UG, "ed");
    expect(db.tables.chord_chart_submissions).toHaveLength(1);
    expect(db.tables.chord_chart_submissions[0]).toMatchObject({ status: "approved", reviewed_by: "ed" });
    expect(db.tables.songs[0].chord_chart_pending).toBe(false);
  });

  it("does nothing when the approved chart is unchanged", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: false }] });
    await setChartAsEditor(db, "s1", UG, "ed");
    expect(db.tables.chord_chart_submissions).toHaveLength(0);
  });

  it("takes the chart down when cleared", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: true }] });
    await setChartAsEditor(db, "s1", "", "ed");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: null, chord_chart_pending: false });
  });

  it("refuses anything that isn't an Ultimate Guitar tab", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: null, chord_chart_pending: false }] });
    await expect(setChartAsEditor(db, "s1", "https://example.com/x", "ed")).rejects.toMatchObject({ status: 400 });
  });
});

describe("pendingChartCount", () => {
  const db = (result: any) => ({ from: () => ({ select: () => ({ eq: async () => result }) }) }) as any;
  it("counts waiting charts directly", async () => {
    expect(await pendingChartCount(db({ count: 137, error: null }))).toBe(137);
  });
  it("throws rather than showing zero when the count fails", async () => {
    await expect(pendingChartCount(db({ count: null, error: { message: "boom" } }))).rejects.toBeInstanceOf(ChartError);
  });
});

describe("telling the person who added a chart", () => {
  const seed = (submittedBy: string | null = "u1") => fakeDb({
    songs: [{ id: "s1", title: "Jolene", slug: "jolene", chord_chart_url: UG2, chord_chart_pending: true }],
    subs: [{ id: "new", song_id: "s1", url: UG2, submitted_by: submittedBy, status: "pending", created_at: "2026-11-01" }],
  });

  it("says it's approved, linking to the song", async () => {
    await reviewChart(seed(), "new", { id: "ed", role: "song_editor" }, "approve");
    expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({
      userId: "u1", type: "chart_review", title: 'Your chord chart for "Jolene" is approved', link: "/songs/s1",
    }));
  });

  it("passes on the reviewer's reason when rejecting or replacing", async () => {
    await reviewChart(seed(), "new", { id: "ed", role: "song_editor" }, "reject", undefined, "wrong key");
    expect(mockNotify).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Your chord chart for "Jolene" wasn\'t approved', body: "wrong key" }));
    await reviewChart(seed(), "new", { id: "ed", role: "song_editor" }, "replace", "https://tabs.ultimate-guitar.com/tab/x/z-1");
    expect(mockNotify).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Your chord chart for "Jolene" was replaced', body: "A song editor found a chart that fits this song better." }));
  });

  it("stays quiet for an admin's own chart and for charts nobody is recorded as adding", async () => {
    await reviewChart(seed(), "new", { id: "u1", role: "admin" }, "approve");
    await reviewChart(seed(null), "new", { id: "ed", role: "song_editor" }, "reject");
    expect(mockNotify).not.toHaveBeenCalled();
  });

  it("keeps the review when the notification fails", async () => {
    mockNotify.mockRejectedValueOnce(new Error("push down"));
    const db = seed();
    await reviewChart(db, "new", { id: "ed", role: "song_editor" }, "approve");
    expect(db.tables.chord_chart_submissions[0].status).toBe("approved");
  });

  it("sends nothing for a report", async () => {
    await reportChart(seed(), "s1", "wrong key", "r1");
    expect(mockNotify).not.toHaveBeenCalled();
  });
});
