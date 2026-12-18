import { fetchAllRows } from "./fetchAllRows";
import { browsePath } from "./browsePaths";
import { capitalizeFirst, formatSourceRef, type SourceRef } from "./scripture";

// Prayers and parts of services (migration 297): the Kaddish, the Magnificat,
// Kabbalat Shabbat. Each sits under a group ("Prayer services", "Mass") as a
// chapter sits in its book, and a liturgy source on a song or a text points at one.
export type Prayer = {
  id: string; slug: string; name: string; aliases: string[];
  tradition: "jewish" | "christian"; parent_id: string | null; sort: number; notes: string | null;
};

export const PRAYER_COLUMNS = "id, slug, name, aliases, tradition, parent_id, sort, notes";
export const TRADITION_LABEL: Record<Prayer["tradition"], string> = { jewish: "Jewish liturgy", christian: "Christian liturgy" };

type PrayerSource = { prayer_id: string; relation: string | null };
type SongSource = PrayerSource & { song_id: string };
type TextSource = PrayerSource & { text_id: string };

export async function loadPrayers(db: any): Promise<Prayer[]> {
  const rows = await fetchAllRows<Prayer>((f: number, t: number) => db.from("prayers").select(PRAYER_COLUMNS).order("sort").order("id").range(f, t));
  return rows;
}

// A prayer and every prayer under it.
export function prayerFamily(prayers: Prayer[], id: string): Set<string> {
  const out = new Set([id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const p of prayers) if (p.parent_id && out.has(p.parent_id) && !out.has(p.id)) { out.add(p.id); grew = true; }
  }
  return out;
}

// Prayers in tree order (each under its group), with how deep each sits.
export function prayerTree(prayers: Prayer[], tradition: Prayer["tradition"]): { prayer: Prayer; depth: number }[] {
  const out: { prayer: Prayer; depth: number }[] = [];
  const byOrder = (a: Prayer, b: Prayer) => a.sort - b.sort || a.name.localeCompare(b.name);
  const walk = (parent: string | null, depth: number) => {
    for (const p of prayers.filter((x) => x.tradition === tradition && x.parent_id === parent).sort(byOrder)) {
      out.push({ prayer: p, depth });
      walk(p.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

// Each song that sets a prayer, with the prayer and how its words use it: the
// song's own sources, or the sources of the text it sets.
async function prayerSongs(db: any, prayerIds: string[]): Promise<{ song_id: string; prayer_id: string; relation: string | null }[]> {
  if (!prayerIds.length) return [];
  const [own, fromTexts] = await Promise.all([
    fetchAllRows<SongSource>((f: number, t: number) => db.from("song_sources").select("id, song_id, prayer_id, relation").in("prayer_id", prayerIds).order("id").range(f, t)),
    fetchAllRows<TextSource>((f: number, t: number) => db.from("text_sources").select("id, text_id, prayer_id, relation").in("prayer_id", prayerIds).order("id").range(f, t)),
  ]);
  const textIds = [...new Set(fromTexts.map((r) => r.text_id))];
  const songs = textIds.length
    ? await fetchAllRows<{ id: string; text_id: string }>((f: number, t: number) => db.from("songs").select("id, text_id").in("text_id", textIds).order("id").range(f, t))
    : [];
  return [
    ...own.map((r) => ({ song_id: r.song_id, prayer_id: r.prayer_id, relation: r.relation })),
    ...fromTexts.flatMap((r) => songs.filter((s) => s.text_id === r.text_id).map((s) => ({ song_id: s.id, prayer_id: r.prayer_id, relation: r.relation }))),
  ];
}

// A prayer's page: the songs that sing it or a prayer under it. A song that's
// after the prayer, or sets a prayer under a group's page, says which ("After
// the Magnificat", "Kabbalat Shabbat").
export async function loadPrayerPage(db: any, slug: string) {
  const prayers = await loadPrayers(db);
  const prayer = prayers.find((p) => p.slug === slug);
  if (!prayer) return null;
  const family = prayerFamily(prayers, prayer.id);
  const links = await prayerSongs(db, [...family]);
  const byId = new Map(prayers.map((p) => [p.id, p]));
  const songIds = [...new Set(links.map((l) => l.song_id))].sort();
  const roles = new Map<string, string>();
  for (const id of songIds) {
    const mine = links.filter((l) => l.song_id === id);
    const quoted = mine.find((l) => l.prayer_id === prayer.id && (l.relation ?? "quoted") === "quoted");
    if (quoted) continue;
    const l = mine[0];
    const p = byId.get(l.prayer_id)!;
    roles.set(id, capitalizeFirst(formatSourceRef({ book: null, chapter_start: null, verse_start: null, relation: l.relation, prayers: { name: p.name, slug: p.slug } } as SourceRef)));
  }
  const chip = (p: Prayer) => ({ name: p.name, slug: p.slug, type: "prayer" as const });
  const parent = prayer.parent_id ? byId.get(prayer.parent_id) : null;
  return {
    prayer, songIds, roles,
    parents: parent ? [chip(parent)] : [],
    children: prayers.filter((p) => p.parent_id === prayer.id).map(chip),
  };
}

export type PrayerChip = { href: string; label: string; count: number };
export type PrayerIndexGroup = { title: string; groups: { chip: PrayerChip; prayers: PrayerChip[] }[] };

// The /prayers index: each tradition's groups with the prayers under them, and
// how many songs set each. Only prayers songs set are listed.
export async function loadPrayerIndex(db: any): Promise<PrayerIndexGroup[]> {
  const prayers = await loadPrayers(db);
  const links = await prayerSongs(db, prayers.map((p) => p.id));
  const count = (p: Prayer) => {
    const family = prayerFamily(prayers, p.id);
    return new Set(links.filter((l) => family.has(l.prayer_id)).map((l) => l.song_id)).size;
  };
  const chip = (p: Prayer): PrayerChip => ({ href: browsePath("prayer", p.slug), label: p.name, count: count(p) });
  return (["jewish", "christian"] as const).map((tradition) => ({
    title: TRADITION_LABEL[tradition],
    groups: prayers.filter((p) => p.tradition === tradition && !p.parent_id)
      .map((g) => ({ chip: chip(g), prayers: prayers.filter((p) => p.parent_id === g.id).map(chip).filter((c) => c.count > 0) }))
      .filter((g) => g.chip.count > 0),
  })).filter((t) => t.groups.length > 0);
}
