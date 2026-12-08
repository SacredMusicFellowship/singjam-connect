import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createClient } from "@supabase/supabase-js";
import { E2E_PASSWORD, buildScenario } from "@singjam/test-fixtures";
import { localSupabaseKeys } from "@singjam/test-fixtures/local-supabase";
import { expect, test } from "./fixtures";
import { connectApp } from "./support/connector";
import { admin, createJam, createTicketedEvent } from "./support/supabase";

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
  expect(tools.map((t) => t.name).sort()).toEqual([
    "add_songs_to_set", "create_set", "find_musician_matches", "get_set", "get_song", "my_jam_invites", "my_repertoire", "my_sets", "my_upcoming_jams",
    "remove_from_repertoire", "remove_song_from_set", "reorder_set", "respond_to_jam_invite", "rsvp_to_jam", "save_to_repertoire", "search_songs",
    "set_song_notes", "song_filter_options", "suggest_songs", "upcoming_public_jams", "update_set", "update_set_song", "who_knows_songs_for_jam",
  ]);
  const writers = [
    "add_songs_to_set", "create_set", "remove_from_repertoire", "remove_song_from_set", "reorder_set", "respond_to_jam_invite", "rsvp_to_jam",
    "save_to_repertoire", "set_song_notes", "update_set", "update_set_song",
  ];
  for (const tool of tools) expect(tool.annotations?.readOnlyHint, tool.name).toBe(!writers.includes(tool.name));
  for (const tool of tools) expect(tool.annotations?.title, tool.name).toBe(tool.title);
  // Tools that delete or overwrite what the member already has are marked destructive (OpenAI's review checks this).
  const destructive = ["remove_from_repertoire", "remove_song_from_set", "rsvp_to_jam", "save_to_repertoire", "set_song_notes", "update_set", "update_set_song"];
  for (const tool of tools) expect(tool.annotations?.destructiveHint, tool.name).toBe(destructive.includes(tool.name));
  // Directory rule: tool descriptions say what the tool does, never how the model should behave or which other tool to call.
  const toolNames = tools.map((t) => t.name);
  for (const tool of tools) {
    const text = [tool.description ?? "", ...Object.values((tool.inputSchema?.properties ?? {}) as Record<string, { description?: string }>).map((p) => p.description ?? "")].join(" ");
    expect(toolNames.filter((n) => n !== tool.name && text.includes(n)), tool.name).toEqual([]);
    expect(text, tool.name).not.toMatch(/confirm with|use it to|give the member|\bthen (call|add)|with search_songs/i);
  }

  const repertoire = await call(client, "my_repertoire");
  expect(repertoire).toMatchObject({ total_count: 2, offset: 0, has_more: false });
  expect(repertoire.songs.map((s: { title: string }) => s.title).sort()).toEqual([first.title, second.title].sort());
  expect(repertoire.songs.find((s: { title: string }) => s.title === first.title)).toMatchObject({ confidence: "lead", your_key: "G" });
  const firstPage = await call(client, "my_repertoire", { limit: 1 });
  const secondPage = await call(client, "my_repertoire", { limit: 1, offset: 1 });
  expect(firstPage).toMatchObject({ total_count: 2, has_more: true });
  expect(secondPage).toMatchObject({ total_count: 2, has_more: false });
  expect([...firstPage.songs, ...secondPage.songs].map((s: { song_id: string }) => s.song_id)).toEqual(repertoire.songs.map((s: { song_id: string }) => s.song_id));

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

