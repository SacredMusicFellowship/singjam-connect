import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { E2E_PASSWORD } from "../constants";
import { buildScenario } from "../scenario";
import { anonClient, serviceClient, signedInClient } from "./localSupabase";

// Song search index and change log (migration 321, ENG-284 D2).

const { refs } = buildScenario();
const { admin, member, editor } = refs.members;
const run = randomUUID().slice(0, 8);
const submitter = admin.profile.username;

let db: SupabaseClient;
const added: string[] = [];

const sorted = (a: string[] | null) => [...(a ?? [])].sort();

// Other test files write the catalogue at the same time, so a comparison read in two
// requests can straddle one of their writes. Re-read before failing: a stale index stays
// wrong on every read, a race doesn't.
async function eventually(check: () => Promise<void>, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      return await check();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 300));
    }
  }
}

async function indexRow(songId: string) {
  const { data, error } = await db
    .from("song_search_index")
    .select("*")
    .eq("song_id", songId)
    .maybeSingle();
  expect(error).toBeNull();
  return data;
}

async function lastChangeId(): Promise<number> {
  const { data } = await db
    .from("catalogue_changes")
    .select("id")
    .order("id", { ascending: false })
    .limit(1);
  return data?.[0]?.id ?? 0;
}

async function changesSince(id: number) {
  const { data, error } = await db
    .from("catalogue_changes")
    .select("song_ids, source")
    .gt("id", id)
    .order("id");
  expect(error).toBeNull();
  return data ?? [];
}

async function addSong(title: string) {
  const { data, error } = await db.rpc("add_song", {
    payload: {
      id: randomUUID(),
      submitter,
      title,
      first_line: "Lift every voice",
      composers: [`Index Writer ${run}`],
      recordings: [{ artist: `Index Band ${run}`, year: 1987 }],
      tags: [
        { type: "genre", name: "Alternative Rock" },
        { type: "language", name: "German" },
      ],
    },
  });
  expect(error).toBeNull();
  added.push(data as string);
  return data as string;
}

beforeAll(() => {
  db = serviceClient();
});

// Other RLS files run at the same time and rely on the scenario's members staying as they
// are, so repertoire changes use a member of this file's own.
const throwaways: string[] = [];
async function throwawayMember(name: string) {
  const email = `index-${name}-${run}@example.test`;
  const { data, error } = await db.auth.admin.createUser({ email, password: E2E_PASSWORD, email_confirm: true });
  expect(error).toBeNull();
  throwaways.push(data.user!.id);
  return { id: data.user!.id, client: await signedInClient(email) };
}

afterAll(async () => {
  for (const id of throwaways) await db.auth.admin.deleteUser(id);
  if (added.length) await db.from("songs").delete().in("id", added);
  await db.from("artists").delete().like("name", `%${run}%`);
  await db.from("people").delete().like("name", `%${run}%`);
});

