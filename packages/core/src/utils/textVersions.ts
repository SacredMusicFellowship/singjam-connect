import type { CardCredit, CardIdentity } from "./songSubtitle";
import { sortRecordingsByYear } from "./formatRecordingArtists";
import { UNKNOWN_RECORDING_ARTIST } from "./browsePaths";

// The words of a text (text_versions, migration 292).
export const TEXT_VERSION_KINDS = ["original", "transliteration", "translation"] as const;
export type TextVersionKind = (typeof TEXT_VERSION_KINDS)[number];

export const TEXT_LICENSES = {
  public_domain: "Public domain",
  cc0: "CC0",
  cc_by: "CC BY",
  cc_by_sa: "CC BY-SA",
  singjam: "Written for SingJam",
} as const;
export type TextLicense = keyof typeof TEXT_LICENSES;
export const needsCredit = (license: TextLicense) => license === "cc_by" || license === "cc_by_sa";

export type TextVersion = {
  kind: TextVersionKind;
  language: string;
  body: string;
  license: TextLicense;
  source: string | null;
  source_url: string | null;
};

// The columns every reader of text_versions asks for.
export const TEXT_VERSION_COLUMNS = "kind, language, body, license, source, source_url";

export const TEXT_LANGUAGES: Record<string, string> = {
  en: "English", he: "Hebrew", arc: "Aramaic", yi: "Yiddish", lad: "Ladino", ar: "Arabic", tr: "Turkish", la: "Latin",
  el: "Greek", de: "German", fr: "French", es: "Spanish", cy: "Welsh", ga: "Irish", gd: "Scottish Gaelic",
};
const RTL = new Set(["he", "arc", "yi", "ar"]);

export type WordsTab = TextVersion & {
  label: string;
  rtl: boolean;
  // For the lang attribute, so a screen reader says a transliteration as Latin letters.
  lang: string;
  stanzas: string[][];
  credit: string;
};

export function stanzasOf(body: string): string[][] {
  return body.replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/).map((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)).filter((s) => s.length > 0);
}

// A text's versions as tabs. Most people sing from the transliteration, so it
// comes first, then the original and its translations.
const TAB_ORDER: TextVersionKind[] = ["transliteration", "original", "translation"];
export function wordsTabs(versions: readonly TextVersion[] | null | undefined): WordsTab[] {
  return [...(versions ?? [])]
    .sort((a, b) => TAB_ORDER.indexOf(a.kind) - TAB_ORDER.indexOf(b.kind) || a.language.localeCompare(b.language))
    .map((v) => ({
      ...v,
      label: v.kind === "transliteration" ? "Transliteration" : TEXT_LANGUAGES[v.language] ?? v.language,
      rtl: v.kind !== "transliteration" && RTL.has(v.language),
      lang: v.kind === "transliteration" ? `${v.language}-Latn` : v.language,
      stanzas: stanzasOf(v.body),
      credit: v.license === "singjam" ? `${v.kind === "translation" ? "Translated" : "Transliterated"} by SingJam` : [v.source, TEXT_LICENSES[v.license]].filter(Boolean).join(" · "),
    }));
}

// How many stanzas show before "Show all": whole stanzas until about eight
// lines, and everything when only a line or two would be hidden.
export function stanzasShown(stanzas: string[][], lines = 8): number {
  let n = 0, seen = 0;
  while (n < stanzas.length && (n === 0 || seen + stanzas[n].length <= lines)) seen += stanzas[n++].length;
  const hidden = stanzas.slice(n).reduce((sum, s) => sum + s.length, 0);
  return hidden <= 2 ? stanzas.length : n;
}

export type SettingTitle = { heading: string; by: CardCredit[]; line: CardCredit[] };

// On a text's own page every song has the same title, so each card leads with
// what tells its melody apart: the tune's name, else who wrote the music, else
// who recorded it. Null when there's nothing to lead with, and the card keeps its title.
// `tuneWriters` (by tune slug, from the text's page) credits a tune as its own page
// does, arranger and origin included: a song's composers can't say who arranged
// it, and the song's origin may be its words'.
export function settingTitle(row: {
  card_identity?: CardIdentity;
  display_artist: string | null;
  recording_artists: { name: string; year: number | null }[] | null;
}, tuneWriters?: Record<string, CardCredit[]>): SettingTitle | null {
  const id = row.card_identity;
  const music = id?.music ?? [];
  const named = music.filter((n) => n.toLowerCase() !== "traditional");
  const traditional = music.length > named.length ? `Traditional${id?.origin ? ` ${id.origin}` : ""}` : null;
  const recordings = sortRecordingsByYear(row.recording_artists ?? []).filter((r) => r.name !== UNKNOWN_RECORDING_ARTIST);
  const writers: CardCredit[] = [
    ...named.map((name): CardCredit => ({ text: name, link: { kind: "person", key: name } })),
    ...(traditional ? [{ text: traditional, link: null }] : []),
  ];
  const heading = id?.tune?.trim() || writers.map((w) => w.text).join(", ") || recordings[0]?.name || row.display_artist?.trim();
  if (!heading) return null;
  return {
    heading,
    by: id?.tune?.trim() ? fromTune(id.tune_slug ? tuneWriters?.[id.tune_slug] : undefined, id.origin) ?? writers : [],
    line: recordings.filter((r) => r.name !== heading)
      .map((r): CardCredit => ({ text: r.name, ...(r.year ? { suffix: ` (${r.year})` } : {}), link: { kind: "artist", key: r.name } })),
  };
}

function fromTune(credits: CardCredit[] | undefined, origin: string | null | undefined): CardCredit[] | null {
  if (!credits?.length) return null;
  return credits.map((c) => (c.text.toLowerCase() === "traditional" ? { ...c, text: `Traditional${origin ? ` ${origin}` : ""}`, link: null } : c));
}
