import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

const { refs } = buildScenario();
const { admin, member } = refs.members;
const run = randomUUID().slice(0, 8);
const title = `Update Song Test ${run}`;
const artist = `Update Song Band ${run}`;
const cover = `Update Song Cover ${run}`;
const writer = `Update Song Writer ${run}`;
const submitter = admin.profile.username;

let db: SupabaseClient;
let songId: string;
const added: string[] = [];

async function freshSong() {
  const { data, error } = await db.rpc("add_song", {
    payload: {
      id: randomUUID(),
      submitter,
      title: `${title} ${added.length}`,
      first_line: "First line here",
      hook: "The hook line",
      notes: "Some notes.",
      notes_source: "ai",
      composers: [writer],
      recordings: [
        { artist, year: 1993 },
        { artist: cover, year: 2001, youtube_url: "https://www.youtube.com/watch?v=bbbbbbbbbbb" },
      ],
      alternate_titles: [`Other Name ${run}`],
      tags: [
        { type: "genre", name: "Alternative Rock" },
        { type: "language", name: "German" },
        { type: "theme", name: "Romance" },
      ],
    },
  });
  expect(error).toBeNull();
  added.push(data as string);
  return data as string;
}

function updateSong(p: Record<string, unknown>) {
  return db.rpc("update_song", { payload: { song_id: songId, submitter, ...p } });
}

function updateRecording(p: Record<string, unknown>) {
  return db.rpc("update_recording", { payload: { song_id: songId, submitter, ...p } });
}

async function song() {
  const { data } = await db.from("songs").select("*").eq("id", songId).single();
  return data!;
}

async function names(table: "song_composers" | "song_lyricists") {
  const { data } = await db.from(table).select("people(name)").eq("song_id", songId);
  return (data ?? []).map((r: any) => r.people.name).sort();
}

async function tags() {
  const { data } = await db.from("song_tags").select("context, tags(type, name)").eq("song_id", songId);
  return (data ?? []).map((r: any) => `${r.tags.type}:${r.tags.name}:${r.context}`).sort();
}

async function recordings() {
  const { data } = await db
    .from("song_recording_artists")
    .select("position, year, youtube_url, spotify_url, artists(name)")
    .eq("song_id", songId)
    .order("position");
  return (data ?? []).map((r: any) => ({ ...r, artist: r.artists.name, artists: undefined }));
}

beforeAll(() => {
  db = serviceClient();
});

beforeEach(async () => {
  songId = await freshSong();
});

afterAll(async () => {
  if (added.length) await db.from("songs").delete().in("id", added);
  await db.from("artists").delete().like("name", `%${run}%`);
  await db.from("people").delete().like("name", `%${run}%`);
});