describe("song_search_index (migration 321)", () => {
  it("matches the current helpers for every song", async () => {
    await eventually(async () => {
      const [
        { data: index },
        { data: tags },
        { data: years },
        { data: songs },
        { data: repertoire },
      ] = await Promise.all([
        db
          .from("song_search_index")
          .select(
            "song_id, title, genres, languages, themes, cultures, forms, occasions, communities, span, popularity",
          ),
        db.rpc("song_tag_arrays"),
        db.rpc("song_years"),
        db.from("songs").select("id, title"),
        db.from("user_songs").select("song_id"),
      ]);
      expect(index!.length).toBe(songs!.length);
      const tagsBy = new Map((tags as any[]).map((t) => [t.song_id, t]));
      const yearsBy = new Map((years as any[]).map((y) => [y.song_id, y.span]));
      const known = new Map<string, number>();
      for (const r of repertoire ?? [])
        known.set(r.song_id, (known.get(r.song_id) ?? 0) + 1);
      for (const row of index as any[]) {
        const t = tagsBy.get(row.song_id);
        for (const k of [
          "genres",
          "languages",
          "themes",
          "cultures",
          "forms",
          "occasions",
          "communities",
        ]) {
          expect(row[k], `${k} of ${row.title}`).toEqual(t[k]);
        }
        expect(row.span, `span of ${row.title}`).toEqual(
          yearsBy.get(row.song_id) ?? null,
        );
        expect(row.popularity, `popularity of ${row.title}`).toBe(
          known.get(row.song_id) ?? 0,
        );
      }
    });
  });

  it("holds every tag a song belongs to, as tag_song_pairs counts them", async () => {
    await eventually(async () => {
      const { data: pairs } = await db.rpc("tag_song_pairs");
      const bySong = new Map<string, string[]>();
      for (const p of pairs as any[])
        bySong.set(p.song_id, [...(bySong.get(p.song_id) ?? []), p.tag_id]);
      const { data: index } = await db
        .from("song_search_index")
        .select("song_id, tag_ids");
      for (const row of index as any[])
        expect(sorted(row.tag_ids)).toEqual(
          sorted(bySong.get(row.song_id) ?? []),
        );
    });
  });

  it("rebuilds the whole catalogue on request and logs it as every song", async () => {
    // Its speed is measured outside this parallel suite (76–140 ms on the production copy):
    // a wall-clock limit here would fail on a busy runner.
    const before = await lastChangeId();
    const { error } = await db.rpc("mark_catalogue_changed", { p_song_ids: null, p_source: `test ${run}` });
    expect(error).toBeNull();
    expect((await changesSince(before)).some((c) => c.song_ids === null && c.source === `test ${run}`)).toBe(true);
  });
});

