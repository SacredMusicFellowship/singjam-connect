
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

