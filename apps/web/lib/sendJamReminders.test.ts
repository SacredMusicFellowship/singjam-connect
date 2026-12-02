import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockNotify, mockGuestBuyers } = vi.hoisted(() => ({
  mockNotify: vi.fn().mockResolvedValue(undefined),
  mockGuestBuyers: vi.fn(),
}));
vi.mock("./notifications", () => ({ createNotification: mockNotify }));
vi.mock("./jamGuestBuyers", () => ({ guestTicketBuyers: mockGuestBuyers }));

import { sendJamReminders } from "./sendJamReminders";

function makeAdmin({
  jams = [] as any[],
  rsvps = [] as any[],
  invites = [] as any[],
  alreadySentIds = [] as string[],
  profile = { display_name: "Alice", username: null },
  insertError = null as any,
  set = null as any,
  collaborators = [] as any[],
  prefs = [] as any[],
} = {}) {
  const mockInsert = vi.fn().mockResolvedValue({ error: insertError });

  const admin = {
    from: vi.fn((table: string) => {
      if (table === "jams") {
        // Simulate DB-level filtering: exclude jams already in the sent log
        const filteredJams = jams.filter((j) => !alreadySentIds.includes(j.id));
        const result = { data: filteredJams, error: null };
        return {
          select: () => ({
            gte: () => ({
              lte: () => ({ ...result, not: () => result }),
            }),
          }),
        };
      }
      if (table === "jam_rsvps") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({ data: rsvps }),
            }),
          }),
        };
      }
      if (table === "jam_invites") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({ data: invites }),
            }),
          }),
        };
      }
      if (table === "jam_reminders_sent") {
        return {
          insert: mockInsert,
          select: () => ({ eq: () => ({ data: alreadySentIds.map((id) => ({ jam_id: id })) }) }),
        };
      }
      if (table === "sets") {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: set }) }) }) };
      }
      if (table === "set_collaborators") {
        return { select: () => ({ eq: () => ({ eq: async () => ({ data: collaborators }) }) }) };
      }
      if (table === "notification_preferences") {
        return { select: () => ({ in: async () => ({ data: prefs, error: null }) }) };
      }
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              single: () => ({ data: profile }),
            }),
          }),
        };
      }
      return {};
    }),
    auth: {
      admin: {
        getUserById: vi.fn(async (id: string) => ({ data: { user: { email: id === "host-1" ? "alice@example.com" : `${id}@example.com` } } })),
      },
    },
    _mockInsert: mockInsert,
  };

  return admin as any;
}

function makeResend() {
  return {
    batch: {
      send: vi.fn((payloads: any[]) =>
        Promise.resolve({ data: { data: payloads.map(() => ({ id: "email-id" })) }, error: null })
      ),
    },
  } as any;
}

// All recipient addresses across every batch.send call.
function sentTo(resend: any): string[] {
  return (resend.batch.send.mock.calls as any[]).flatMap((c) => c[0]).map((p: any) => p.to);
}

// BASE_JAM starts at 3 PM EDT on 2026-06-10. Tests lock "now" to
// 2026-06-09T12:00:00Z = 8 AM EDT, so the "8 AM or later / tomorrow" eligibility
// checks both pass and all behaviour tests can run without time-related filtering.
const BASE_JAM = {
  id: "jam-1",
  name: "Friday Jam",
  starts_at: "2026-06-10T19:00:00Z",
  timezone: "America/New_York",
  full_address: "123 Main St",
  neighborhood: null,
  host_user_id: "host-1",
};

beforeEach(() => {
  // 2026-06-09T12:00:00Z = 8 AM EDT — satisfies the eligibility filter for BASE_JAM
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-09T12:00:00Z"));
  vi.clearAllMocks();
  mockGuestBuyers.mockResolvedValue(new Map());
});

afterEach(() => {
  vi.useRealTimers();
});