describe("update_song (migration 285)", () => {
  it("sets keys that are there, clears explicit nulls, leaves the rest alone and returns old and new values", async () => {
    const before = await song();
    const { data, error } = await updateSong({ first_line: "  A better first line ", hook: null, year_written: 1991 });
    expect(error).toBeNull();
    expect(data).toEqual({
      song_id: songId,
      changes: {
        first_line: { old: "First line here", new: "A better first line" },
        hook: { old: "The hook line", new: null },
        year_written: { old: null, new: 1991 },
      },
    });
    const after = await song();
    expect(after).toMatchObject({ first_line: "A better first line", hook: null, year_written: 1991, notes: "Some notes.", notes_source: "ai" });
    expect(after.title).toBe(before.title);
    expect(new Date(after.updated_at).getTime()).toBeGreaterThan(new Date(before.updated_at).getTime());
  });

  it("returns no changes when the values are already what was sent", async () => {
    const { data } = await updateSong({ first_line: "First line here" });
    expect(data).toEqual({ song_id: songId, changes: {} });
  });

  it("keeps notes_source only when it's sent with changed notes", async () => {
    await updateSong({ notes: "Rewritten notes." });
    expect(await song()).toMatchObject({ notes: "Rewritten notes.", notes_source: null });
    await updateSong({ notes: "Wikipedia notes.", notes_source: "wikipedia" });
    expect(await song()).toMatchObject({ notes: "Wikipedia notes.", notes_source: "wikipedia" });
    await updateSong({ notes: "Same source again.", notes_source: "wikipedia" });
    expect(await song()).toMatchObject({ notes: "Same source again.", notes_source: "wikipedia" });
  });

  it("sets a chord chart as approved and takes one down with null", async () => {
    const url = "https://tabs.ultimate-guitar.com/tab/test/update-song-chords-1";
    expect((await updateSong({ chord_chart_url: url })).error).toBeNull();
    expect(await song()).toMatchObject({ chord_chart_url: url, chord_chart_pending: false });
    const { data: subs } = await db.from("chord_chart_submissions").select("url, status").eq("song_id", songId);
    expect(subs).toEqual([{ url, status: "approved" }]);
    await updateSong({ chord_chart_url: null });
    expect(await song()).toMatchObject({ chord_chart_url: null, chord_chart_pending: false });
  });

  it("settles reports on the old chart when the chart changes", async () => {
    const old = "https://tabs.ultimate-guitar.com/tab/test/reported-chords-1";
    const next = "https://tabs.ultimate-guitar.com/tab/test/better-chords-2";
    await updateSong({ chord_chart_url: old });
    await db.from("chord_chart_submissions").update({ status: "pending" }).eq("song_id", songId);
    await updateSong({ chord_chart_url: next });
    const { data: subs } = await db.from("chord_chart_submissions").select("url, status").eq("song_id", songId).order("url");
    expect(subs).toEqual([{ url: next, status: "approved" }, { url: old, status: "rejected" }]);
  });

  it("adds and removes credits and alternate titles without replacing the rest", async () => {
    const { data, error } = await updateSong({
      add_composers: [`Second Writer ${run}`],
      add_lyricists: [writer],
      remove_alternate_titles: [`other name ${run}`],
      add_alternate_titles: [`Better Name ${run}`],
    });
    expect(error).toBeNull();
    expect(data.changes).toEqual({
      composers: { added: [`Second Writer ${run}`], removed: [] },
      lyricists: { added: [writer], removed: [] },
      alternate_titles: { added: [`Better Name ${run}`], removed: [`Other Name ${run}`] },
    });
    expect(await names("song_composers")).toEqual([`Second Writer ${run}`, writer].sort());
    await updateSong({ remove_composers: [writer.toUpperCase()] });
    expect(await names("song_composers")).toEqual([`Second Writer ${run}`]);
  });

  it("swaps a tag in one call and checks the tag rules again", async () => {
    const { data, error } = await updateSong({
      remove_tags: [{ type: "theme", name: "Romance" }],
      add_tags: [{ type: "theme", name: "Heartbreak" }],
    });
    expect(error).toBeNull();
    expect(data.changes.tags).toEqual({
      added: [{ type: "theme", name: "Heartbreak", context: "general" }],
      removed: [{ type: "theme", name: "Romance" }],
    });
    expect(await tags()).toContain("theme:Heartbreak:general");
    expect(await tags()).not.toContain("theme:Romance:general");
  });

  it.each([
    ["removing the only genre", { remove_tags: [{ type: "genre", name: "Alternative Rock" }] }, "needs a genre"],
    ["removing the only language", { remove_tags: [{ type: "language", name: "German" }] }, "needs a language"],
    ["a tag beside its parent", { add_tags: [{ type: "genre", name: "Rock" }] }, "together with its parent"],
    [
      "a fourth tag of one type",
      { add_tags: ["Heartbreak", "Hope", "Joy"].map((name) => ({ type: "theme", name })) },
      "At most 3 tags",
    ],
    ["a tag that doesn't exist", { add_tags: [{ type: "theme", name: "Not A Tag" }] }, "no theme tag named"],
    ["removing a tag the song doesn't have", { remove_tags: [{ type: "theme", name: "Hope" }] }, "isn't on this song"],
    ["removing a composer the song doesn't have", { remove_composers: ["Nobody"] }, 'No composer named "Nobody"'],
    ["removing an alternate title the song doesn't have", { remove_alternate_titles: ["Nope"] }, "No alternate title"],
    ["clearing the title", { title: null }, "title can't be cleared"],
    ["a chart that isn't Ultimate Guitar", { chord_chart_url: "https://example.com/chords" }, "Ultimate Guitar link"],
    ["a Genius link that isn't Genius", { genius_url: "https://example.com/lyrics" }, "Genius link"],
    ["a submitter who isn't an admin", { submitter: member.profile.username }, "username of an admin"],
    ["a key it doesn't know", { display_artist: "x" }, 'Unknown key "display_artist"'],
    ["a song that doesn't exist", { song_id: randomUUID() }, "No song with id"],
  ])("refuses %s and saves nothing", async (_label, change, message) => {
    const { error } = await updateSong({ hook: "Should not save", ...change });
    expect(error?.message).toContain(message);
    expect((await song()).hook).toBe("The hook line");
    expect(await tags()).toEqual(["genre:Alternative Rock:general", "language:German:general", "theme:Romance:general"]);
  });

  it("can't be run by a visitor or a signed-in member", async () => {
    const asMember = await signedInClient(member.auth.email);
    for (const client of [anonClient(), asMember]) {
      const { error } = await client.rpc("update_song", { payload: { song_id: songId, submitter, hook: "Sneaky" } });
      expect(error?.message).toMatch(/permission denied/i);
    }
    expect((await song()).hook).toBe("The hook line");
  });
});

