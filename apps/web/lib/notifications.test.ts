import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockAdminFrom, mockGetUserById, mockSendMemberEmail } = vi.hoisted(() => ({
  mockAdminFrom: vi.fn(),
  mockGetUserById: vi.fn(),
  mockSendMemberEmail: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: vi.fn(() => ({ from: mockAdminFrom, auth: { admin: { getUserById: mockGetUserById } } })),
}));

vi.mock("@/lib/memberEmail", () => ({ sendMemberEmail: mockSendMemberEmail }));
vi.mock("@/lib/resend", () => ({ FROM_ADDRESS: "SingJam <hello@singjam.org>" }));

import { createNotification } from "./notifications";

function chain(result: any) {
  const c: any = {};
  for (const m of ["select", "eq", "insert", "delete", "in"]) {
    c[m] = vi.fn().mockReturnValue(c);
  }
  c.maybeSingle = vi.fn(() => Promise.resolve(result));
  c.then = (resolve: any) => Promise.resolve(result).then(resolve);
  return c;
}

// Each table answers with its own chain; no saved preferences unless given.
function db({ tokens = [] as string[], prefs = null as Record<string, boolean> | null } = {}) {
  const tables: Record<string, any> = {
    notifications: chain({}),
    notification_preferences: chain({ data: prefs }),
    push_tokens: chain({ data: tokens.map((token) => ({ token })) }),
  };
  mockAdminFrom.mockImplementation((table: string) => tables[table]);
  return tables;
}

const NOTIF = {
  userId: "user-1",
  type: "jam_invite" as const,
  title: "You're invited",
  body: "Ben invited you to Porch Jam",
  link: "/jam/jam-1",
};

const fetchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createNotification", () => {
  it("keeps to the in-app list when push is off", async () => {
    const tables = db({ tokens: ["tok-1"] });
    await createNotification({ ...NOTIF, push: false });
    expect(tables.notifications.insert).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends nothing under next dev", async () => {
    vi.stubEnv("NODE_ENV", "development");
    try {
      await createNotification(NOTIF);
      expect(mockAdminFrom).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("inserts the notification row", async () => {
    const { notifications } = db();

    await createNotification(NOTIF);

    expect(notifications.insert).toHaveBeenCalledWith({
      user_id: "user-1",
      type: "jam_invite",
      title: "You're invited",
      body: "Ben invited you to Porch Jam",
      link: "/jam/jam-1",
    });
  });

  it("skips push entirely when the user has no tokens", async () => {
    db();

    await createNotification(NOTIF);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("writes the row but sends no push when the member switched that category's push off", async () => {
    const { notifications } = db({ tokens: ["ExponentPushToken[a]"], prefs: { jams_push: false, sets_push: true, contributions_push: true } });

    await createNotification(NOTIF);

    expect(notifications.insert).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("still pushes a jam change when jam push is off", async () => {
    db({ tokens: ["ExponentPushToken[a]"], prefs: { jams_push: false } });
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [{ status: "ok" }] }) });

    await createNotification({ ...NOTIF, type: "jam_cancelled" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends one Expo push message per device token, with link in data", async () => {
    db({ tokens: ["ExponentPushToken[a]", "ExponentPushToken[b]"] });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ status: "ok" }, { status: "ok" }] }),
    });

    await createNotification(NOTIF);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://exp.host/--/api/v2/push/send");
    const messages = JSON.parse(init.body);
    expect(messages).toEqual([
      {
        to: "ExponentPushToken[a]",
        title: "You're invited",
        body: "Ben invited you to Porch Jam",
        data: { link: "/jam/jam-1" },
        sound: "default",
      },
      {
        to: "ExponentPushToken[b]",
        title: "You're invited",
        body: "Ben invited you to Porch Jam",
        data: { link: "/jam/jam-1" },
        sound: "default",
      },
    ]);
  });

  it("omits body and data when not provided", async () => {
    db({ tokens: ["ExponentPushToken[a]"] });
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [{ status: "ok" }] }) });

    await createNotification({ userId: "user-1", type: "chart_review", title: "Hello" });

    const messages = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(messages).toEqual([{ to: "ExponentPushToken[a]", title: "Hello", sound: "default" }]);
  });

  it("deletes tokens Expo reports as DeviceNotRegistered", async () => {
    const { push_tokens: deleteChain } = db({ tokens: ["ExponentPushToken[dead]", "ExponentPushToken[live]"] });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { status: "error", details: { error: "DeviceNotRegistered" } },
          { status: "ok" },
        ],
      }),
    });

    await createNotification(NOTIF);

    expect(deleteChain.delete).toHaveBeenCalled();
    expect(deleteChain.in).toHaveBeenCalledWith("token", ["ExponentPushToken[dead]"]);
  });

  it("does not throw when the push request fails", async () => {
    db({ tokens: ["ExponentPushToken[a]"] });
    fetchMock.mockRejectedValue(new Error("network down"));

    await expect(createNotification(NOTIF)).resolves.toBeUndefined();
  });

  it("does not throw when Expo returns a non-OK response", async () => {
    db({ tokens: ["ExponentPushToken[a]"] });
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });

    await expect(createNotification(NOTIF)).resolves.toBeUndefined();
  });

  it("sends no email unless asked", async () => {
    db();

    await createNotification(NOTIF);

    expect(mockSendMemberEmail).not.toHaveBeenCalled();
  });

  it("emails it as a member email, so the member's settings and the footer apply", async () => {
    db();
    mockGetUserById.mockResolvedValue({ data: { user: { email: "host@example.com" } } });
    mockSendMemberEmail.mockResolvedValue({ error: null });

    await createNotification({ ...NOTIF, type: "jam_rsvp", title: "Sam <b>is going</b>", email: true });

    expect(mockSendMemberEmail).toHaveBeenCalledTimes(1);
    const [, { userId, kind, email }] = mockSendMemberEmail.mock.calls[0];
    expect(userId).toBe("user-1");
    expect(kind).toBe("jam_rsvp");
    expect(email.to).toBe("host@example.com");
    expect(email.subject).toBe("Sam <b>is going</b>");
    expect(email.html).toContain("Sam &lt;b&gt;is going&lt;/b&gt;");
    expect(email.html).toContain("/jam/jam-1");
  });

  it("does not throw when the email fails", async () => {
    db();
    mockGetUserById.mockRejectedValue(new Error("auth down"));

    await expect(createNotification({ ...NOTIF, email: true })).resolves.toBeUndefined();
  });
});