describe("sendJamReminders", () => {
  it("returns 0 and sends nothing when no jams are in the window", async () => {
    const admin = makeAdmin({ jams: [] });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(0);
    expect(resend.batch.send).not.toHaveBeenCalled();
  });

  it("skips jams when it is not yet 8 AM in the jam's timezone", async () => {
    vi.setSystemTime(new Date("2026-06-09T11:00:00Z")); // 7 AM EDT
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(0);
    expect(resend.batch.send).not.toHaveBeenCalled();
  });

  it("still sends later the same day when the 8 AM run was missed (catch-up)", async () => {
    vi.setSystemTime(new Date("2026-06-09T17:00:00Z")); // 1 PM EDT, jam still tomorrow
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(1);
    expect(sentTo(resend)).toHaveLength(1);
  });

  it("skips jams when the jam is not tomorrow in the jam's timezone", async () => {
    const jam = { ...BASE_JAM, starts_at: "2026-06-11T19:00:00Z" }; // two days away
    const admin = makeAdmin({ jams: [jam] });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(0);
    expect(resend.batch.send).not.toHaveBeenCalled();
  });

  it("always sends to the host even with no RSVPs or pending invites", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(1);
    expect(sentTo(resend)).toHaveLength(1);
  });

  it("skips members who switched jam emails off, and records the jam when nobody is left", async () => {
    const rsvps = [{ user_id: "user-1" }];
    const prefs = [{ user_id: "user-1", jams_email: false }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps, prefs });
    const resend = makeResend();

    expect(await sendJamReminders(admin, resend)).toBe(1);
    expect(sentTo(resend)).toEqual(["alice@example.com"]);

    const everyoneOff = makeAdmin({ jams: [BASE_JAM], prefs: [{ user_id: "host-1", jams_email: false }] });
    const quiet = makeResend();
    expect(await sendJamReminders(everyoneOff, quiet)).toBe(0);
    expect(quiet.batch.send).not.toHaveBeenCalled();
    expect(everyoneOff._mockInsert).toHaveBeenCalledWith({ jam_id: "jam-1", reminder_type: "24h" });
  });

  it("puts the reminder in every member's Notifications, even with jam emails off", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps: [{ user_id: "user-1" }], prefs: [{ user_id: "user-1", jams_email: false }] });

    await sendJamReminders(admin, makeResend());

    expect(mockNotify.mock.calls.map((c) => c[0].userId).sort()).toEqual(["host-1", "user-1"]);
    expect(mockNotify.mock.calls[0][0]).toMatchObject({ type: "jam_reminder", title: "Reminder: Friday Jam is tomorrow", link: "/jam/jam-1" });
  });

  it("emails guest ticket buyers once, without a member footer", async () => {
    mockGuestBuyers.mockResolvedValue(new Map([["guest@example.com", "Gina"], ["alice@example.com", "Alice"]]));
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();

    expect(await sendJamReminders(admin, resend)).toBe(2);
    expect(sentTo(resend)).toEqual(["alice@example.com", "guest@example.com"]);
    const guest = resend.batch.send.mock.calls[0][0][1];
    expect(guest.html).toContain("Hi Gina,");
    expect(guest.html).not.toContain("/unsubscribe");
  });

  it("writes no Notifications when every send fails, so the retry doesn't double them", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = { batch: { send: vi.fn().mockResolvedValue({ data: null, error: { message: "down" } }) } } as any;

    await sendJamReminders(admin, resend);

    expect(mockNotify).not.toHaveBeenCalled();
  });

  it("adds the settings and unsubscribe footer and one-click headers", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    const [email] = resend.batch.send.mock.calls[0][0];
    expect(email.html).toContain("/account#notifications");
    expect(email.html).toContain("/unsubscribe?token=host-1.jams.");
    expect(email.headers["List-Unsubscribe"]).toMatch(/^<https:\/\/singjam\.org\/api\/unsubscribe\?token=host-1\.jams\./);
    expect(email.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("sends to attending RSVPs and the host", async () => {
    const rsvps = [{ user_id: "user-1" }, { user_id: "user-2" }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    // host-1 + user-1 + user-2
    expect(sent).toBe(3);
    expect(sentTo(resend)).toHaveLength(3);
  });

  it("sends to pending invitees in addition to attending RSVPs and the host", async () => {
    const rsvps = [{ user_id: "user-1" }];
    const invites = [{ invited_user_id: "user-2" }, { invited_user_id: "user-3" }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps, invites });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    // host-1 + user-1 + user-2 + user-3
    expect(sent).toBe(4);
    expect(sentTo(resend)).toHaveLength(4);
  });

  it("skips link invites with a null invited_user_id without aborting the send", async () => {
    // Link invites store a null invited_user_id; getUserById(null) throws, so
    // these must be filtered out before recipient lookup.
    const rsvps = [{ user_id: "user-1" }];
    const invites = [{ invited_user_id: null }, { invited_user_id: "user-2" }, { invited_user_id: null }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps, invites });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    // host-1 + user-1 + user-2 — the two null link invites are ignored
    expect(sent).toBe(3);
    expect(sentTo(resend)).toHaveLength(3);
    expect(admin.auth.admin.getUserById).not.toHaveBeenCalledWith(null);
    expect(admin._mockInsert).toHaveBeenCalledWith({ jam_id: "jam-1", reminder_type: "24h" });
  });

  it("deduplicates when the host also has an attending RSVP", async () => {
    const rsvps = [{ user_id: "host-1" }, { user_id: "user-1" }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    // host-1 (deduped) + user-1
    expect(sent).toBe(2);
    expect(sentTo(resend)).toHaveLength(2);
  });

  it("deduplicates when a pending invitee also has an attending RSVP", async () => {
    const rsvps = [{ user_id: "user-1" }];
    const invites = [{ invited_user_id: "user-1" }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps, invites });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    // host-1 + user-1 (deduped)
    expect(sent).toBe(2);
    expect(sentTo(resend)).toHaveLength(2);
  });

  it("records the reminder only after a successful send", async () => {
    const rsvps = [{ user_id: "user-1" }];
    const admin = makeAdmin({
      jams: [{ ...BASE_JAM, full_address: null, neighborhood: "Brooklyn" }],
      rsvps,
    });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    expect(admin._mockInsert).toHaveBeenCalledWith({ jam_id: "jam-1", reminder_type: "24h" });
    expect(admin._mockInsert.mock.invocationCallOrder[0]).toBeGreaterThan(
      (resend.batch.send as any).mock.invocationCallOrder[0]
    );
  });

  it("records the reminder even when only the host is a recipient", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    expect(admin._mockInsert).toHaveBeenCalledWith({ jam_id: "jam-1", reminder_type: "24h" });
  });

  it("does not record the reminder when every send fails, so it retries next run", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM] });
    const resend = makeResend();
    resend.batch.send.mockResolvedValue({ data: null, error: { message: "Resend down" } });

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(0);
    expect(admin._mockInsert).not.toHaveBeenCalled();
  });

  it("sends all recipients in a single batch request to respect Resend's rate limit", async () => {
    const rsvps = [{ user_id: "user-1" }, { user_id: "user-2" }, { user_id: "user-3" }];
    const invites = [{ invited_user_id: "user-4" }, { invited_user_id: "user-5" }, { invited_user_id: "user-6" }];
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps, invites });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    // host + 6 others = 7 recipients, all in one batch.send call (not 7 calls)
    expect(sent).toBe(7);
    expect(resend.batch.send).toHaveBeenCalledTimes(1);
    expect(resend.batch.send.mock.calls[0][0]).toHaveLength(7);
  });

  it("uses neighborhood as fallback when full_address is null", async () => {
    const jams = [{ ...BASE_JAM, full_address: null, neighborhood: "Park Slope" }];
    const rsvps = [{ user_id: "user-1" }];
    const admin = makeAdmin({ jams, rsvps });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    const htmlValues = (resend.batch.send.mock.calls as any[]).flatMap((c) => c[0]).map((p: any) => p.html);
    expect(htmlValues.every((html: string) => html.includes("Park Slope"))).toBe(true);
  });

  it("includes the day name in the subject", async () => {
    // starts_at is a Wednesday in New York (EDT)
    const jams = [{ ...BASE_JAM, starts_at: "2026-06-10T19:00:00Z", timezone: "America/New_York" }];
    const admin = makeAdmin({ jams });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    const subject = resend.batch.send.mock.calls[0][0][0].subject as string;
    expect(subject).toMatch(/is tomorrow \(Wednesday\)/);
  });

  it("skips a jam that already has a reminder sent", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM], alreadySentIds: [BASE_JAM.id] });
    const resend = makeResend();

    const sent = await sendJamReminders(admin, resend);

    expect(sent).toBe(0);
    expect(resend.batch.send).not.toHaveBeenCalled();
  });

  it("throws when the jams query fails", async () => {
    const admin = {
      from: vi.fn((table: string) => {
        if (table === "jam_reminders_sent") {
          return { select: () => ({ eq: () => ({ data: [] }) }), insert: vi.fn() };
        }
        const errResult = { data: null, error: new Error("DB error") };
        return {
          select: () => ({
            gte: () => ({
              lte: () => ({ ...errResult, not: () => errResult }),
            }),
          }),
        };
      }),
      auth: { admin: { getUserById: vi.fn() } },
    } as any;

    await expect(sendJamReminders(admin, makeResend())).rejects.toThrow("DB error");
  });
});