describe("catalogue changes are recorded on every write path", () => {
  it("add_song adds the song's row and logs it", async () => {
    const before = await lastChangeId();
    const id = await addSong(`Index Song ${run} A`);
    const row = await indexRow(id);
    expect(row).toMatchObject({
      title: `Index Song ${run} A`,
      genres: ["Alternative Rock"],
      languages: ["German"],
    });
    expect(row!.search_text).toContain(`index writer ${run}`);
    const logged = (await changesSince(before)).filter((c) =>
      c.song_ids?.includes(id),
    );
    expect(logged.length).toBeGreaterThan(0);
  });

  it("update_song rebuilds the row and logs it", async () => {
    const id = await addSong(`Index Song ${run} B`);
    const before = await lastChangeId();
    const { error } = await db.rpc("update_song", {
      payload: {
        song_id: id,
        submitter,
        title: `Index Song ${run} B2`,
        vibe: "Ballad",
      },
    });
    expect(error).toBeNull();
    expect(await indexRow(id)).toMatchObject({
      title: `Index Song ${run} B2`,
      vibe: "Ballad",
    });
    expect(
      (await changesSince(before)).some((c) => c.song_ids?.includes(id)),
    ).toBe(true);
  });

  it("add_recording and update_recording rebuild the row and log it", async () => {
    const id = await addSong(`Index Song ${run} C`);
    let before = await lastChangeId();
    const cover = `Index Cover ${run}`;
    expect(
      (
        await db.rpc("add_recording", {
          payload: { song_id: id, submitter, artist: cover, year: 1950 },
        })
      ).error,
    ).toBeNull();
    let row = await indexRow(id);
    expect(row!.search_text).toContain(cover.toLowerCase());
    expect(row!.span).toBe("[1950,1951)");
    expect(
      (await changesSince(before)).some((c) => c.song_ids?.includes(id)),
    ).toBe(true);

    before = await lastChangeId();
    expect(
      (
        await db.rpc("update_recording", {
          payload: { song_id: id, submitter, artist: cover, year: 1940 },
        })
      ).error,
    ).toBeNull();
    row = await indexRow(id);
    expect(row!.span).toBe("[1940,1941)");
    expect(
      (await changesSince(before)).some((c) => c.song_ids?.includes(id)),
    ).toBe(true);
  });

  it("an editor's direct table write rebuilds the row and logs it", async () => {
    const id = await addSong(`Index Song ${run} D`);
    const before = await lastChangeId();
    const asEditor = await signedInClient(editor.auth.email);
    const { error } = await asEditor
      .from("song_alternate_titles")
      .insert({ song_id: id, title: `Hidden Name ${run}` });
    expect(error).toBeNull();
    expect((await indexRow(id))!.search_text).toContain(`hidden name ${run}`);
    expect(
      (await changesSince(before)).some(
        (c) => c.song_ids?.includes(id) && c.source === "song_alternate_titles",
      ),
    ).toBe(true);
  });

  it("a bookkeeping-only or unchanged write logs nothing", async () => {
    const id = await addSong(`Index Song ${run} H`);
    const before = await lastChangeId();
    expect((await db.from("songs").update({ enrichment_started_at: new Date().toISOString(), chord_chart_pending: true }).eq("id", id)).error).toBeNull();
    expect((await db.from("songs").update({ title: `Index Song ${run} H` }).eq("id", id)).error).toBeNull();
    expect((await changesSince(before)).filter((c) => c.song_ids?.includes(id))).toEqual([]);
    expect((await db.from("songs").update({ first_line: "A changed first line" }).eq("id", id)).error).toBeNull();
    expect((await changesSince(before)).some((c) => c.song_ids?.includes(id) && c.source === "songs")).toBe(true);
  });

  it("a deleted song leaves the index", async () => {
    const id = await addSong(`Index Song ${run} E`);
    await db.from("songs").delete().eq("id", id);
    expect(await indexRow(id)).toBeNull();
  });

  it("a member adding or removing a song changes its popularity", async () => {
    const id = await addSong(`Index Song ${run} F`);
    const { id: memberId, client: asMember } = await throwawayMember("a");
    expect(
      (
        await asMember
          .from("user_songs")
          .insert({
            user_id: memberId,
            song_id: id,
            confidence: "lead",
          })
      ).error,
    ).toBeNull();
    expect((await indexRow(id))!.popularity).toBe(1);
    expect(
      (
        await asMember
          .from("user_songs")
          .delete()
          .eq("song_id", id)
          .eq("user_id", memberId)
      ).error,
    ).toBeNull();
    expect((await indexRow(id))!.popularity).toBe(0);
  });
  it("two members adding the same song at once both count", async () => {
    const id = await addSong(`Index Song ${run} G`);
    const members = await Promise.all(["b", "c", "d", "e"].map((n) => throwawayMember(n)));
    const results = await Promise.all(
      members.map(({ id: userId, client }) =>
        client.from("user_songs").insert({ user_id: userId, song_id: id, confidence: "lead" }),
      ),
    );
    for (const r of results) expect(r.error).toBeNull();
    expect((await indexRow(id))!.popularity).toBe(4);
  });
});

describe("who can reach the index", () => {
  it("visitors and members read no index rows or changes", async () => {
    for (const client of [
      anonClient(),
      await signedInClient(member.auth.email),
    ]) {
      const index = await client
        .from("song_search_index")
        .select("song_id")
        .limit(1);
      expect(index.data ?? []).toEqual([]);
      const changes = await client
        .from("catalogue_changes")
        .select("id")
        .limit(1);
      expect(changes.data ?? []).toEqual([]);
    }
  });

  it("only service_role can call mark_catalogue_changed or write the index", async () => {
    const asMember = await signedInClient(member.auth.email);
    for (const client of [anonClient(), asMember]) {
      expect(
        (
          await client.rpc("mark_catalogue_changed", {
            p_song_ids: null,
            p_source: "test",
          })
        ).error,
      ).not.toBeNull();
      expect(
        (await client.rpc("refresh_song_search_index", { p_song_ids: null }))
          .error,
      ).not.toBeNull();
    }
    const { error } = await asMember
      .from("song_search_index")
      .insert({ song_id: randomUUID(), title: "x" });
    expect(error).not.toBeNull();
  });
});
