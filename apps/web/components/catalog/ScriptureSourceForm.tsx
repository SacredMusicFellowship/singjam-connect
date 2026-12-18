"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatSourceRef, hasEnglishNumbering, hebrewFromEnglish, loadPrayers, parseScriptureRef, scriptureCorpus, TRADITION_LABEL,
  type Numbering, type Prayer, type ScriptureParse,
} from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";

export type NewSource = {
  corpus: string;
  book: string | null;
  chapter_start: number | null;
  verse_start: number | null;
  chapter_end: number | null;
  verse_end: number | null;
  citation: string | null;
  relation: string;
  // A liturgy source's prayer (migration 297); `prayers` names it in lists before it's saved.
  prayer_id?: string | null;
  prayers?: { name: string; slug: string } | null;
};

const OTHER = [
  { value: "quran", label: "Quran" },
  { value: "liturgy", label: "Liturgy" },
  { value: "other", label: "Other source" },
];
const RELATIONS = ["quoted", "paraphrase", "metrical", "inspired"];
const NUMBERING_KEY = "scripture-numbering";

// The book a parse is about, when there's just one.
const bookOf = (r: ScriptureParse) => (r.kind === "passage" ? r.passage.book : r.kind === "error" && r.books.length === 1 ? r.books[0] : null);

