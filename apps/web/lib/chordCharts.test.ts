import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockNotify } = vi.hoisted(() => ({ mockNotify: vi.fn() }));
vi.mock("@/lib/notifications", () => ({ createNotification: mockNotify }));
beforeEach(() => { mockNotify.mockReset(); });
import { commentOnChart, pendingChartCount, reportChart, reviewChart, setChartAsEditor, submitChart, ChartError } from "./chordCharts";

// A tiny in-memory stand-in for the few PostgREST calls chordCharts makes.
function fakeDb(seed: { songs: any[]; subs?: any[]; comments?: any[]; profiles?: any[] }) {
  const tables: Record<string, any[]> = { songs: seed.songs, chord_chart_submissions: seed.subs ?? [], chord_chart_comments: seed.comments ?? [], profiles: seed.profiles ?? [] };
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
        const defaults = table === "chord_chart_submissions" ? { status: "approved", reviewed_at: null } : {};
        const stored = { id: `${table}-${nextId++}`, created_at: new Date(Date.now() + nextId).toISOString(), ...defaults, ...row };
        tables[table].push(stored);
        const done = Promise.resolve({ error: null });
        return { then: done.then.bind(done), select: () => ({ single: async () => ({ data: stored, error: null }) }) };
      },
      update: (vals: any) => {
        const filters: ((r: any) => boolean)[] = [];
        const run = () => {
          const hit = tables[table].filter((r) => filters.every((f) => f(r)));
          hit.forEach((r) => Object.assign(r, vals));
          return { data: hit, error: null };
        };
        const chain: any = {
          eq: (c: string, v: any) => (filters.push((r) => r[c] === v), chain),
          is: (c: string, v: any) => (filters.push((r) => (r[c] ?? null) === v), chain),
          select: () => chain,
          then: (resolve: any, reject: any) => Promise.resolve(run()).then(resolve, reject),
        };
        return chain;
      },
    }),
  } as any;
}

const UG = "https://tabs.ultimate-guitar.com/tab/x/y-chords-1";
const UG2 = "https://tabs.ultimate-guitar.com/tab/x/y-chords-2";
const UG3 = "https://tabs.ultimate-guitar.com/tab/x/y-chords-3";
const UG_OFFICIAL = "https://tabs.ultimate-guitar.com/tab/x/y-official-3";

