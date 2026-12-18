import { formatSourceRef, scriptureKey, songSourceRefs, type SourceRef } from "./scripture";
import { traditionalCredit, type CardCredit, type SongOrigin } from "./songSubtitle";
import { formatYear } from "./yearDisplay";
import { songTraditionTag, type SongTagRow } from "./songTags";

export type CreditPerson = { name: string; slug?: string | null };
export type CreditTextRef = { slug: string; year?: number | null; year_precision?: string | null; songs?: { count: number }[] | null; text_sources?: SourceRef[] | null } | null | undefined;
export type CreditTune = {
  name: string | null; slug: string; year?: number | null; year_precision?: string | null;
  tune_credits?: { role: string; people: CreditPerson | null }[] | null;
  tune_tags?: { tags: { name: string; type: string } | null }[] | null;
} | null | undefined;

// One line of a song page's Songwriters section: "Words & music", "Words" or
// "Music", then groups of linked parts shown " · " apart (names in a group are
// comma-separated).
export type SongCreditLine = { label: "Words & music" | "Words" | "Music"; groups: CardCredit[][] };

// Where the melody or the words come from when that part has its own tag
// (song_tags context "music" / "lyrics"), a culture or a community.
export function songPartOrigin(rows: SongTagRow[] | null | undefined, context: "music" | "lyrics"): SongOrigin | null {
  const tag = songTraditionTag(rows, context);
  return tag && (tag.type === "culture" || tag.type === "community") ? { text: tag.name, kind: tag.type, key: tag.name } : null;
}

// A part with its own tag names it (as the song's origin, "Jewish (Sephardi)",
// when it's the same tag). Otherwise a community origin names the whole song,
// and failing that the part names its culture.
function writers(people: CreditPerson[], cultures: string[], origin: SongOrigin | null, own: SongOrigin | null): CardCredit[] {
  const traditional = people.some((p) => p.name.toLowerCase() === "traditional");
  const from: SongOrigin | null = own
    ? (origin?.key === own.key ? origin : own)
    : origin?.kind === "community" ? origin : cultures[0] ? { text: cultures[0], kind: "culture", key: cultures[0] } : null;
  return [
    ...(traditional ? [traditionalCredit("Traditional", from)] : []),
    ...people.filter((p) => p.name.toLowerCase() !== "traditional").map((p): CardCredit => ({ text: p.name, link: { kind: "person", key: p.slug ?? p.name } })),
  ];
}

