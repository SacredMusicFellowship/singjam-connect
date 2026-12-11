import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

const { refs } = buildScenario();
const { admin, member } = refs.members;
const run = randomUUID().slice(0, 8);
const title = `Add Song Test ${run}`;
const artist = `Add Song Band ${run}`;
const writer = `Add Song Writer ${run}`;

let db: SupabaseClient;
const added: string[] = [];

function payload(overrides: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    submitter: admin.profile.username,
    title,
    first_line: "First line here",
    hook: "The hook line",
    composers: [writer],
    lyricists: [writer, "Traditional"],
    recordings: [{ artist, year: 1997, youtube_url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" }],
    alternate_titles: [`Other Name ${run}`],
    chord_chart_url: "https://tabs.ultimate-guitar.com/tab/test/add-song-chords-1",
    tags: [
      { type: "genre", name: "Alternative Rock" },
      { type: "language", name: "German" },
      { type: "culture", name: "American" },
      { type: "theme", name: "Romance" },
    ],
    ...overrides,
  };
}

async function addSong(p: Record<string, unknown>) {
  const { data, error } = await db.rpc("add_song", { payload: p });
  if (!error) added.push(data as string);
  return { id: data as string | null, error };
}

async function songCount(id: string) {
  const { count } = await db.from("songs").select("id", { count: "exact", head: true }).eq("id", id);
  return count;
}

beforeAll(() => {
  db = serviceClient();
});

afterAll(async () => {
  if (added.length) await db.from("songs").delete().in("id", added);
  await db.from("artists").delete().like("name", `%${run}%`);
  await db.from("people").delete().like("name", `%${run}%`);
});

describe("assistant_guide (migration 284)", () => {
  it("returns the add-song guide word for word to anyone", async () => {
    const { data, error } = await anonClient().rpc("assistant_guide", { p_slug: "adding-songs" });
    expect(error).toBeNull();
    expect(data).toMatch(/^# Adding a song to SingJam through Supabase/);
    expect(data).toContain("select public.assistant_guide('adding-songs');");
  });

  it("can't be changed by a member", async () => {
    const asMember = await signedInClient(member.auth.email);
    await asMember.from("assistant_guides").update({ body: "changed" }).eq("slug", "adding-songs");
    const { data } = await anonClient().rpc("assistant_guide", { p_slug: "adding-songs" });
    expect(data).not.toBe("changed");
  });
});

describe("add_song (migration 284)", () => {
  it("adds the song with its recordings, credits, tags, alternate titles and an approved chart", async () => {
    const p = payload();
    const { id, error } = await addSong(p);
    expect(error).toBeNull();
    expect(id).toBe(p.id);

    const { data: song } = await db
      .from("songs")
      .select("title, slug, display_artist, first_line, hook, submitted_by, chord_chart_url, chord_chart_pending, song_alternate_titles(title), song_recording_artists(position, year, artists(name)), song_composers(people(name)), song_lyricists(people(name)), song_tags(context, tags(type, name))")
      .eq("id", id!)
      .single();
    expect(song).toMatchObject({ title, display_artist: artist, first_line: "First line here", hook: "The hook line", submitted_by: admin.profile.id, chord_chart_pending: false });
    expect(song!.slug).toContain("add-song-test");
    expect(song!.song_alternate_titles).toEqual([{ title: `Other Name ${run}` }]);
    expect(song!.song_recording_artists).toEqual([{ position: 0, year: 1997, artists: { name: artist } }]);
    expect(song!.song_composers.map((c: any) => c.people.name)).toEqual([writer]);
    expect(song!.song_lyricists.map((c: any) => c.people.name).sort()).toEqual(["Traditional", writer].sort());
    expect(song!.song_tags.map((t: any) => `${t.tags.type}:${t.tags.name}`).sort()).toEqual(
      ["culture:American", "genre:Alternative Rock", "language:German", "theme:Romance"],
    );
    const { data: charts } = await db.from("chord_chart_submissions").select("status, submitted_by, reviewed_by").eq("song_id", id!);
    expect(charts).toEqual([{ status: "approved", submitted_by: admin.profile.id, reviewed_by: admin.profile.id }]);
  });

  it("returns the same id and changes nothing when a call that saved is retried", async () => {
    const p = payload({ different_song: true, recordings: [{ artist: `${artist} Retry` }] });
    const first = await addSong(p);
    expect(first.error).toBeNull();
    const again = await addSong(p);
    expect(again.error).toBeNull();
    expect(again.id).toBe(first.id);
    const { count } = await db.from("song_recording_artists").select("song_id", { count: "exact", head: true }).eq("song_id", first.id!);
    expect(count).toBe(1);
  });

  it("refuses a different title under an id that's already used", async () => {
    const p = payload({ different_song: true, recordings: [{ artist: `${artist} Reuse` }] });
    await addSong(p);
    const { error } = await addSong({ ...p, title: `${title} Other` });
    expect(error?.message).toContain("already exists");
  });

  it("refuses a second song with the same title unless it's marked as a different song", async () => {
    const p = payload();
    const { error } = await addSong(p);
    expect(error?.message).toContain("already in the catalogue");
    expect(await songCount(p.id)).toBe(0);
  });

  it("adds a different song with the same title, and each id reads back its own song", async () => {
    const p = payload({ different_song: true, recordings: [{ artist: `${artist} Two` }] });
    const { id, error } = await addSong(p);
    expect(error).toBeNull();
    const { data: sameTitle } = await db.from("songs").select("id, display_artist").eq("title", title);
    expect(sameTitle!.length).toBeGreaterThanOrEqual(2);
    const { data: own } = await db.from("songs").select("display_artist").eq("id", id!).single();
    expect(own!.display_artist).toBe(`${artist} Two`);
  });

  it.each([
    ["no language tag", { tags: [{ type: "genre", name: "Alternative Rock" }] }, "needs a language tag"],
    ["no genre", { tags: [{ type: "language", name: "German" }] }, "needs a genre"],
    ["a tag beside its parent", { tags: [{ type: "genre", name: "Alternative Rock" }, { type: "language", name: "German" }, { type: "theme", name: "Romance" }, { type: "theme", name: "Love" }] }, "together with its parent"],
    ["more than 3 tags of a type", { tags: [{ type: "genre", name: "Alternative Rock" }, { type: "genre", name: "Folk" }, { type: "genre", name: "Jazz" }, { type: "genre", name: "Blues" }, { type: "language", name: "German" }] }, "At most 3 tags"],
    ["a tag that doesn't exist", { tags: [{ type: "genre", name: "Not A Genre" }] }, "There is no genre tag"],
    ["more than 4 recordings", { recordings: [1, 2, 3, 4, 5].map((n) => ({ artist: `${artist} ${n}` })) }, "At most 4 recordings"],
    ["a key it doesn't know", { lyrics: "la la" }, 'Unknown key "lyrics"'],
    ["a chart that isn't on Ultimate Guitar", { chord_chart_url: "https://example.com/chords" }, "Ultimate Guitar"],
    ["a submitter who isn't an admin", { submitter: member.profile.username }, "username of an admin"],
  ])("refuses %s and saves nothing", async (_label, overrides, message) => {
    const p = payload({ different_song: true, title: `${title} Refused`, ...overrides });
    const { error } = await addSong(p);
    expect(error?.message).toContain(message);
    expect(await songCount(p.id as string)).toBe(0);
    const { count } = await db.from("artists").select("id", { count: "exact", head: true }).like("name", `${artist} %`).like("name", "% 5");
    expect(count).toBe(0);
  });

  it("can't be run by a visitor or a signed-in member", async () => {
    const asMember = await signedInClient(member.auth.email);
    for (const client of [anonClient(), asMember]) {
      const p = payload({ different_song: true, title: `${title} Member` });
      const { error } = await client.rpc("add_song", { payload: p });
      expect(error?.message).toMatch(/permission denied/i);
      expect(await songCount(p.id as string)).toBe(0);
    }
  });
});

describe("add_recording (migration 284)", () => {
  let songId: string;

  beforeAll(async () => {
    const { id, error } = await addSong(payload({ different_song: true, title: `${title} Covers`, recordings: [{ artist: `${artist} Original` }] }));
    if (error) throw error;
    songId = id!;
  });

  const addRecording = (p: Record<string, unknown>) =>
    db.rpc("add_recording", { payload: { song_id: songId, submitter: admin.profile.username, ...p } });

  async function recordings() {
    const { data } = await db.from("song_recording_artists").select("position, year, artists(name)").eq("song_id", songId).order("position");
    return (data ?? []).map((r: any) => `${r.position}:${r.artists.name}:${r.year ?? ""}`);
  }

  it("adds a cover after the song's recordings, keeping the best-known one first", async () => {
    const { data, error } = await addRecording({ artist: `${artist} Cover`, year: 2002 });
    expect(error).toBeNull();
    expect(data).toEqual({ position: 1, added: true });
    expect(await recordings()).toEqual([`0:${artist} Original:`, `1:${artist} Cover:2002`]);
    const { data: song } = await db.from("songs").select("display_artist").eq("id", songId).single();
    expect(song!.display_artist).toBe(`${artist} Original`);
  });

  it("doesn't add the same artist twice, so a retry is safe", async () => {
    const { data, error } = await addRecording({ artist: `${artist} cover`, year: 2002 });
    expect(error).toBeNull();
    expect(data).toEqual({ position: 1, added: false });
    expect(await recordings()).toHaveLength(2);
  });

  it("refuses a fifth recording", async () => {
    for (const n of [3, 4]) expect((await addRecording({ artist: `${artist} Cover ${n}` })).error).toBeNull();
    const { error } = await addRecording({ artist: `${artist} Cover 5` });
    expect(error?.message).toContain("already has 4 recordings");
    expect(await recordings()).toHaveLength(4);
    const { count } = await db.from("artists").select("id", { count: "exact", head: true }).eq("name", `${artist} Cover 5`);
    expect(count).toBe(0);
  });

  it.each([
    ["a song that doesn't exist", { song_id: randomUUID() }, "No song with id"],
    ["a submitter who isn't an admin", { submitter: member.profile.username }, "username of an admin"],
    ["a key it doesn't know", { label: "x" }, 'Unknown key "label"'],
    ["no artist", { artist: " " }, "artist is required"],
  ])("refuses %s", async (_label, overrides, message) => {
    const { error } = await addRecording({ artist: `${artist} Refused`, ...overrides });
    expect(error?.message).toContain(message);
  });

  it("gives a song added without a recording its artist line from its first one", async () => {
    const { id } = await addSong(payload({ different_song: true, title: `${title} Unrecorded`, recordings: [] }));
    const { data } = await db.rpc("add_recording", { payload: { song_id: id, submitter: admin.profile.username, artist: `${artist} First` } });
    expect(data).toEqual({ position: 0, added: true });
    const { data: song } = await db.from("songs").select("display_artist").eq("id", id!).single();
    expect(song!.display_artist).toBe(`${artist} First`);
  });

  it("can't be run by a visitor or a signed-in member", async () => {
    const asMember = await signedInClient(member.auth.email);
    for (const client of [anonClient(), asMember]) {
      const { error } = await client.rpc("add_recording", { payload: { song_id: songId, submitter: admin.profile.username, artist: `${artist} Sneaky` } });
      expect(error?.message).toMatch(/permission denied/i);
    }
    expect(await recordings()).toHaveLength(4);
  });
});