describe("sendJamReminders — the jam's set list", () => {
  const html = (resend: any, to: string) =>
    (resend.batch.send.mock.calls as any[]).flatMap((c) => c[0]).find((p: any) => p.to === to)?.html as string;
  const SET = { id: "set-1", short_code: "abc123", owner_user_id: "host-1", link_sharing: "private" };

  it("links the set and asks the host and editors to add songs, and only links it for viewers", async () => {
    const admin = makeAdmin({
      jams: [BASE_JAM],
      rsvps: [{ user_id: "editor-1" }, { user_id: "viewer-1" }],
      set: SET,
      collaborators: [{ user_id: "editor-1", role: "editor" }, { user_id: "viewer-1", role: "viewer" }],
    });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    for (const to of ["alice@example.com", "editor-1@example.com"]) {
      expect(html(resend, to)).toContain("https://singjam.org/set/abc123");
      expect(html(resend, to)).toContain("Add it to the set list");
    }
    expect(html(resend, "viewer-1@example.com")).toContain("https://singjam.org/set/abc123");
    expect(html(resend, "viewer-1@example.com")).not.toContain("Add it to the set list");
  });

  it("leaves the set out for an invitee who can't open a private set", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM], invites: [{ invited_user_id: "invitee-1" }], set: SET });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    expect(html(resend, "invitee-1@example.com")).not.toContain("Set list");
    expect(html(resend, "alice@example.com")).toContain("Set list");
  });

  it("sends the usual reminder when the jam has no set list", async () => {
    const admin = makeAdmin({ jams: [BASE_JAM], rsvps: [{ user_id: "editor-1" }] });
    const resend = makeResend();

    await sendJamReminders(admin, resend);

    expect(sentTo(resend).sort()).toEqual(["alice@example.com", "editor-1@example.com"]);
    expect(html(resend, "alice@example.com")).not.toContain("Set list");
  });
});
