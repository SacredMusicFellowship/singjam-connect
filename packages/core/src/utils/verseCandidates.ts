import { scriptureCorpus } from "./scripture";
import { parseScriptureRef, type ParsedPassage } from "./scriptureParse";
import { sefariaPassageRef } from "./sefaria";
import { hebrewFromEnglish } from "./versification";

// A verse a source names for a song: each model's scripture answer, or a
// reference written in the notes (a model's or Wikipedia's). Notes may number
// verses either way, so a reference found there keeps both readings, Hebrew
// numbered as stored. A candidate is only a lead: even two models naming one
// verse are often both wrong, so it's kept only once the verse's text holds the song's words.
export type VerseCandidate = { from: "gpt" | "claude" | "wikipedia" | "saved notes"; readings: ParsedPassage[] };

const tanakhVerse = (p: ParsedPassage | null): p is ParsedPassage =>
  !!p && !!p.chapter_start && !!p.verse_start && scriptureCorpus(p.book) === "tanakh";

const passage = (text: string, numbering: "hebrew" | "english") => {
  const parsed = parseScriptureRef(text, numbering);
  return parsed.kind === "passage" ? parsed.passage : null;
};

// "Joel 3:1", "Psalm 133:1-3", "1 Samuel 2:1": a capitalised book name, then chapter:verse.
const REF = /\b((?:[123]|I{1,3})\s+)?([A-Z][a-z]+(?:\s+of\s+[A-Z][a-z]+)?)\s+(\d{1,3}:\d{1,3}(?:\s*[-–]\s*\d{1,3}(?::\d{1,3})?)?)/g;

// The Hebrew Bible verses a text names. A reference followed by "in English"
// is the English numbering of the one before it, so it adds nothing.
export function versesInText(text: string | null | undefined): ParsedPassage[][] {
  const found: ParsedPassage[][] = [];
  const matches = [...(text ?? "").matchAll(REF)];
  const inEnglish = (m: RegExpMatchArray) => /^[^.;()]*\bin English\b/i.test(text!.slice(m.index! + m[0].length, m.index! + m[0].length + 30));
  matches.forEach((m, i) => {
    if (inEnglish(m)) return;
    // "Joel 3:1 (Joel 2:28 in English Bibles)": the first is the Hebrew numbering.
    const next = matches[i + 1];
    const hebrewOnly = !!next && inEnglish(next) && next.index! - (m.index! + m[0].length) <= 3;
    const ref = `${m[1] ?? ""}${m[2]} ${m[3]}`.replace(/\s+/g, " ");
    const hebrew = passage(ref, "hebrew");
    const english = hebrewOnly ? null : passage(ref, "english");
    const readings = [hebrew, english && hebrewFromEnglish(english)].filter(tanakhVerse);
    const unique = readings.filter((r, i) => readings.findIndex((x) => sefariaPassageRef(x) === sefariaPassageRef(r)) === i);
    if (unique.length) found.push(unique);
  });
  return found;
}

export function verseCandidates(src: {
  gptScripture?: string | null; claudeScripture?: string | null;
  claudeNotes?: string | null; wikipediaNotes?: string | null; savedNotes?: string | null;
}): VerseCandidate[] {
  const out: VerseCandidate[] = [];
  const answer = (from: VerseCandidate["from"], v: string | null | undefined) => {
    const p = v ? passage(v, "hebrew") : null;
    if (tanakhVerse(p)) out.push({ from, readings: [p] });
  };
  answer("claude", src.claudeScripture);
  answer("gpt", src.gptScripture);
  for (const [from, notes] of [["claude", src.claudeNotes], ["wikipedia", src.wikipediaNotes], ["saved notes", src.savedNotes]] as const)
    for (const readings of versesInText(notes)) out.push({ from, readings });
  return out;
}

const FILLER = new Set(("a an and the of to in on for with at by from is are be was were it its this that these those " +
  "shall will i me my we our you your he him his she her they them their o oh all").split(" "));
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);
const words = (s: string) => s.toLowerCase().replace(/<[^<>]*>/g, " ").replace(/[’']/g, "").split(/[^a-z]+/).filter((w) => w.length >= 3 && !FILLER.has(w)).map(stem);

// Whether an English translation of the verse holds a song's English words
// (its first line, else its title): at least two of the line's meaningful words
// and most of them, so a stock phrase like "praise the Lord" alone is no match.
export function verseEnglishHoldsWords(translations: string[], lines: string[]): boolean {
  return lines.some((line) => {
    const sung = [...new Set(words(line))];
    if (sung.length < 2) return false;
    return translations.some((t) => {
      const verse = new Set(words(t));
      const shared = sung.filter((w) => verse.has(w)).length;
      return shared >= 2 && shared / sung.length >= 0.6;
    });
  });
}
