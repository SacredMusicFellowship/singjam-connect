import { expect, it, vi } from "vitest";

const { eq } = vi.hoisted(() => ({ eq: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => ({ from: () => ({ select: () => ({ eq }) }) }) }));

import { GET } from "./route";

const count = () => GET(new Request("https://singjam.org/api/songs/s1/count"), { params: Promise.resolve({ id: "s1" }) });

it("sends how many jammers know the song", async () => {
  eq.mockResolvedValue({ count: 3, error: null });
  expect(await (await count()).json()).toEqual({ count: 3 });
});

it("sends an error, not 0, when the count fails", async () => {
  eq.mockResolvedValue({ count: null, error: new Error("timeout") });
  const res = await count();
  expect(res.status).toBe(500);
  expect(await res.json()).not.toHaveProperty("count");
});