describe("submitChart", () => {
  it("puts a chart live and counts it as good on a song without one", async () => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: null, chord_chart_pending: false }] });
    expect(await submitChart(db, "s1", UG, "u1")).toEqual({ live: true });
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: false });
    expect(db.tables.chord_chart_submissions[0]).toMatchObject({ url: UG, submitted_by: "u1", status: "approved" });
  });

  it.each([false, true])("won't replace a chart the song already has (reported: %s)", async (reported) => {
    const db = fakeDb({ songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: reported }] });
    await expect(submitChart(db, "s1", UG2, "u1")).rejects.toMatchObject({ status: 409 });
    expect(db.tables.songs[0].chord_chart_url).toBe(UG);
    expect(db.tables.chord_chart_submissions).toHaveLength(0);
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
    await reviewChart(db, "new", "ed", "approve");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG2, chord_chart_pending: false });
    expect(db.tables.chord_chart_submissions[1]).toMatchObject({ status: "approved", reviewed_by: "ed" });
  });

  it("won't approve a UG Official chart, but it can still be rejected", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG_OFFICIAL, chord_chart_pending: true }],
      subs: [{ id: "off", song_id: "s1", url: UG_OFFICIAL, submitted_by: "u1", status: "pending", reviewed_at: null, created_at: "2026-11-01" }],
    });
    await expect(reviewChart(db, "off", "ed", "approve")).rejects.toThrow(/UG Pro/);
    await expect(reviewChart(db, "off", "ed", "replace", UG_OFFICIAL)).rejects.toThrow(/UG Pro/);
    await reviewChart(db, "off", "ed", "reject");
    expect(db.tables.chord_chart_submissions[0].status).toBe("rejected");
  });

  it("rejecting the live chart puts the last approved one back", async () => {
    const db = seed();
    await reviewChart(db, "new", "ed", "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: false });
  });

  it("a replacement is good straight away", async () => {
    const db = seed();
    await reviewChart(db, "new", "ed", "replace", UG3);
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG3, chord_chart_pending: false });
    expect(db.tables.chord_chart_submissions[1].status).toBe("rejected");
    expect(db.tables.chord_chart_submissions.at(-1)).toMatchObject({ url: UG3, submitted_by: "ed", status: "approved" });
  });

  it("won't replace a chart with itself, or settle the same report twice", async () => {
    const db = seed();
    await expect(reviewChart(db, "new", "ed", "replace", UG2)).rejects.toMatchObject({ status: 400 });
    await reviewChart(db, "new", "ed", "approve");
    await expect(reviewChart(db, "new", "ed2", "reject")).rejects.toMatchObject({ status: 409 });
    expect(db.tables.songs[0].chord_chart_url).toBe(UG2);
  });

  it("lets a song editor settle a report on a chart they added", async () => {
    const db = seed();
    await reviewChart(db, "new", "u1", "approve");
    expect(db.tables.chord_chart_submissions[1]).toMatchObject({ status: "approved", reviewed_by: "u1" });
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
    await reviewChart(db, "new", "ed", "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: false });
  });

  it("rejecting the only chart takes it down", async () => {
    const db = fakeDb({
      songs: [{ id: "s1", chord_chart_url: UG, chord_chart_pending: true }],
      subs: [{ id: "live", song_id: "s1", url: UG, submitted_by: "u1", status: "pending", created_at: "2026-11-01" }],
    });
    await reviewChart(db, "live", "ed", "reject");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: null, chord_chart_pending: false });
  });

  it("reports a failed write instead of succeeding", async () => {
    const db = seed();
    const from = db.from;
    db.from = (t: string) => (t === "songs" ? { ...from(t), update: () => ({ eq: async () => ({ error: { message: "boom" } }) }) } : from(t));
    await expect(reviewChart(db, "new", "ed", "approve")).rejects.toMatchObject({ status: 500 });
  });
});

