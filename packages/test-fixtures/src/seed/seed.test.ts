import fs from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { normalizeSearch } from "@singjam/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { E2E_PASSWORD } from "../constants";
import { buildScenario } from "../scenario";
import { MIGRATIONS_DIR, SEED_DIR } from "./paths";
import { createMigratedDatabase } from "./pglite";
import { scenarioToSql } from "./scenarioToSql";

const { scenario, refs } = buildScenario();
const files = scenarioToSql(scenario);

describe("committed seed files", () => {
  it("match the generator (run npm run seed:write -w @singjam/test-fixtures)", () => {
    const committed = fs.readdirSync(SEED_DIR).filter((f) => f.endsWith(".sql")).sort();
    expect(committed).toEqual(files.map((f) => f.name));
    for (const file of files) expect(fs.readFileSync(path.join(SEED_DIR, file.name), "utf8")).toBe(file.sql);
  });
});

describe("seed against the migrated schema", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createMigratedDatabase(MIGRATIONS_DIR);
    for (const file of files) await db.exec(file.sql);
  }, 180_000);

  afterAll(() => db?.close());

  const count = async (table: string) => (await db.query<{ n: number }>(`select count(*)::int n from ${table}`)).rows[0].n;

  it("loads every row", async () => {
    const expected: [string, number][] = [
      ["auth.users", scenario.authUsers.length],
      ["auth.identities", scenario.authUsers.length],
      ["public.profiles", scenario.profiles.length],
      ["public.songs", scenario.songs.length],
      ["public.song_composers", scenario.songComposers.length],
      ["public.song_lyricists", scenario.songLyricists.length],
      ["public.song_sources", scenario.songSources.length],
      ["public.song_tags", scenario.songTags.length],
      ["public.user_songs", scenario.userSongs.length],
      ["public.jams", scenario.jams.length],
      ["public.jam_tags", scenario.jamTags.length],
      ["public.jam_rsvps", scenario.jamRsvps.length],
      ["public.jam_invites", scenario.jamInvites.length],
      ["public.sets", scenario.sets.length],
      ["public.set_songs", scenario.setSongs.length],
      ["public.set_collaborators", scenario.setCollaborators.length],
      ["public.ticket_types", scenario.ticketTypes.length],
      ["public.ticket_orders", scenario.ticketOrders.length],
      ["public.tickets", scenario.tickets.length],
      ["public.event_attendance", scenario.eventAttendance.length],
      ["public.notifications", scenario.notifications.length],
    ];
    for (const [table, n] of expected) expect([table, await count(table)]).toEqual([table, n]);
  });

  it("gives every song the slug the fixtures predict, so tests can link to it", async () => {
    const { rows } = await db.query<{ id: string; slug: string }>("select id, slug from public.songs");
    const stored = new Map(rows.map((r) => [r.id, r.slug]));
    for (const song of scenario.songs) expect(stored.get(song.id)).toBe(song.slug);
  });

  it("spells the Turkish dotless ı as i in slugs (migration 258)", async () => {
    const { rows } = await db.query<{ slug: string }>(`select public.tag_slug('Niyazi Mısri') as slug`);
    expect(rows[0].slug).toBe("niyazi-misri");
  });

  it("tags every song and jam with tags from the vocabulary", async () => {
    const songs = await db.query<{ n: number }>("select count(distinct song_id)::int n from public.song_tags");
    expect(songs.rows[0].n).toBe(scenario.songs.length);
    const jams = await db.query<{ n: number }>("select count(distinct jam_id)::int n from public.jam_tags");
    expect(jams.rows[0].n).toBe(new Set(scenario.jamTags.map((t) => t.jam_id)).size);
  });

  it("fills in the profiles created by the signup trigger", async () => {
    const { rows } = await db.query<{ username: string; can_host_official: boolean }>(
      "select username, can_host_official from public.profiles where id = $1",
      [refs.members.host.profile.id],
    );
    expect(rows[0]).toEqual({ username: refs.members.host.profile.username, can_host_official: true });
  });

  it("anchors times to now(), keeping upcoming jams upcoming", async () => {
    const { rows } = await db.query<{ upcoming: boolean }>("select starts_at > now() upcoming from public.jams where id = $1", [refs.jams.officialNext.id]);
    expect(rows[0].upcoming).toBe(true);
  });

  it("stores passwords hashed, and they verify", async () => {
    const { rows } = await db.query<{ ok: boolean; hashed: boolean }>(
      "select encrypted_password = extensions.crypt($1, encrypted_password) ok, encrypted_password <> $1 hashed from auth.users where id = $2",
      [E2E_PASSWORD, refs.members.member.auth.id],
    );
    expect(rows[0]).toEqual({ ok: true, hashed: true });
  });
  it("normalizes search text in SQL exactly as core normalizeSearch does", async () => {
    const samples = ["It's O'Brien!", "שָׁלוֹם עֲלֵיכֶם", "״אדון עולם״ — יִגְדַּל", "أَهْلاً وسهلاً", "طـــلع البدر علينا؟", "Café, “Olé”!", "ﬁne ﭏ", "!!! — …"];
    for (const s of samples) {
      const { rows } = await db.query<{ n: string }>("select public.search_normalize($1) n", [s]);
      expect([s, rows[0].n]).toEqual([s, normalizeSearch(s)]);
    }
  });

  it("finds a Hebrew title from an unpointed query and doesn't match every song", async () => {
    await db.exec("begin");
    try {
      await db.query("insert into public.songs (title) values ($1)", ["שָׁלוֹם עֲלֵיכֶם"]);
      const hits = async (q: string) => (await db.query<{ title: string }>("select title from public.search_songs($1, 100)", [q])).rows.map((r) => r.title);
      expect(await hits("שלום")).toEqual(["שָׁלוֹם עֲלֵיכֶם"]);
      expect(await hits("نور")).toEqual([]);
      expect(await hits("!!!")).toEqual([]);
    } finally {
      await db.exec("rollback");
    }
  });
});
