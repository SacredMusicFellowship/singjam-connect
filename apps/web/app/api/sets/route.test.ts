import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockCookieClient, mockSupabaseFromBearer, mockAdminFrom } = vi.hoisted(() => ({
  mockCookieClient: { auth: { getUser: vi.fn() }, from: vi.fn() },
  mockSupabaseFromBearer: vi.fn(),
  mockAdminFrom: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: vi.fn().mockResolvedValue(mockCookieClient),
}));

vi.mock("@/lib/supabase/bearer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/bearer")>()),
  supabaseFromBearer: mockSupabaseFromBearer,
}));

vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: vi.fn(() => ({ from: mockAdminFrom })),
}));

import { GET, POST } from "./route";

// Chainable query mock awaited directly (no terminal .single()), matching
// `.from().select().eq().order()` in the route.
function queryChain(result: any) {
  const c: any = {};
  for (const m of ["select", "eq", "neq", "lt", "or", "order", "limit", "range"]) c[m] = vi.fn(() => c);
  c.then = (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject);
  return c;
}

// Chainable insert().select().single() mock.
function insertChain(result: any) {
  const c: any = {};
  for (const m of ["insert", "select"]) c[m] = vi.fn(() => c);
  c.single = vi.fn().mockResolvedValue(result);
  return c;
}

// A client whose successive `from()` calls return the queued results in order.
// GET's Promise.all builds them owned → collaborating → public.
function clientWith(user: any, queue: any[]) {
  return {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
    from: vi.fn(() => queryChain(queue.shift())),
  };
}

function getReq(headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/sets", { headers });
}