// "Words" and "Music" for every song, as on sheet music; one "Words & music"
// line when the same people wrote both. A named tune leads the Music line and
// opens its page; the words show the scripture they set (opening its scripture
// page), then where in the service they're said ("Job 25:2 · Amidah and
// Kaddish"), and, when other songs sing them to other tunes, link the text's page
// ("also sung to 2 other tunes"). The scripture is the song's own or its text's.
export function songCreditLines(o: {
  composers: CreditPerson[];
  lyricists: CreditPerson[];
  // Who added lines of their own to the text (song_lyricists.part, migration 297).
  addedLyricists?: CreditPerson[];
  musicCultures: string[];
  lyricsCultures: string[];
  origin?: SongOrigin | null;
  musicOrigin?: SongOrigin | null;
  lyricsOrigin?: SongOrigin | null;
  text?: CreditTextRef;
  tune?: CreditTune;
  sources?: SourceRef[] | null;
}): SongCreditLine[] {
  const text = o.text ?? null;
  const tune = o.tune?.name ? o.tune : null;
  // A text "inspired" by a verse (Amazing Grace and 1 Chronicles 17) doesn't set it.
  const refs = songSourceRefs(o.sources, text?.text_sources).filter((s) => s.relation !== "inspired" && formatSourceRef(s));
  const verse = refs.find((s) => s.book);
  const serviceKey = (s: SourceRef) => s.prayers?.slug ?? s.citation ?? "";
  const services = refs.filter((s, i) => s.corpus === "liturgy" && refs.findIndex((r) => r.corpus === "liturgy" && serviceKey(r) === serviceKey(s)) === i);
  const shown = verse ? [verse] : services.length ? [] : refs.slice(0, 1);
  const added = o.addedLyricists ?? [];
  const others = Math.max(0, (text?.songs?.[0]?.count ?? 1) - 1);
  const key = (p: CreditPerson[]) => p.map((x) => x.name.toLowerCase()).sort().join("|");
  if (o.composers.length && key(o.composers) === key(o.lyricists) && (o.musicOrigin?.key ?? null) === (o.lyricsOrigin?.key ?? null) && !tune && !shown.length && !services.length && !added.length && !others && text?.year == null) {
    return [{ label: "Words & music", groups: [writers(o.composers, o.musicCultures, o.origin ?? null, o.musicOrigin ?? null)] }];
  }
  const words: CardCredit[][] = [
    writers(o.lyricists, o.lyricsCultures, o.origin ?? null, o.lyricsOrigin ?? null),
    yearCredit(text?.year, text?.year_precision),
    ...shown.map((ref): CardCredit[] => {
      const passage = scriptureKey(ref);
      return [{ text: formatSourceRef(ref), link: passage ? { kind: "scripture", key: passage } : text ? { kind: "text", key: text.slug } : null }];
    }),
    // Where in the service the words are said: "Amidah and Kaddish", each opening its prayer's page.
    services.map((ref, i): CardCredit => ({
      text: formatSourceRef(ref), link: ref.prayers ? { kind: "prayer", key: ref.prayers.slug } : null,
      ...(i > 0 ? { sep: i === services.length - 1 ? " and " : ", " } : {}),
    })),
    added.map((p, i): CardCredit => ({ ...(i === 0 ? { lead: "added words by " } : {}), text: p.name, link: { kind: "person", key: p.slug ?? p.name } })),
    others && text ? [{ text: `also sung to ${others} other tune${others === 1 ? "" : "s"}`, link: { kind: "text" as const, key: text.slug } }] : [],
  ].filter((g) => g.length);
  const music: CardCredit[][] = [
    tune ? [{ text: tune.name!, link: { kind: "tune" as const, key: tune.slug } }] : [],
    tuneWriters(tune, o) ?? writers(o.composers, o.musicCultures, o.origin ?? null, o.musicOrigin ?? null),
    yearCredit(o.tune?.year, o.tune?.year_precision),
  ].filter((g) => g.length);
  return [
    ...(words.length ? [{ label: "Words" as const, groups: words }] : []),
    ...(music.length ? [{ label: "Music" as const, groups: music }] : []),
  ];
}

// A named tune credits its melody as its own page does, "Traditional English,
// arr. Ralph Vaughan Williams", with the tune's own origin: a song's composers
// can't say who arranged it, and the song's origin may be its words'. Null when
// the tune credits no composer.
function tuneWriters(tune: CreditTune, o: { musicCultures: string[]; origin?: SongOrigin | null; musicOrigin?: SongOrigin | null }): CardCredit[] | null {
  const credits = (tune?.tune_credits ?? []).filter((c) => c.people && c.people.name !== tune?.name);
  const composers = credits.filter((c) => c.role === "composer").map((c) => c.people!);
  if (!composers.length) return null;
  const tag = (tune?.tune_tags ?? []).map((t) => t.tags).filter((t) => t && (t.type === "culture" || t.type === "community"))
    .sort((a, b) => Number(b!.type === "culture") - Number(a!.type === "culture") || a!.name.localeCompare(b!.name))[0];
  const own: SongOrigin | null = tag ? { text: tag.name, kind: tag.type as SongOrigin["kind"], key: tag.name } : null;
  return [
    ...(own ? writers(composers, [], null, own) : writers(composers, o.musicCultures, o.origin ?? null, o.musicOrigin ?? null)),
    ...credits.filter((c) => c.role === "arranger").map((c): CardCredit => ({ lead: "arr. ", text: c.people!.name, link: { kind: "person", key: c.people!.slug ?? c.people!.name } })),
  ];
}

// When the words or the tune were written, at the precision known ("16th c.").
function yearCredit(year: number | null | undefined, precision: string | null | undefined): CardCredit[] {
  const text = formatYear(year, precision);
  return text ? [{ text, link: null }] : [];
}
