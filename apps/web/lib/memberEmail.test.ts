import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockSend } = vi.hoisted(() => ({ mockSend: vi.fn().mockResolvedValue({ data: { id: "e1" }, error: null }) }));
vi.mock("@/lib/resend", () => ({ resend: { emails: { send: mockSend } } }));

import { prepareMemberEmails, sendMemberEmail } from "./memberEmail";
import { readUnsubscribeToken, signUnsubscribeToken } from "./unsubscribeToken";

function adminWith(prefs: any[] | Error) {
  return {
    from: vi.fn(() => ({
      select: () => ({
        in: async () => (prefs instanceof Error ? { data: null, error: prefs } : { data: prefs, error: null }),
      }),
    })),
  } as any;
}

const email = (to: string) => ({ from: "SingJam <hello@singjam.org>", to, subject: "Hi", html: "<html><body><p>Hello</p>\n</body></html>" });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("prepareMemberEmails", () => {
  it("drops emails whose category the member switched off and keeps the rest", async () => {
    const admin = adminWith([{ user_id: "u1", sets_email: false }]);
    const out = await prepareMemberEmails(admin, [
      { userId: "u1", kind: "set_access_request", email: email("a@example.com") },
      { userId: "u1", kind: "jam_invite", email: email("a@example.com") },
      { userId: "u2", kind: "set_access_request", email: email("b@example.com") },
    ]);
    expect(out.map((e) => [e.to, e.subject])).toEqual([["a@example.com", "Hi"], ["b@example.com", "Hi"]]);
  });

  it("puts the footer inside the body and links a token for the email's category", async () => {
    const [out] = await prepareMemberEmails(adminWith([]), [{ userId: "u1", kind: "chart_review", email: email("a@example.com") }]);
    expect(out.html).toMatch(/is on in your SingJam settings\. <a href="https:\/\/singjam\.org\/account#notifications"[^>]*>Notification settings<\/a> · <a href="https:\/\/singjam\.org\/unsubscribe\?token=[^"]+"[^>]*>Unsubscribe<\/a><\/p>\n<\/body>/);
    const token = /unsubscribe\?token=([^>]+)>/.exec((out as any).headers["List-Unsubscribe"])![1];
    expect(readUnsubscribeToken(token)).toEqual({ userId: "u1", category: "contributions" });
    expect((out as any).headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("sends everything when the preferences can't be read", async () => {
    const out = await prepareMemberEmails(adminWith(new Error("down")), [{ userId: "u1", kind: "jam_message", email: email("a@example.com") }]);
    expect(out).toHaveLength(1);
  });
});

describe("sendMemberEmail", () => {
  it("doesn't call Resend when the member switched the email off", async () => {
    const result = await sendMemberEmail(adminWith([{ user_id: "u1", jams_email: false }]), { userId: "u1", kind: "jam_invite", email: email("a@example.com") });
    expect(result).toMatchObject({ skipped: true });
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("sends when the switch is on", async () => {
    await sendMemberEmail(adminWith([]), { userId: "u1", kind: "jam_invite", email: email("a@example.com") });
    expect(mockSend).toHaveBeenCalledTimes(1);
  });
});

describe("unsubscribe tokens", () => {
  it("reject a changed member, category or signature", () => {
    const token = signUnsubscribeToken("u1", "jams");
    const [, , sig] = token.split(".");
    expect(readUnsubscribeToken(token)).toEqual({ userId: "u1", category: "jams" });
    expect(readUnsubscribeToken(`u2.jams.${sig}`)).toBeNull();
    expect(readUnsubscribeToken(`u1.sets.${sig}`)).toBeNull();
    expect(readUnsubscribeToken(`u1.jams.${sig}x`)).toBeNull();
    expect(readUnsubscribeToken("u1.tickets.abc")).toBeNull();
    expect(readUnsubscribeToken(null)).toBeNull();
  });
});
