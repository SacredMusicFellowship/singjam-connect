import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockResolveApiUser, mockAdminFrom, mockIsJamCohost } = vi.hoisted(() => ({
  mockResolveApiUser: vi.fn(),
  mockAdminFrom: vi.fn(),
  mockIsJamCohost: vi.fn().mockResolvedValue(false),
}));

vi.mock("@/lib/supabase/apiUser", () => ({ resolveApiUser: mockResolveApiUser }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: vi.fn(() => ({ from: mockAdminFrom })) }));
vi.mock("@/lib/jamCohosts", () => ({ isJamCohost: mockIsJamCohost }));

import { POST } from "./route";

function chain(result: any) {
  const c: any = {};
  for (const m of ["select", "eq", "insert", "delete", "is"]) c[m] = vi.fn().mockReturnValue(c);
  c.single = vi.fn().mockResolvedValue(result);
  c.maybeSingle = vi.fn().mockResolvedValue(result);
  return c;
}

const JAM = {
  id: "jam-1", short_code: "abc123", name: "Leaders jam", starts_at: null, timezone: null,
  visibility: "private", host_user_id: "host-1", guests_can_invite: false,
};
const req = () => new Request("http://localhost/api/jam/jam-1/invite/link", { method: "POST" });
const params = { params: Promise.resolve({ id: "jam-1" }) };

beforeEach(() => {
  vi.clearAllMocks();
  mockIsJamCohost.mockResolvedValue(false);
});

describe("POST /api/jam/[id]/invite/link", () => {
  it("lets a co-host share a private jam with guest invites off, with the link on its own line", async () => {
    mockResolveApiUser.mockResolvedValue({ id: "cohost-1" });
    mockIsJamCohost.mockResolvedValue(true);
    mockAdminFrom
      .mockReturnValueOnce(chain({ data: JAM }))
      .mockReturnValueOnce(chain({ data: { id: "inv-1", token: "tok-1" } }));

    const res = await POST(req(), params);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.url).toMatch(/\/jam\/abc123\?invite=tok-1$/);
    expect(body.message).toBe(`Come jam with me! Leaders jam\n${body.url}`);
  });

  it("refuses someone going to a private jam when the host has turned off guest invites", async () => {
    mockResolveApiUser.mockResolvedValue({ id: "guest-1" });
    mockAdminFrom
      .mockReturnValueOnce(chain({ data: JAM }))
      .mockReturnValueOnce(chain({ data: { status: "attending" } }));

    const res = await POST(req(), params);

    expect(res.status).toBe(403);
  });

  it("returns 401 when neither a cookie nor a bearer token signs anyone in", async () => {
    mockResolveApiUser.mockResolvedValue(null);

    const res = await POST(req(), params);

    expect(res.status).toBe(401);
  });
});