// Type a passage as you'd write it ("Psalm 51:1-2", "isa 40:31", "Jude 3") or
// cite another source, and say how the words use it. Hebrew Bible passages can
// be typed in English or Hebrew numbering; they're saved in Hebrew numbering.
export default function ScriptureSourceForm({ onAdd }: { onAdd: (source: NewSource) => void | Promise<void> }) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const [citation, setCitation] = useState("");
  const [relation, setRelation] = useState("quoted");
  const [prayers, setPrayers] = useState<Prayer[] | null>(null);
  const [prayerId, setPrayerId] = useState("");
  const [unlisted, setUnlisted] = useState(false);
  useEffect(() => {
    if (other === "liturgy" && !prayers) loadPrayers(supabaseBrowser()).then(setPrayers, () => setPrayers([]));
  }, [other, prayers]);
  const prayer = (other === "liturgy" && !unlisted && prayers?.find((p) => p.id === prayerId)) || null;
  const [numbering, setNumbering] = useState<Numbering>("english");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(NUMBERING_KEY);
      if (saved === "hebrew" || saved === "english") setNumbering(saved);
    } catch {}
  }, []);

  let parsed = parseScriptureRef(text, numbering);
  const book = bookOf(parsed);
  const twoNumberings = !!book && hasEnglishNumbering(book);
  // Only the Hebrew Bible numbers differently; elsewhere read the numbers as they are.
  if (book && !twoNumberings && numbering === "english") parsed = parseScriptureRef(text, "hebrew");
  const typingBook = !/\d/.test(text);
  const suggestions = typingBook ? (parsed.kind === "books" || parsed.kind === "error" ? parsed.books : book ? [book] : []) : [];

  const stored: NewSource | null = parsed.kind === "passage"
    ? (() => {
        const p = { ...parsed.passage, corpus: scriptureCorpus(parsed.passage.book)!, citation: null, relation };
        return twoNumberings && numbering === "english" ? hebrewFromEnglish(p) : p;
      })()
    : null;
  const ready = other ? !!prayer || !!citation.trim() : !!stored;

  function pickNumbering(n: Numbering) {
    setNumbering(n);
    try { localStorage.setItem(NUMBERING_KEY, n); } catch {}
  }

  function pickBook(b: string) {
    const value = `${b} `;
    setText(value);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(value.length, value.length);
    });
  }

  async function add() {
    if (!ready) return;
    if (other) {
      await onAdd({
        corpus: other, book: null, chapter_start: null, verse_start: null, chapter_end: null, verse_end: null,
        citation: prayer ? null : citation.trim(), relation,
        ...(prayer ? { prayer_id: prayer.id, prayers: { name: prayer.name, slug: prayer.slug } } : {}),
      });
      setCitation("");
      setPrayerId("");
    } else {
      await onAdd(stored!);
      setText("");
    }
  }

  const pill = (active: boolean) => `px-3 py-1 text-xs font-medium ${active ? "bg-slate-800 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`;

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-6">
        {other === "liturgy" && !unlisted ? (
          <select aria-label="Prayer" value={prayerId} onChange={(e) => setPrayerId(e.target.value)} className="input sm:col-span-3">
            <option value="">{prayers ? "Choose a prayer…" : "Loading prayers…"}</option>
            {(["jewish", "christian"] as const).map((t) => (
              <optgroup key={t} label={TRADITION_LABEL[t]}>
                {(prayers ?? []).filter((p) => p.tradition === t && !p.parent_id).flatMap((g) => [g, ...(prayers ?? []).filter((p) => p.parent_id === g.id)])
                  .map((p) => <option key={p.id} value={p.id}>{p.parent_id ? `\u00a0\u00a0${p.name}` : p.name}</option>)}
              </optgroup>
            ))}
          </select>
        ) : other ? (
          <input aria-label="Citation" value={citation} onChange={(e) => setCitation(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
            placeholder="Citation, e.g. Masnavi I.1 or Kabbalat Shabbat" className="input sm:col-span-3" />
        ) : (
          <div className="relative sm:col-span-3">
            <input
              ref={input}
              aria-label="Scripture reference"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                if (suggestions.length && typingBook && !text.endsWith(" ")) pickBook(suggestions[0]);
                else add();
              }}
              placeholder="e.g. Psalm 51:1–2, Isa 40:31, Mal 4:5"
              autoComplete="off"
              className="input w-full"
            />
            {focused && suggestions.length > 0 && (
              <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                {suggestions.map((b) => (
                  <li key={b}>
                    <button type="button" onMouseDown={(e) => { e.preventDefault(); pickBook(b); }} className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">{b}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <select aria-label="How the words use it" value={relation} onChange={(e) => setRelation(e.target.value)} className="input sm:col-span-2">
          {RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button type="button" disabled={!ready} onClick={add} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50 disabled:opacity-40">
          Add source
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
        {!other && twoNumberings && (
          <span className="flex items-center gap-2">
            Numbering
            <span className="inline-flex overflow-hidden rounded-full border border-slate-300">
              <button type="button" aria-pressed={numbering === "english"} onClick={() => pickNumbering("english")} className={pill(numbering === "english")}>English Bible</button>
              <button type="button" aria-pressed={numbering === "hebrew"} onClick={() => pickNumbering("hebrew")} className={pill(numbering === "hebrew")}>Hebrew</button>
            </span>
          </span>
        )}
        {!other && stored && <span role="status">Saved as {formatSourceRef({ ...stored, relation: "quoted" })}</span>}
        {other === "liturgy" && (
          unlisted
            ? <button type="button" onClick={() => { setUnlisted(false); setCitation(""); }} className="text-teal-700 hover:underline">Choose a prayer instead</button>
            : <button type="button" onClick={() => { setUnlisted(true); setPrayerId(""); }} className="text-teal-700 hover:underline">Not listed? Type a citation</button>
        )}
        {!other && parsed.kind === "error" && !typingBook && <span role="status" className="text-red-600">{parsed.message}</span>}
        <span className="flex items-center gap-1">
          {other ? (
            <button type="button" onClick={() => setOther(null)} className="text-teal-700 hover:underline">Bible reference instead</button>
          ) : (
            <>
              Or cite
              {OTHER.map((o, i) => (
                <span key={o.value}>
                  {i > 0 && " · "}
                  <button type="button" onClick={() => setOther(o.value)} className="text-teal-700 hover:underline">{o.label.toLowerCase()}</button>
                </span>
              ))}
            </>
          )}
        </span>
      </div>
    </div>
  );
}