function postReq(body: object, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/sets", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const OWNER = "owner-1";

const PROFILE = { display_name: "Ada", last_name: "Lovelace", username: "ada" };

beforeEach(() => {
  vi.clearAllMocks();
  mockCookieClient.auth.getUser.mockResolvedValue({ data: { user: null } });
  mockCookieClient.from.mockImplementation(() => queryChain({ data: [] }));
  mockSupabaseFromBearer.mockReset();
});

describe("GET /api/sets", () => {
  const publicRow = (i: number) => ({ id: `s-pub-${i}`, name: `Open ${i}`, description: null, owner_user_id: "someone", profiles: PROFILE });

  it("shows the first 20 public sets and says there are more", async () => {
    const chain = queryChain({ data: Array.from({ length: 21 }, (_, i) => publicRow(i)) });
    mockCookieClient.from.mockImplementationOnce(() => chain);

    const json = await (await GET(getReq())).json();

    expect(json.public).toHaveLength(20);
    expect(json.publicHasMore).toBe(true);
    expect(json.publicNextOffset).toBe(20);
    expect(chain.range).toHaveBeenCalledWith(0, 20);
    // A unique tiebreaker after created_at, so pages never overlap or skip.
    expect(chain.order.mock.calls).toEqual([["created_at", { ascending: false }], ["id", { ascending: false }]]);
  });

  it("loads the next page of public sets from an offset, leaving out sets the caller collaborates on", async () => {
    mockCookieClient.auth.getUser.mockResolvedValue({ data: { user: { id: OWNER } } });
    const publicChain = queryChain({ data: [publicRow(20), publicRow(21)] });
    const queue = [publicChain, queryChain({ data: [{ set_id: "s-pub-21", role: "editor", sets: null }] })];
    mockCookieClient.from.mockImplementation(() => queue.shift());

    const json = await (await GET(new Request("http://localhost/api/sets?public=more&offset=20"))).json();

    expect(publicChain.range).toHaveBeenCalledWith(20, 40);
    expect(json.public.map((s: any) => s.id)).toEqual(["s-pub-20"]);
    expect(json.publicHasMore).toBe(false);
    expect(json.publicNextOffset).toBe(40);
    expect(json.owned).toBeUndefined();
  });

  it("continues after the last set loaded, so a set deleted in between can't hide another", async () => {
    const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const createdAt = "2026-05-01T10:00:00.123456+00:00";
    const first = queryChain({ data: Array.from({ length: 21 }, (_, i) => ({ ...publicRow(i), id: id(50 - i), created_at: createdAt })) });
    const second = queryChain({ data: [{ ...publicRow(20), id: id(30), created_at: createdAt }] });
    const queue = [first, second];
    mockCookieClient.from.mockImplementation(() => queue.shift());

    const { publicNextCursor } = await (await GET(getReq())).json();
    expect(publicNextCursor).toBe(`${createdAt}_${id(31)}`);
    expect(first.or).not.toHaveBeenCalled();

    const json = await (await GET(new Request(`http://localhost/api/sets?public=more&after=${encodeURIComponent(publicNextCursor)}`))).json();

    expect(second.or).toHaveBeenCalledWith(`created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id(31)})`);
    expect(second.range).toHaveBeenCalledWith(0, 20);
    expect(json.public.map((s: any) => s.id)).toEqual([id(30)]);
    expect(json.publicHasMore).toBe(false);
    expect(json).not.toHaveProperty("publicNextOffset");
  });

  it("leaves out sets with a date no cursor can hold, so they can't stop Load more for everyone", async () => {
    const chain = queryChain({ data: [] });
    mockCookieClient.from.mockImplementationOnce(() => chain);
    await GET(getReq());
    expect(chain.lt).toHaveBeenCalledWith("created_at", "9999-01-01");
  });

  it.each([
    "2026-05-01T10:00:00Z_x),link_sharing.eq.private",
    "2026-13-45T10:00:00Z_00000000-0000-4000-8000-000000000001",
    "2026-05-01T::::Z_00000000-0000-4000-8000-000000000001",
    `2026-05-01T10:00:00Z_${"-".repeat(36)}`,
    "infinity_00000000-0000-4000-8000-000000000001",
  ])("rejects a cursor it didn't issue: %s", async (after) => {
    const res = await GET(new Request(`http://localhost/api/sets?public=more&after=${encodeURIComponent(after)}`));
    expect(res.status).toBe(400);
    expect(mockCookieClient.from).not.toHaveBeenCalled();
  });

  it("returns every public set for ?public=all", async () => {
    mockCookieClient.from.mockImplementationOnce(() => queryChain({ data: Array.from({ length: 30 }, (_, i) => publicRow(i)) }));

    const json = await (await GET(new Request("http://localhost/api/sets?public=all"))).json();

    expect(json.public).toHaveLength(30);
    expect(json.publicHasMore).toBe(false);
  });

  it("returns public sets only for an anonymous caller", async () => {
    mockCookieClient.from.mockImplementationOnce(() =>
      queryChain({
        data: [
          { id: "s-pub", name: "Open mic", description: null, owner_user_id: "someone", profiles: PROFILE },
        ],
      })
    );

    const res = await GET(getReq());
    const json = await res.json();

    expect(json.authenticated).toBe(false);
    expect(json.owned).toEqual([]);
    expect(json.collaborating).toEqual([]);
    expect(json.public).toEqual([
      {
        id: "s-pub",
        name: "Open mic",
        description: null,
        ownerUserId: "someone",
        ownerName: "Ada Lovelace",
        ownerUsername: "ada",
      },
    ]);
  });

  it("splits owned, collaborating and public sets for a signed-in caller", async () => {
    mockCookieClient.auth.getUser.mockResolvedValue({ data: { user: { id: OWNER } } });
    const queue = [
      { data: [{ id: "s-own", name: "Mine", description: "d", created_at: "2026-01-01", owner_user_id: OWNER, link_sharing: "private" }] },
      { data: [{ set_id: "s-collab", sets: { id: "s-collab", name: "Theirs", description: null, created_at: "2026-01-02", owner_user_id: "other", link_sharing: "link", profiles: PROFILE } }] },
      { data: [{ id: "s-pub", name: "Open mic", description: null, owner_user_id: "third", profiles: PROFILE }] },
    ];
    mockCookieClient.from.mockImplementation(() => queryChain(queue.shift()));

    const res = await GET(getReq());
    const json = await res.json();

    expect(json.authenticated).toBe(true);
    expect(json.owned.map((s: any) => s.id)).toEqual(["s-own"]);
    expect(json.public.map((s: any) => s.id)).toEqual(["s-pub"]);
    // Collaborating rows carry the owner's name so the card can say who shared it.
    expect(json.collaborating).toEqual([
      expect.objectContaining({
        id: "s-collab",
        link_sharing: "link",
        ownerUserId: "other",
        ownerName: "Ada Lovelace",
        ownerUsername: "ada",
      }),
    ]);
  });

  it("still lists shared sets when an owner has emptied one's date", async () => {
    mockCookieClient.auth.getUser.mockResolvedValue({ data: { user: { id: OWNER } } });
    const shared = (id: string, created_at: string | null) =>
      ({ set_id: id, sets: { id, name: id, description: null, created_at, owner_user_id: "other", link_sharing: "link", profiles: PROFILE } });
    const queue = [
      { data: [] },
      { data: [shared("s-undated", null), shared("s-old", "2026-01-01"), shared("s-new", "2026-01-02")] },
      { data: [] },
    ];
    mockCookieClient.from.mockImplementation(() => queryChain(queue.shift()));

    const json = await (await GET(getReq())).json();
    expect(json.collaborating.map((s: any) => s.id)).toEqual(["s-new", "s-old", "s-undated"]);
  });

  it("never lists the same set twice across sections", async () => {
    mockCookieClient.auth.getUser.mockResolvedValue({ data: { user: { id: OWNER } } });
    const queue = [
      { data: [{ id: "s-dup", name: "Mine", description: null, created_at: "2026-01-01", owner_user_id: OWNER, link_sharing: "public" }] },
      // A stale collaborator row on a set the caller now owns.
      { data: [{ set_id: "s-dup", sets: { id: "s-dup", name: "Mine", description: null, created_at: "2026-01-01", owner_user_id: OWNER, link_sharing: "public", profiles: PROFILE } }] },
      // The public feed also surfaces it.
      { data: [{ id: "s-dup", name: "Mine", description: null, owner_user_id: OWNER, profiles: PROFILE }] },
    ];
    mockCookieClient.from.mockImplementation(() => queryChain(queue.shift()));

    const res = await GET(getReq());
    const json = await res.json();

    expect(json.owned.map((s: any) => s.id)).toEqual(["s-dup"]);
    expect(json.collaborating).toEqual([]);
    expect(json.public).toEqual([]);
  });

  it("resolves a bearer caller and reads through the bearer client", async () => {
    // Cookie session is empty — the native app authenticates by header only.
    const bearerClient = clientWith({ id: "native-user" }, [
      { data: [{ id: "s-native", name: "From the phone", description: null, created_at: "2026-01-01", owner_user_id: "native-user", link_sharing: "private" }] },
      { data: [] },
      { data: [] },
    ]);
    mockSupabaseFromBearer.mockReturnValue(bearerClient);

    const res = await GET(getReq({ Authorization: "Bearer native-token" }));
    const json = await res.json();

    expect(mockSupabaseFromBearer).toHaveBeenCalledWith("native-token");
    expect(json.authenticated).toBe(true);
    expect(json.owned.map((s: any) => s.id)).toEqual(["s-native"]);
    // The queries must run on the bearer client, not the anon cookie client —
    // otherwise RLS returns nothing and the phone shows an empty list.
    expect(bearerClient.from).toHaveBeenCalled();
    expect(mockCookieClient.from).not.toHaveBeenCalled();
  });
});

describe("POST /api/sets", () => {
  it("returns 401 when neither a cookie session nor a bearer token is present", async () => {
    const res = await POST(postReq({ name: "New set" }));
    expect(res.status).toBe(401);
  });

  it("requires a name", async () => {
    mockCookieClient.auth.getUser.mockResolvedValue({ data: { user: { id: OWNER } } });
    const res = await POST(postReq({ name: "   " }));
    expect(res.status).toBe(400);
  });

  it("creates a set for a bearer caller", async () => {
    const chain = insertChain({ data: { id: "s-new", short_code: "abc" }, error: null });
    mockSupabaseFromBearer.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "native-user" } } }) },
      from: vi.fn(),
    });
    mockAdminFrom.mockReturnValue(chain);

    const res = await POST(postReq({ name: "  Friday night  ", description: "" }, { Authorization: "Bearer native-token" }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.id).toBe("s-new");
    expect(chain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Friday night",
        description: null,
        owner_user_id: "native-user",
        jam_id: null,
      })
    );
  });
});
