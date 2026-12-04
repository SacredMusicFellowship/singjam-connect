import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createClient } from "@supabase/supabase-js";
import { E2E_PASSWORD, buildScenario } from "@singjam/test-fixtures";
import { localSupabaseKeys } from "@singjam/test-fixtures/local-supabase";
import { expect, test } from "./fixtures";
import { connectApp } from "./support/connector";
import { admin, createJam } from "./support/supabase";

const keys = localSupabaseKeys();
const MCP_URL = "http://localhost:3100/mcp";

async function mcpClient(token: string) {
  const client = new Client({ name: "e2e-assistant", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(MCP_URL), { requestInit: { headers: { Authorization: `Bearer ${token}` } } }));
  return client;
}

async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  expect(result.isError, JSON.stringify(result.content)).toBeFalsy();
  return JSON.parse((result.content as { type: string; text: string }[])[0].text);
}

test("an assistant reads the member's repertoire, next jam and its set through the connector", async ({ page, freshMember }) => {
  const { data: songs } = await admin.from("songs").select("id, title").order("title").order("id").limit(2);
  const [first, second] = songs!;
  await admin.from("user_songs").insert([
    { user_id: freshMember.id, song_id: first.id, confidence: "lead", key_note: "G" },
    { user_id: freshMember.id, song_id: second.id, confidence: "learn" },
  ]);
  const jam = await createJam(freshMember.id, "Connector Test Jam");
  const { data: set } = await admin.from("sets").insert({ name: "Connector Test Set", owner_user_id: freshMember.id, jam_id: jam.id }).select("id").single();
  await admin.from("set_songs").insert({ set_id: set!.id, song_id: second.id, position: 0, added_by_user_id: freshMember.id, key_note: "D" });

  const { token } = await connectApp(page, "Test Assistant");
  const client = await mcpClient(token);

  const { tools } = await client.listTools();
  expect(tools.map((t) => t.name).sort()).toEqual(["get_set", "my_repertoire", "my_upcoming_jams", "search_songs", "who_knows_songs_for_jam"]);
  for (const tool of tools) expect(tool.annotations?.readOnlyHint, tool.name).toBe(true);

  const repertoire = await call(client, "my_repertoire");
  expect(repertoire.count).toBe(2);
  expect(repertoire.songs.map((s: { title: string }) => s.title).sort()).toEqual([first.title, second.title].sort());
  expect(repertoire.songs.find((s: { title: string }) => s.title === first.title)).toMatchObject({ confidence: "lead", your_key: "G" });

  const { jams } = await call(client, "my_upcoming_jams");
  expect(jams).toHaveLength(1);
  expect(jams[0]).toMatchObject({ name: "Connector Test Jam", your_role: "host", set: { set_id: set!.id, name: "Connector Test Set" } });
  expect(jams[0].url).toMatch(/^http:\/\/localhost:3100\/jam\//);

  const knowers = await call(client, "who_knows_songs_for_jam", { jam_id: jams[0].jam_id });
  expect(knowers.songs).toEqual([expect.objectContaining({ title: first.title, people_who_know_it: 1, you_know_it: true, you_lead_it: true, already_in_set: false })]);
  const unknownJam = await call(client, "who_knows_songs_for_jam", { jam_id: "00000000-0000-4000-8000-000000000000" });
  expect(unknownJam.songs).toEqual([]);

  const setResult = await call(client, "get_set", { set_id: set!.id });
  expect(setResult.songs).toEqual([expect.objectContaining({ title: second.title, key: "D" })]);

  const found = await call(client, "search_songs", { query: first.title, limit: 5 });
  expect(found.songs.map((s: { title: string }) => s.title)).toContain(first.title);

  await client.close();
});

test("a connector token used straight against Supabase only reads, and can't see invites or delete the account", async ({ page, freshMember }) => {
  const host = await createJam(freshMember.id, "Connector Invite Jam");
  await admin.from("jam_invites").insert({ jam_id: host.id, invited_user_id: freshMember.id, invited_by: freshMember.id });
  const { data: song } = await admin.from("songs").select("id").order("title").order("id").limit(1).single();

  const { token } = await connectApp(page, "Test Assistant");
  const db = createClient(keys.url, keys.anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });

  const { data: songs } = await db.from("songs").select("id").eq("id", song!.id);
  expect(songs).toHaveLength(1);

  const { data: invites } = await db.from("jam_invites").select("id").eq("invited_user_id", freshMember.id);
  expect(invites).toEqual([]);

  const added = await db.from("user_songs").insert({ user_id: freshMember.id, song_id: song!.id, confidence: "learn" });
  expect(added.error?.code).toBe("42501");

  const renamed = await db.from("profiles").update({ display_name: "Renamed" }).eq("id", freshMember.id).select("id");
  expect(renamed.data).toEqual([]);

  const deleted = await db.rpc("delete_own_account");
  expect(deleted.error?.message).toContain("not available to connected apps");

  const { data: still } = await admin.from("profiles").select("display_name").eq("id", freshMember.id).single();
  expect(still!.display_name).not.toBe("Renamed");
});

test("the connector asks to sign in first, points to Supabase, and refuses the app's own session token", async () => {
  const unsigned = await fetch(MCP_URL, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: "{}" });
  expect(unsigned.status).toBe(401);
  expect(unsigned.headers.get("www-authenticate")).toContain('resource_metadata="http://localhost:3100/.well-known/oauth-protected-resource/mcp"');

  const metadata = await (await fetch("http://localhost:3100/.well-known/oauth-protected-resource/mcp")).json();
  expect(metadata).toMatchObject({ resource: MCP_URL, authorization_servers: [`${keys.url}/auth/v1`] });

  const signedIn = await fetch(`${keys.url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: keys.anonKey },
    body: JSON.stringify({ email: buildScenario().refs.members.member.auth.email, password: E2E_PASSWORD }),
  });
  const { access_token: appToken } = await signedIn.json();
  const asApp = await fetch(MCP_URL, { method: "POST", headers: { Authorization: `Bearer ${appToken}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: "{}" });
  expect(asApp.status).toBe(401);
});
