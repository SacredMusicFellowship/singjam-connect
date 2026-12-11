import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

const { refs } = buildScenario();
const { admin, member } = refs.members;
const slug = `test-guide-${randomUUID().slice(0, 8)}`;

let db: SupabaseClient;

async function guide() {
  const { data } = await db.from("assistant_guides").select("body, version, note, updated_by").eq("slug", slug).single();
  return data!;
}

async function versions() {
  const { data } = await db.from("assistant_guide_versions").select("version, body, note, saved_by").eq("slug", slug).order("version");
  return data ?? [];
}

beforeAll(async () => {
  db = serviceClient();
  const { error } = await db.from("assistant_guides").insert({ slug, body: "# Test guide\n\nRule one." });
  expect(error).toBeNull();
});

afterAll(async () => {
  await db.from("assistant_guides").delete().eq("slug", slug);
});

describe("assistant guide versions (migration 286)", () => {
  it("keeps a new guide as version 1", async () => {
    expect(await guide()).toMatchObject({ version: 1, note: "First version." });
    expect(await versions()).toEqual([{ version: 1, body: "# Test guide\n\nRule one.", note: "First version.", saved_by: null }]);
  });

  it("refuses a new body without a new note saying what changed", async () => {
    const { error } = await db.from("assistant_guides").update({ body: "# Test guide\n\nRule two." }).eq("slug", slug);
    expect(error?.message).toContain("Say what changed");
    expect((await guide()).version).toBe(1);
  });

  it("numbers each change and keeps the old version, with who saved it", async () => {
    const { error } = await db
      .from("assistant_guides")
      .update({ body: "# Test guide\n\nRule two.", note: "Rule two replaces rule one.", updated_by: admin.profile.id })
      .eq("slug", slug);
    expect(error).toBeNull();
    expect(await guide()).toMatchObject({ version: 2, updated_by: admin.profile.id });
    expect(await versions()).toEqual([
      expect.objectContaining({ version: 1, body: "# Test guide\n\nRule one." }),
      { version: 2, body: "# Test guide\n\nRule two.", note: "Rule two replaces rule one.", saved_by: admin.profile.id },
    ]);
  });

  it("doesn't make a version when the body stays the same", async () => {
    await db.from("assistant_guides").update({ note: "Only the note.", version: 9 }).eq("slug", slug);
    expect((await guide()).version).toBe(2);
    expect(await versions()).toHaveLength(2);
  });

  it("can be read by admins only", async () => {
    const asAdmin = await signedInClient(admin.auth.email);
    const asMember = await signedInClient(member.auth.email);
    expect((await asAdmin.from("assistant_guide_versions").select("version").eq("slug", slug)).data).toHaveLength(2);
    expect((await asMember.from("assistant_guide_versions").select("version").eq("slug", slug)).data).toEqual([]);
    expect((await anonClient().from("assistant_guide_versions").select("version").eq("slug", slug)).data).toEqual([]);
  });
});

describe("assistant_guide with generated parts (migration 286)", () => {
  it("adds the version line under the title, the reference and the changes", async () => {
    const { data, error } = await anonClient().rpc("assistant_guide", { p_slug: slug });
    expect(error).toBeNull();
    const text = data as string;
    expect(text).toMatch(/^# Test guide\n\n\*\*Version 2 · \d{4}-\d{2}-\d{2} · database at migration \d+\*\*\n\nRule two\.\n\n## Reference/);
    expect(text).toMatch(/- \*\*language:\*\* [^\n]*German/);
    expect(text).toMatch(/- \*\*genre:\*\* [^\n]*Alternative Rock \(Rock\)/);
    expect(text).toContain("- `vibe`: `Banger`, `Ballad`");
    expect(text).toContain("- tag `context`: `general`, `music`, `lyrics`");
    expect(text).toMatch(/- `update_recording`: song_id, submitter, artist, year, youtube_url, spotify_url, make_primary/);
    expect(text).toMatch(/## Changes\n\n- \*\*Version 2, [\d-]+:\*\* Rule two replaces rule one\.\n- \*\*Version 1, [\d-]+:\*\* First version\.\n$/);
  });

  it("previews a draft as the next version", async () => {
    const { data } = await db.rpc("render_assistant_guide", { p_slug: slug, p_body: "# Test guide\n\nRule three.", p_draft_note: "Rule three." });
    expect(data).toContain("**Version 3 · ");
    expect(data).toContain("Rule three.\n\n## Reference");
    expect(data).toMatch(/- \*\*Version 3, [\d-]+:\*\* Rule three\./);
    expect((await guide()).version).toBe(2);
  });

  it("splits a note of several lines into a list", async () => {
    await db.from("assistant_guides").update({ body: "# Test guide\n\nRule four.", note: "First change.\nSecond change." }).eq("slug", slug);
    const { data } = await db.rpc("assistant_guide", { p_slug: slug });
    expect(data).toMatch(/- \*\*Version 3, [\d-]+:\*\*\n {2}- First change\.\n {2}- Second change\./);
  });

  it("serves the add-song guide with its history", async () => {
    const { data } = await anonClient().rpc("assistant_guide", { p_slug: "adding-songs" });
    expect(data).toMatch(/^# Adding a song to SingJam through Supabase\n\n\*\*Version \d+ · /);
    expect(data).toContain("- **Version 1, 2026-12-11:** First version.");
  });

  it("doesn't let visitors or members render drafts", async () => {
    const asMember = await signedInClient(member.auth.email);
    for (const client of [anonClient(), asMember]) {
      const { error } = await client.rpc("render_assistant_guide", { p_slug: slug, p_body: "x", p_draft_note: "x" });
      expect(error?.message).toMatch(/permission denied/i);
    }
  });
});