describe("reportChart", () => {
  const seed = () => fakeDb({
    songs: [{ id: "s1", title: "Jolene", chord_chart_url: UG, chord_chart_pending: false }],
    subs: [{ id: "a", song_id: "s1", url: UG, submitted_by: null, status: "approved", created_at: "2026-01-01" }],
    profiles: [{ id: "ed", role: "song_editor" }, { id: "ad", role: "admin" }, { id: "m", role: "member" }],
  });

  it("keeps the chart up and queues it with the reason, note and suggested link", async () => {
    const db = seed();
    await reportChart(db, "s1", { reason: "wrong_key", note: "it's in D", suggestedUrl: ` ${UG2} ` }, "r1");
    expect(db.tables.songs[0]).toMatchObject({ chord_chart_url: UG, chord_chart_pending: true });
    expect(db.tables.chord_chart_submissions[0]).toMatchObject({ status: "pending" });
    expect(db.tables.chord_chart_comments[0]).toMatchObject({
      submission_id: "a", author_id: "r1", kind: "report", reason: "wrong_key", body: "it's in D", suggested_url: UG2,
    });
  });

  it("adds a second report to the same queue entry", async () => {
    const db = seed();
    await reportChart(db, "s1", { reason: "wrong_key" }, "r1");
    await reportChart(db, "s1", { reason: "broken_link" }, "r2");
    expect(db.tables.chord_chart_submissions).toHaveLength(1);
    expect(db.tables.chord_chart_comments.map((c: any) => c.submission_id)).toEqual(["a", "a"]);
  });

  it("refuses a suggested link that can't be used, and queues nothing", async () => {
    const db = seed();
    await expect(reportChart(db, "s1", { reason: "paywalled", suggestedUrl: UG_OFFICIAL }, "r1")).rejects.toThrow(/UG Pro/);
    await expect(reportChart(db, "s1", { reason: "wrong_key", suggestedUrl: UG }, "r1")).rejects.toMatchObject({ status: 400 });
    expect(db.tables.chord_chart_submissions[0].status).toBe("approved");
    expect(db.tables.chord_chart_comments).toHaveLength(0);
  });

  it("takes a note-only report from older apps, and a chart with no record", async () => {
    const db = fakeDb({ songs: [{ id: "s1", title: "Jolene", chord_chart_url: UG, chord_chart_pending: false }] });
    await reportChart(db, "s1", { note: "  " }, "r1");
    const sub = db.tables.chord_chart_submissions[0];
    expect(sub).toMatchObject({ url: UG, status: "pending" });
    expect(db.tables.chord_chart_comments[0]).toMatchObject({ submission_id: sub.id, reason: "other", body: "Something else" });
  });

  it("tells song editors and admins in the app only, but not the reporter", async () => {
    await reportChart(seed(), "s1", { reason: "wrong_key", note: "it's in D" }, "ad");
    expect(mockNotify).toHaveBeenCalledTimes(1);
    expect(mockNotify).toHaveBeenCalledWith({
      userId: "ed", type: "chart_report", title: "Someone reported the chord chart for “Jolene”", body: "Wrong key: it's in D", link: "/song-editor/charts", push: false,
    });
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
    await reviewChart(db, "new", "ed", "reject", undefined, "wrong key");
    expect(db.tables.chord_chart_comments[0]).toMatchObject({ submission_id: "new", author_id: "ed", kind: "reject", body: "wrong key" });
  });

  it("adds no comment when no reason is given", async () => {
    const db = seed();
    await reviewChart(db, "new", "ed", "reject", undefined, "  ");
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

describe("telling people what happened to a reported chart", () => {
  const seed = (submittedBy: string | null = "u1", reviewedAt: string | null = null) => fakeDb({
    songs: [{ id: "s1", title: "Jolene", chord_chart_url: UG2, chord_chart_pending: true }],
    subs: [{ id: "new", song_id: "s1", url: UG2, submitted_by: submittedBy, status: "pending", reviewed_at: reviewedAt, created_at: "2026-11-01" }],
    comments: [
      { submission_id: "new", author_id: "early", kind: "report", created_at: "2026-11-02T00:00:00Z" },
      { submission_id: "new", author_id: "r1", kind: "report", created_at: "2026-11-10T00:00:00Z" },
      { submission_id: "new", author_id: "r1", kind: "report", created_at: "2026-11-11T00:00:00Z" },
      { submission_id: "new", author_id: "ed2", kind: "comment", created_at: "2026-11-12T00:00:00Z" },
    ],
  });
  const told = () => mockNotify.mock.calls.map(([n]) => `${n.userId}: ${n.title}`).sort();

  it("tells each reporter once, and the person who added it", async () => {
    await reviewChart(seed(), "new", "ed", "replace", UG);
    expect(told()).toEqual([
      "early: “Jolene” has a new chord chart",
      "r1: “Jolene” has a new chord chart",
      "u1: Your chord chart for “Jolene” was replaced",
    ]);
    expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({ userId: "r1", type: "chart_review", link: "/songs/s1" }));
  });

  it("leaves out reports that were already dealt with", async () => {
    await reviewChart(seed(null, "2026-11-05T00:00:00Z"), "new", "ed", "approve");
    expect(told()).toEqual(["r1: We checked the chord chart for “Jolene”"]);
  });

  it("passes on the editor's reason, and never tells the editor about their own change", async () => {
    await reviewChart(seed("ed"), "new", "ed", "reject", undefined, "wrong song");
    expect(told()).toHaveLength(2);
    expect(mockNotify).toHaveBeenLastCalledWith(expect.objectContaining({ body: "wrong song" }));
  });

  it("tells reporters when the chart is changed in the song editor instead", async () => {
    await setChartAsEditor(seed(), "s1", UG, "ed");
    expect(told()).toEqual(["early: “Jolene” has a new chord chart", "r1: “Jolene” has a new chord chart"]);
  });

  it("keeps the change when a notification fails", async () => {
    mockNotify.mockRejectedValue(new Error("push down"));
    const db = seed();
    await reviewChart(db, "new", "ed", "approve");
    expect(db.tables.chord_chart_submissions[0].status).toBe("approved");
  });
});
