import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockUpsert } = vi.hoisted(() => ({ mockUpsert: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => ({ from: () => ({ upsert: mockUpsert }) }) }));

import { GET, POST } from "./route";
import { signUnsubscribeToken } from "@/lib/unsubscribeToken";

const oneClick = (token: string) =>
  new NextRequest(`https://singjam.org/api/unsubscribe?token=${encodeURIComponent(token)}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "List-Unsubscribe=One-Click",
  });

const fromPage = (token: string, body = "from=page") =>
  new NextRequest(`https://singjam.org/api/unsubscribe?token=${encodeURIComponent(token)}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });

beforeEach(() => {
  vi.clearAllMocks();
  mockUpsert.mockResolvedValue({ error: null });
});

describe("POST /api/unsubscribe", () => {
  it("turns off only the token's category email for one-click unsubscribe", async () => {
    const res = await POST(oneClick(signUnsubscribeToken("u1", "sets")));
    expect(res.status).toBe(200);
    const [row, opts] = mockUpsert.mock.calls[0];
    expect(row).toMatchObject({ user_id: "u1", sets_email: false });
    expect(Object.keys(row).sort()).toEqual(["sets_email", "updated_at", "user_id"]);
    expect(opts).toEqual({ onConflict: "user_id" });
  });

  it("sends the page back to its done state", async () => {
    const token = signUnsubscribeToken("u1", "jams");
    const res = await POST(fromPage(token));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`https://singjam.org/unsubscribe?token=${encodeURIComponent(token)}&done=1`);
  });

  it("turns the email back on when the page's Undo is pressed", async () => {
    const token = signUnsubscribeToken("u1", "sets");
    const res = await POST(fromPage(token, "from=page&undo=1"));
    expect(mockUpsert.mock.calls[0][0]).toMatchObject({ user_id: "u1", sets_email: true });
    expect(res.headers.get("location")).toBe(`https://singjam.org/unsubscribe?token=${encodeURIComponent(token)}&undone=1`);
  });

  it("ignores undo from anything but the page", async () => {
    await POST(fromPage(signUnsubscribeToken("u1", "sets"), "undo=1"));
    expect(mockUpsert.mock.calls[0][0]).toMatchObject({ sets_email: false });
  });

  it("rejects a forged token and changes nothing", async () => {
    const res = await POST(oneClick("u1.jams.forged"));
    expect(res.status).toBe(400);
    expect(mockUpsert).not.toHaveBeenCalled();
  });
});

describe("GET /api/unsubscribe", () => {
  it("sends a mail app that opens the link to the confirm page and changes nothing", async () => {
    const token = signUnsubscribeToken("u1", "sets");
    const res = await GET(new NextRequest(`https://singjam.org/api/unsubscribe?token=${encodeURIComponent(token)}`));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`https://singjam.org/unsubscribe?token=${encodeURIComponent(token)}`);
    expect(mockUpsert).not.toHaveBeenCalled();
  });
});