test("an assistant reads the member's sets, a song, public jams and suggestions through the connector", async ({ page, freshMember }) => {
  const { data: songs } = await admin.from("songs").select("id, title, slug").order("title").order("id").limit(1);
  const song = songs![0];
  await admin.from("user_songs").insert({ user_id: freshMember.id, song_id: song.id, confidence: "support", key_note: "A" });
  await admin.from("user_song_notes").insert({ user_id: freshMember.id, song_id: song.id, notes: "Capo 2" });
  const jam = await createJam(freshMember.id, "Connector Public Jam");
  const { data: own } = await admin.from("sets").insert({ name: "Connector Own Set", owner_user_id: freshMember.id, jam_id: jam.id }).select("id").single();
  const { host } = buildScenario().refs.members;
  const { data: shared } = await admin.from("sets").insert({ name: "Connector Shared Set", owner_user_id: host.profile.id }).select("id").single();
  await admin.from("set_collaborators").insert({ set_id: shared!.id, user_id: freshMember.id, invited_by: host.profile.id, status: "accepted", role: "viewer" });

  const { token } = await connectApp(page, "Test Assistant");
  const client = await mcpClient(token);

  try {
    const { sets } = await call(client, "my_sets");
    expect(sets).toEqual(expect.arrayContaining([
      expect.objectContaining({ set_id: own!.id, your_role: "owner", jam: expect.objectContaining({ jam_id: jam.id }) }),
      expect.objectContaining({ set_id: shared!.id, your_role: "viewer", owner: expect.any(String) }),
    ]));
    expect(sets).toHaveLength(2);

    const bySlug = await call(client, "get_song", { song: `http://localhost:3100/songs/${song.slug}` });
    expect(bySlug).toMatchObject({ song_id: song.id, title: song.title, in_your_repertoire: true, your_confidence: "support", your_key: "A", your_notes: "Capo 2" });
    expect((await call(client, "get_song", { song: song.id })).title).toBe(song.title);
    expect((await call(client, "get_song", { song: "no-such-song-anywhere" })).error).toBeTruthy();

    const { jams } = await call(client, "upcoming_public_jams", { days: 30 });
    expect(jams.find((j: { jam_id: string }) => j.jam_id === jam.id)).toMatchObject({ name: "Connector Public Jam", kind: "community jam", ticketed: false });
    expect(jams.every((j: { kind: string }) => ["official event", "community jam"].includes(j.kind))).toBe(true);

    const { musicians } = await call(client, "find_musician_matches", { limit: 30 });
    expect(musicians.length).toBeGreaterThan(0);
    expect(musicians[0]).toMatchObject({ shared_songs: expect.any(Number), url: expect.stringMatching(/^http:\/\/localhost:3100\/(u|profile)\//) });
    expect(musicians[0]).not.toHaveProperty("email");

    const suggested = await call(client, "suggest_songs", { limit: 5 });
    expect(suggested.songs.length).toBeGreaterThan(0);
    expect(suggested.songs.map((s: { song_id: string }) => s.song_id)).not.toContain(song.id);
  } finally {
    await client.close();
    await admin.from("sets").delete().eq("id", shared!.id);
  }
});

test("an assistant changes the member's repertoire, notes, RSVPs and invite answers, but never adds a song", async ({ page, freshMember }) => {
  const { data: songs } = await admin.from("songs").select("id, title").order("title").order("id").range(2, 3);
  const [first, second] = songs!;
  const { count: songsBefore } = await admin.from("songs").select("id", { count: "exact", head: true });
  const { host } = buildScenario().refs.members;
  const freeJam = await createJam(host.profile.id, "Connector Free Jam");
  const invitedJam = await createJam(host.profile.id, "Connector Invite Answer Jam");
  await admin.from("jam_invites").insert({ jam_id: invitedJam.id, invited_user_id: freshMember.id, invited_by: host.profile.id });
  const ticketed = await createTicketedEvent(host.profile.id, "Connector Ticketed Event");
  const mine = () => admin.from("user_songs").select("song_id, confidence, key_note").eq("user_id", freshMember.id).order("song_id");

  const { token } = await connectApp(page, "Test Assistant");
  const client = await mcpClient(token);

  try {
    const saved = await call(client, "save_to_repertoire", {
      songs: [
        { song_id: first.id, confidence: "lead", key: "G" },
        { song_id: second.id, confidence: "learn" },
        { song_id: "00000000-0000-4000-8000-000000000000", confidence: "lead" },
      ],
    });
    expect(saved.saved).toHaveLength(2);
    expect(saved.not_found).toEqual([expect.objectContaining({ song_id: "00000000-0000-4000-8000-000000000000" })]);
    const badConfidence = await client.callTool({ name: "save_to_repertoire", arguments: { songs: [{ song_id: first.id, confidence: "expert" }] } });
    expect(badConfidence.isError).toBe(true);

    await call(client, "save_to_repertoire", { songs: [{ song_id: first.id, confidence: "support" }] });
    expect((await mine()).data!.find((r) => r.song_id === first.id)).toMatchObject({ confidence: "support", key_note: "G" });
    expect((await call(client, "save_to_repertoire", { songs: [{ song_id: first.id, confidence: "lead", key: "H" }] })).error).toBeTruthy();

    await call(client, "set_song_notes", { song_id: first.id, notes: "  Capo 3, slow intro  " });
    expect((await admin.from("user_song_notes").select("notes").eq("user_id", freshMember.id).eq("song_id", first.id).single()).data!.notes).toBe("Capo 3, slow intro");
    expect((await call(client, "set_song_notes", { song_id: "00000000-0000-4000-8000-000000000000", notes: "x" })).error).toBeTruthy();
    await call(client, "set_song_notes", { song_id: first.id, notes: "" });
    expect((await admin.from("user_song_notes").select("notes").eq("user_id", freshMember.id)).data).toEqual([]);

    const removed = await call(client, "remove_from_repertoire", { song_ids: [second.id] });
    expect(removed.removed).toEqual([{ song_id: second.id, title: second.title }]);
    expect((await mine()).data!.map((r) => r.song_id)).toEqual([first.id]);

    expect(await call(client, "rsvp_to_jam", { jam_id: freeJam.id, going: true })).toMatchObject({ status: "going" });
    expect((await admin.from("jam_rsvps").select("status").eq("jam_id", freeJam.id).eq("user_id", freshMember.id).single()).data!.status).toBe("attending");
    expect(await call(client, "rsvp_to_jam", { jam_id: freeJam.id, going: false })).toMatchObject({ status: "not going" });
    expect((await admin.from("jam_rsvps").select("status").eq("jam_id", freeJam.id).eq("user_id", freshMember.id).single()).data!.status).toBe("cancelled");

    expect(await call(client, "rsvp_to_jam", { jam_id: ticketed.id, going: true })).toMatchObject({ needs_ticket: true });
    expect((await admin.from("jam_rsvps").select("id").eq("jam_id", ticketed.id).eq("user_id", freshMember.id)).data).toEqual([]);

    const { invites } = await call(client, "my_jam_invites");
    expect(invites).toEqual([expect.objectContaining({ jam_id: invitedJam.id, name: "Connector Invite Answer Jam", invited_by: expect.any(String) })]);
    expect(await call(client, "respond_to_jam_invite", { jam_id: invitedJam.id, accept: true })).toMatchObject({ answer: "accepted", status: "going" });
    expect((await admin.from("jam_invites").select("status").eq("jam_id", invitedJam.id).eq("invited_user_id", freshMember.id).single()).data!.status).toBe("accepted");
    expect((await call(client, "my_jam_invites")).invites).toEqual([]);

    const { count: songsAfter } = await admin.from("songs").select("id", { count: "exact", head: true });
    expect(songsAfter).toBe(songsBefore);
  } finally {
    await client.close();
    await admin.from("jams").delete().in("id", [freeJam.id, invitedJam.id, ticketed.id]);
  }
});

test("an assistant makes a set, fills and reorders it, and can't edit sets or jams that aren't the member's", async ({ page, freshMember }) => {
  const { data: songs } = await admin.from("songs").select("id, title").order("title").order("id").range(4, 5);
  const [a, b] = songs!;
  const { count: songsBefore } = await admin.from("songs").select("id", { count: "exact", head: true });
  const { host } = buildScenario().refs.members;
  const ownJam = await createJam(freshMember.id, "Connector Own Jam");
  const othersJam = await createJam(host.profile.id, "Connector Someone Else's Jam");
  const { data: viewerSet } = await admin.from("sets").insert({ name: "Connector Viewer Set", owner_user_id: host.profile.id }).select("id").single();
  await admin.from("set_collaborators").insert({ set_id: viewerSet!.id, user_id: freshMember.id, invited_by: host.profile.id, status: "accepted", role: "viewer" });
  const setSongs = (setId: string) => admin.from("set_songs").select("song_id, position").eq("set_id", setId).order("position");

  const { token } = await connectApp(page, "Test Assistant");
  const client = await mcpClient(token);

  try {
    const created = await call(client, "create_set", { name: "  Connector Made Set  " });
    expect(created).toMatchObject({ name: "Connector Made Set", set_id: expect.any(String) });
    const setId = created.set_id;

    const filled = await call(client, "add_songs_to_set", { set_id: setId, song_ids: [a.id, b.id, "00000000-0000-4000-8000-000000000000", a.id] });
    expect(filled.added.map((s: { song_id: string }) => s.song_id)).toEqual([a.id, b.id]);
    expect(filled.not_found).toHaveLength(1);
    expect((await call(client, "add_songs_to_set", { set_id: setId, song_ids: [a.id] })).already_in_set).toEqual([{ song_id: a.id, title: a.title }]);

    expect((await call(client, "reorder_set", { set_id: setId, song_ids: [b.id] })).order).toEqual([b.id, a.id]);
    expect((await setSongs(setId)).data!.map((r) => r.song_id)).toEqual([b.id, a.id]);

    expect(await call(client, "update_set_song", { set_id: setId, song_id: a.id, played: true, key: "Eb", notes: "  Slow verse  " }))
      .toMatchObject({ song_id: a.id, played: true, key: "Eb", notes: "Slow verse" });
    expect((await admin.from("set_songs").select("played, key_note, notes").eq("set_id", setId).eq("song_id", a.id).single()).data)
      .toEqual({ played: true, key_note: "Eb", notes: "Slow verse" });
    expect(await call(client, "update_set_song", { set_id: setId, song_id: a.id, played: false, key: null })).toMatchObject({ played: false, key: null, notes: "Slow verse" });
    expect((await call(client, "update_set_song", { set_id: setId, song_id: a.id, key: "H" })).error).toContain("isn't a key");
    expect((await call(client, "get_set", { set_id: setId })).songs.find((s: { song_id: string }) => s.song_id === a.id)).toMatchObject({ played: false, key: null, notes: "Slow verse" });

    expect(await call(client, "update_set", { set_id: setId, name: "  Renamed Set  ", description: "For Friday" })).toMatchObject({ name: "Renamed Set", description: "For Friday" });
    expect(await call(client, "update_set", { set_id: setId, description: null })).toMatchObject({ name: "Renamed Set", description: null });
    expect((await admin.from("sets").select("name, description").eq("id", setId).single()).data).toEqual({ name: "Renamed Set", description: null });
    expect((await call(client, "update_set", { set_id: setId })).error).toContain("Give a new name");

    expect(await call(client, "remove_song_from_set", { set_id: setId, song_id: b.id })).toMatchObject({ removed: b.id });
    expect((await setSongs(setId)).data!.map((r) => r.song_id)).toEqual([a.id]);

    expect((await call(client, "add_songs_to_set", { set_id: viewerSet!.id, song_ids: [a.id] })).error).toContain("only view");
    await admin.from("set_songs").insert({ set_id: viewerSet!.id, song_id: a.id, position: 0, added_by_user_id: host.profile.id });
    expect((await call(client, "update_set_song", { set_id: viewerSet!.id, song_id: a.id, played: true })).error).toContain("owner and co-owners");
    expect((await admin.from("set_songs").select("played").eq("set_id", viewerSet!.id).single()).data!.played).toBe(false);
    expect((await call(client, "update_set", { set_id: viewerSet!.id, name: "Hijacked" })).error).toContain("owner and co-owners");
    expect((await admin.from("sets").select("name").eq("id", viewerSet!.id).single()).data!.name).toBe("Connector Viewer Set");
    await admin.from("set_songs").delete().eq("set_id", viewerSet!.id);
    expect((await setSongs(viewerSet!.id)).data).toEqual([]);

    expect((await call(client, "create_set", { name: "Not mine", jam_id: othersJam.id })).error).toBeTruthy();
    expect((await admin.from("sets").select("id").eq("jam_id", othersJam.id)).data).toEqual([]);

    const jamSet = await call(client, "create_set", { name: "Connector Jam Set", jam_id: ownJam.id });
    expect((await admin.from("sets").select("id").eq("jam_id", ownJam.id).single()).data!.id).toBe(jamSet.set_id);
    expect((await call(client, "create_set", { name: "Second", jam_id: ownJam.id })).error).toContain("already has");

    const { count: songsAfter } = await admin.from("songs").select("id", { count: "exact", head: true });
    expect(songsAfter).toBe(songsBefore);
  } finally {
    await client.close();
    await admin.from("sets").delete().eq("id", viewerSet!.id);
    await admin.from("jams").delete().eq("id", othersJam.id);
  }
});

test("an assistant lists, filters, pages and counts the whole song library through the connector", async ({ page, freshMember }) => {
  const { count: songCount } = await admin.from("songs").select("id", { count: "exact", head: true });
  const { data: picked } = await admin.from("songs").select("id, title").order("title").order("id").range(6, 7);
  const [led, supported] = picked!;
  await admin.from("user_songs").insert([
    { user_id: freshMember.id, song_id: led.id, confidence: "lead" },
    { user_id: freshMember.id, song_id: supported.id, confidence: "support" },
  ]);

  const { token } = await connectApp(page, "Test Assistant");
  const client = await mcpClient(token);

  try {
    const seen = new Set<string>();
    let pageResult;
    let offset = 0;
    do {
      pageResult = await call(client, "search_songs", { limit: 20, offset });
      expect(pageResult.total_count).toBe(songCount);
      for (const song of pageResult.songs) {
        expect(seen.has(song.song_id), `${song.title} came back twice`).toBe(false);
        seen.add(song.song_id);
      }
      offset += pageResult.limit;
    } while (pageResult.has_more);
    expect(seen.size).toBe(songCount);

    const options = await call(client, "song_filter_options");
    expect(options.total_songs).toBe(songCount);
    const topGenre = options.genres[0];
    expect(options.genres.every((g: { songs: number }, i: number) => i === 0 || options.genres[i - 1].songs >= g.songs)).toBe(true);
    expect((await call(client, "search_songs", { genres: [topGenre.name.toLowerCase()], limit: 1 })).total_count).toBe(topGenre.songs);
    const tonality = options.tonalities[0];
    expect((await call(client, "search_songs", { tonalities: [tonality.name.toUpperCase()], limit: 1 })).total_count).toBe(tonality.songs);

    const both = await call(client, "search_songs", { genres: [topGenre.name], tonalities: [tonality.name], limit: 50 });
    expect(both.total_count).toBeLessThanOrEqual(Math.min(topGenre.songs, tonality.songs));
    expect(both.songs.every((s: { genres?: string[]; tonality?: string }) => s.tonality?.includes(tonality.name))).toBe(true);

    const leads = await call(client, "search_songs", { repertoire: "lead" });
    expect(leads.songs.map((s: { song_id: string }) => s.song_id)).toEqual([led.id]);
    expect(leads.songs[0].your_confidence).toBe("lead");
    expect((await call(client, "search_songs", { repertoire: "support" })).songs.map((s: { song_id: string }) => s.song_id)).toEqual([supported.id]);
    expect((await call(client, "search_songs", { repertoire: "mine" })).total_count).toBe(2);
    expect((await call(client, "search_songs", { repertoire: "not_mine", limit: 1 })).total_count).toBe(songCount! - 2);

    const byTitle = await call(client, "search_songs", { query: led.title, limit: 5 });
    expect(byTitle.songs[0].title).toBe(led.title);
    expect((await call(client, "search_songs", { query: led.title, repertoire: "not_mine" })).songs.map((s: { song_id: string }) => s.song_id)).not.toContain(led.id);

    const unknown = await call(client, "search_songs", { genres: ["No Such Genre Anywhere"] });
    expect(unknown).toMatchObject({ total_count: 0, songs: [], unknown_filter_values: { genres: ["No Such Genre Anywhere"] } });

    const { songs: dated } = await call(client, "search_songs", { year_from: 1900, year_to: 1999, limit: 50 });
    expect(dated.every((s: { year: number | null; year_to?: number }) => s.year != null && s.year <= 1999 && (s.year_to ?? s.year) >= 1900)).toBe(true);

    expect((await client.callTool({ name: "search_songs", arguments: { limit: 51 } })).isError).toBe(true);
  } finally {
    await client.close();
  }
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