describe("update_recording (migration 285)", () => {
  it("sets a recording's links in the app's form and returns old and new values", async () => {
    const { data, error } = await updateRecording({
      artist: artist.toLowerCase(),
      spotify_url: "https://open.spotify.com/intl-de/track/1Ic9pKxGSJGM0LKeqf6lGe?si=abc123",
      youtube_url: "https://youtu.be/ccccccccccc?t=5",
    });
    expect(error).toBeNull();
    expect(data).toEqual({
      song_id: songId,
      artist,
      changes: {
        spotify_url: { old: null, new: "https://open.spotify.com/track/1Ic9pKxGSJGM0LKeqf6lGe" },
        youtube_url: { old: null, new: "https://www.youtube.com/watch?v=ccccccccccc" },
      },
    });
    const [first, second] = await recordings();
    expect(first).toMatchObject({ artist, year: 1993, spotify_url: "https://open.spotify.com/track/1Ic9pKxGSJGM0LKeqf6lGe" });
    expect(second).toMatchObject({ artist: cover, youtube_url: "https://www.youtube.com/watch?v=bbbbbbbbbbb" });
  });

  it("clears a field with null and leaves the others alone", async () => {
    const { data } = await updateRecording({ artist: cover, youtube_url: null });
    expect(data.changes).toEqual({ youtube_url: { old: "https://www.youtube.com/watch?v=bbbbbbbbbbb", new: null } });
    expect((await recordings())[1]).toMatchObject({ artist: cover, year: 2001, youtube_url: null });
  });

  it("moves a recording to the front and makes it the artist line", async () => {
    const { data, error } = await updateRecording({ artist: cover, make_primary: true });
    expect(error).toBeNull();
    expect(data.changes).toEqual({
      position: { old: 1, new: 0 },
      display_artist: { old: artist, new: cover },
    });
    expect((await recordings()).map((r) => [r.artist, r.position])).toEqual([
      [cover, 0],
      [artist, 1],
    ]);
    expect((await song()).display_artist).toBe(cover);
  });

  it.each([
    ["a recording the song doesn't have", { artist: "Someone Else" }, "no recording by"],
    ["a YouTube link that isn't a video", { artist, youtube_url: "https://www.youtube.com/@channel" }, "YouTube video link"],
    ["a Spotify link that isn't a track", { artist, spotify_url: "https://open.spotify.com/album/1Ic9pKxGSJGM0LKeqf6lGe" }, "Spotify track link"],
    ["make_primary false", { artist, make_primary: false }, "make_primary only takes true"],
    ["a submitter who isn't an admin", { artist, submitter: member.profile.username }, "username of an admin"],
    ["a key it doesn't know", { artist, position: 0 }, 'Unknown key "position"'],
    ["no artist", { artist: " " }, "artist is required"],
  ])("refuses %s and saves nothing", async (_label, change, message) => {
    const { error } = await updateRecording({ year: 1800, ...change });
    expect(error?.message).toContain(message);
    expect((await recordings()).map((r) => r.year)).toEqual([1993, 2001]);
  });

  it("can't be run by a visitor or a signed-in member", async () => {
    const asMember = await signedInClient(member.auth.email);
    for (const client of [anonClient(), asMember]) {
      const { error } = await client.rpc("update_recording", { payload: { song_id: songId, submitter, artist, year: 1800 } });
      expect(error?.message).toMatch(/permission denied/i);
    }
    expect((await recordings())[0].year).toBe(1993);
  });
});
