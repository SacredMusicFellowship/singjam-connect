// Sefaria (sefaria.org, free, no key) holds the siddur and the piyutim: what a
// prayer is called in Hebrew and where in the service it is said. Melodies are
// not in it, so it never says who wrote a tune.

// One of Sefaria's places a text is found, as its texts API reads it.
export type SefariaText = { ref: string; heRef: string; categories: string[] };

export type SefariaFacts = {
  url: string;
  hebrewTitle: string | null;
  // Where in the service the text is said ("Shabbat, Kabbalat Shabbat"), saved as a liturgy source.
  citation: string | null;
};

const SIDDURS = ["Siddur Ashkenaz", "Siddur Sefard", "Siddur Edot HaMizrach"];

// Transliterations spell one Hebrew word many ways (Lecha/Lekha, Aleichem/Alechem,
// Ma'oz/Maoz), so titles are compared by their consonants.
export function transliterationKey(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z ]/g, "").replace(/kh/g, "ch").replace(/tz/g, "ts")
    .replace(/(.)\1+/g, "$1").replace(/[aeiouy ]/g, "");
}

const lastPart = (ref: string) => ref.split(",").pop()!.trim();

export const hasHebrewScript = (s: string) => /[א-ת]/.test(s);

// Sefaria's refs named like the song, most useful first: a standard siddur's
// place for it, then the text standing alone, then any other book printing it.
export function sefariaCandidates(titles: string[], refs: string[]): string[] {
  const keys = titles.map(transliterationKey).filter((k) => k.length >= 3);
  const named = refs.filter((r, i) => refs.indexOf(r) === i && keys.includes(transliterationKey(lastPart(r))));
  const rank = (r: string) => {
    const siddur = SIDDURS.findIndex((s) => r.startsWith(`${s},`));
    return siddur >= 0 ? siddur : r.includes(",") ? SIDDURS.length + 1 : SIDDURS.length;
  };
  return named.sort((a, b) => rank(a) - rank(b));
}

// Only the prayer book and the piyutim; a commentary quoting a prayer is not it.
export const isLiturgy = (t: SefariaText) => t.categories[0] === "Liturgy" && ["Siddur", "Piyutim"].includes(t.categories[1]);

// The Hebrew title (vowel points dropped, as titles are typed) and, from a
// siddur, where in the service the text is said, without the siddur's name.
export function sefariaFacts(texts: SefariaText[]): SefariaFacts | null {
  const found = texts.filter(isLiturgy);
  if (!found.length) return null;
  const he = lastPart(found[0].heRef).replace(/[֑-ׇ]/g, "").trim();
  const siddur = found.find((t) => SIDDURS.some((s) => t.ref.startsWith(`${s},`)));
  return {
    url: `https://www.sefaria.org/${encodeURIComponent(found[0].ref.replace(/ /g, "_"))}`,
    hebrewTitle: hasHebrewScript(he) ? he : null,
    citation: siddur ? siddur.ref.split(",").slice(1, -1).map((p) => p.trim()).join(", ") || null : null,
  };
}
