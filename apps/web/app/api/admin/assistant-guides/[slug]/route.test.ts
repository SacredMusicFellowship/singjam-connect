import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockRequireAdmin, mockFrom, mockRpc } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
  mockFrom: vi.fn(),
  mockRpc: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireAdmin: mockRequireAdmin }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: vi.fn(() => ({ from: mockFrom, rpc: mockRpc })) }));

import { NextResponse } from "next/server";
import { PUT } from "./route";
import { POST as preview } from "./preview/route";
import { GET as getVersion } from "./versions/[version]/route";

// Each from() call returns the next queued result; update() records its values.
const updates: unknown[] = [];
function queue(...results: { data: unknown; error?: unknown }[]) {
  for (const result of results) {
    const c: any = {};
    for (const m of ["select", "eq", "order"]) c[m] = vi.fn().mockReturnValue(c);
    c.update = vi.fn((values: unknown) => {
      updates.push(values);
      return c;
    });
    c.maybeSingle = vi.fn().mockResolvedValue({ error: null, ...result });
    mockFrom.mockReturnValueOnce(c);
  }
}

function put(body: unknown) {
  return PUT(
    new Request("http://localhost/api/admin/assistant-guides/adding-songs", { method: "PUT", body: JSON.stringify(body) }),
    { params: Promise.resolve({ slug: "adding-songs" }) },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockFrom.mockReset();
  updates.length = 0;
  mockRequireAdmin.mockResolvedValue({ ok: true, user: { id: "admin-1" } });
});

describe("PUT /api/admin/assistant-guides/[slug]", () => {
  const edit = { body: "# Guide\n\nNew rule.", note: "New rule.", version: 5 };

  it("passes through the auth failure for a non-admin", async () => {
    mockRequireAdmin.mockResolvedValue({ ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) });
    expect((await put(edit)).status).toBe(403);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it.each([
    ["no note", { ...edit, note: " " }],
    ["no body", { ...edit, body: "" }],
    ["no version", { ...edit, version: undefined }],
  ])("refuses %s", async (_label, input) => {
    expect((await put(input)).status).toBe(400);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("saves the new body with who saved it and returns the new version", async () => {
    queue({ data: { body: "# Guide\n\nOld rule.\n", version: 5 } }, { data: { version: 6 } });
    const res = await put(edit);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ version: 6 });
    expect(updates).toEqual([{ body: "# Guide\n\nNew rule.", note: "New rule.", updated_by: "admin-1" }]);
  });

  it("refuses to overwrite a version saved since the editor opened", async () => {
    queue({ data: { body: "# Guide\n\nOld rule.", version: 6 } });
    const res = await put(edit);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("version 6");
    expect(updates).toEqual([]);
  });

  it("refuses when someone saves between the check and the update", async () => {
    queue({ data: { body: "# Guide\n\nOld rule.", version: 5 } }, { data: null });
    expect((await put(edit)).status).toBe(409);
  });

  it("refuses a save that changes nothing", async () => {
    queue({ data: { body: "# Guide\n\nNew rule.\n", version: 5 } });
    expect((await put(edit)).status).toBe(400);
    expect(updates).toEqual([]);
  });

  it("returns 404 for a guide that doesn't exist", async () => {
    queue({ data: null });
    expect((await put(edit)).status).toBe(404);
  });
});

describe("POST /api/admin/assistant-guides/[slug]/preview", () => {
  function post(body: unknown) {
    return preview(new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }), {
      params: Promise.resolve({ slug: "adding-songs" }),
    });
  }

  it("renders the draft as the next version with its note", async () => {
    mockRpc.mockResolvedValue({ data: "# Guide\n\n**Version 6", error: null });
    const res = await post({ body: " # Guide ", note: "" });
    expect(await res.json()).toEqual({ text: "# Guide\n\n**Version 6" });
    expect(mockRpc).toHaveBeenCalledWith("render_assistant_guide", { p_slug: "adding-songs", p_body: "# Guide", p_draft_note: "(Your note)" });
  });

  it("refuses an empty draft and a non-admin", async () => {
    expect((await post({ body: "" })).status).toBe(400);
    mockRequireAdmin.mockResolvedValue({ ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) });
    expect((await post({ body: "x" })).status).toBe(403);
    expect(mockRpc).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/assistant-guides/[slug]/versions/[version]", () => {
  function get(version: string) {
    return getVersion(new Request("http://localhost/x"), { params: Promise.resolve({ slug: "adding-songs", version }) });
  }

  it("returns a kept version's body", async () => {
    queue({ data: { body: "# Guide\n\nOld rule." } });
    expect(await (await get("4")).json()).toEqual({ body: "# Guide\n\nOld rule." });
  });

  it("returns 404 for a version that wasn't kept or isn't a number", async () => {
    queue({ data: { body: null } });
    expect((await get("2")).status).toBe(404);
    expect((await get("abc")).status).toBe(404);
  });
});
