import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockGetUser, mockFrom, mockGetUserById, mockNotify, mockSendMemberEmail } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockGetUserById: vi.fn(),
  mockNotify: vi.fn(),
  mockSendMemberEmail: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: vi.fn().mockResolvedValue({ auth: { getUser: mockGetUser } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: vi.fn(() => ({ from: mockFrom, auth: { admin: { getUserById: mockGetUserById } } })),
}));
vi.mock("@/lib/resend", () => ({ FROM_ADDRESS: "SingJam <hello@singjam.org>" }));
vi.mock("@/lib/memberEmail", () => ({ sendMemberEmail: mockSendMemberEmail }));
vi.mock("@/lib/notifications", () => ({ createNotification: mockNotify }));
vi.mock("@/lib/shortRef", () => ({ setPathById: async (id: string) => `/set/${id}` }));

import { POST } from "./route";

function chain(result: any) {
  const c: any = {};
  for (const m of ["select", "eq", "insert"]) c[m] = vi.fn().mockReturnValue(c);
  c.single = vi.fn().mockResolvedValue(result);
  c.maybeSingle = vi.fn().mockResolvedValue(result);
  c.then = (resolve: any) => Promise.resolve(result).then(resolve);
  return c;
}

// Each table answers its calls in order.
function db(tables: Record<string, any[]>) {
  mockFrom.mockImplementation((table: string) => chain(tables[table]?.shift() ?? { data: null, error: null }));
}

const params = Promise.resolve({ id: "set-1" });
const request = () => POST(new Request("http://localhost/api/sets/set-1/request-access", { method: "POST" }), { params });

beforeEach(() => {
  vi.clearAllMocks();
  mockGetUser.mockResolvedValue({ data: { user: { id: "asker" } } });
  mockGetUserById.mockImplementation(async (id: string) => ({ data: { user: { email: `${id}@example.com` } } }));
});

describe("POST /api/sets/[id]/request-access", () => {
  it("tells the owner and every co-owner, since any of them can approve", async () => {
    db({
      sets: [{ data: { id: "set-1", name: "Shabbat set", owner_user_id: "owner" } }],
      set_collaborators: [
        { data: null }, // not already a collaborator
        { error: null }, // the request
        { data: [{ user_id: "co-1" }, { user_id: "owner" }] }, // co-owners
      ],
      profiles: [{ data: { display_name: "Sam" } }],
    });

    const res = await request();

    expect(res.status).toBe(200);
    expect(mockNotify.mock.calls.map((c) => c[0].userId)).toEqual(["owner", "co-1"]);
    expect(mockNotify.mock.calls[0][0]).toMatchObject({ type: "set_access_request", title: 'Sam wants access to "Shabbat set"' });
    expect(mockSendMemberEmail.mock.calls.map((c) => c[1].email.to)).toEqual(["owner@example.com", "co-1@example.com"]);
  });

  it("tells nobody when the request was already made", async () => {
    db({
      sets: [{ data: { id: "set-1", name: "Shabbat set", owner_user_id: "owner" } }],
      set_collaborators: [{ data: null }, { error: { code: "23505", message: "dup" } }],
    });

    const res = await request();

    expect(res.status).toBe(409);
    expect(mockNotify).not.toHaveBeenCalled();
  });
});
