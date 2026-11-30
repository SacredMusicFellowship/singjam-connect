"use client";

import { useState } from "react";
import { APOCRYPHA_BOOKS, BOOK_CHAPTERS, NEW_TESTAMENT_BOOKS, TANAKH_BOOKS, scriptureCorpus } from "@singjam/core";

export type NewSource = {
  corpus: string;
  book: string | null;
  chapter_start: number | null;
  verse_start: number | null;
  chapter_end: number | null;
  verse_end: number | null;
  citation: string | null;
  relation: string;
};

const OTHER = [
  { value: "quran", label: "Quran" },
  { value: "liturgy", label: "Liturgy" },
  { value: "other", label: "Other source" },
];
const RELATIONS = ["quoted", "paraphrase", "metrical", "inspired"];
const EMPTY = { pick: "", chapter_start: "", verse_start: "", chapter_end: "", verse_end: "", citation: "", relation: "quoted" };

const num = (v: string) => (v.trim() && Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

// Pick a passage anywhere in the Bible (book, chapter, verse range) or cite
// another source, and say how the words use it.
export default function ScriptureSourceForm({ onAdd }: { onAdd: (source: NewSource) => void | Promise<void> }) {
  const [f, setF] = useState(EMPTY);
  const book = scriptureCorpus(f.pick) ? f.pick : null;
  const corpus = book ? scriptureCorpus(book)! : f.pick;
  const chapters = book ? BOOK_CHAPTERS[book] : 0;
  const start = num(f.chapter_start);
  const ready = book ? true : !!f.pick && !!f.citation.trim();

  async function add() {
    if (!ready) return;
    await onAdd({
      corpus, book,
      chapter_start: book ? start : null,
      verse_start: book && start ? num(f.verse_start) : null,
      chapter_end: book && start && num(f.chapter_end) !== start ? num(f.chapter_end) : null,
      verse_end: book && start ? num(f.verse_end) : null,
      citation: book ? null : f.citation.trim(),
      relation: f.relation,
    });
    setF(EMPTY);
  }

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-6">
        <select aria-label="Book or source" value={f.pick} onChange={(e) => setF({ ...EMPTY, pick: e.target.value, relation: f.relation })} className="input sm:col-span-3">
          <option value="">Book or source…</option>
          <optgroup label="Hebrew Bible">{TANAKH_BOOKS.map((b) => <option key={b} value={b}>{b}</option>)}</optgroup>
          <optgroup label="New Testament">{NEW_TESTAMENT_BOOKS.map((b) => <option key={b} value={b}>{b}</option>)}</optgroup>
          <optgroup label="Apocrypha">{APOCRYPHA_BOOKS.map((b) => <option key={b} value={b}>{b}</option>)}</optgroup>
          <optgroup label="Other">{OTHER.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
        </select>
        <select aria-label="How the words use it" value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })} className="input sm:col-span-2">
          {RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button type="button" disabled={!ready} onClick={add} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50 disabled:opacity-40">
          Add source
        </button>
        {book && (
          <>
            <select aria-label="Chapter" value={f.chapter_start} onChange={(e) => setF({ ...f, chapter_start: e.target.value, chapter_end: "" })} className="input sm:col-span-2">
              <option value="">{chapters === 1 ? "Chapter 1" : `Whole book (1–${chapters})`}</option>
              {range(1, chapters).map((c) => <option key={c} value={c}>Chapter {c}</option>)}
            </select>
            <input aria-label="Verse" value={f.verse_start} disabled={!start} onChange={(e) => setF({ ...f, verse_start: e.target.value })} placeholder="Verse" inputMode="numeric" className="input disabled:opacity-40" />
            <select aria-label="To chapter" value={f.chapter_end} disabled={!start || start === chapters} onChange={(e) => setF({ ...f, chapter_end: e.target.value })} className="input sm:col-span-2 disabled:opacity-40">
              <option value="">to the same chapter</option>
              {start ? range(start + 1, chapters).map((c) => <option key={c} value={c}>to chapter {c}</option>) : null}
            </select>
            <input aria-label="To verse" value={f.verse_end} disabled={!start} onChange={(e) => setF({ ...f, verse_end: e.target.value })} placeholder="to verse" inputMode="numeric" className="input disabled:opacity-40" />
          </>
        )}
        {f.pick && !book && (
          <input aria-label="Citation" value={f.citation} onChange={(e) => setF({ ...f, citation: e.target.value })} placeholder="Citation, e.g. Masnavi I.1 or Kabbalat Shabbat" className="input sm:col-span-6" />
        )}
      </div>
      {scriptureCorpus(f.pick) === "tanakh" && (
        <p className="text-xs text-slate-400">Hebrew Bible numbering — in Psalms and a few other books, English Bibles number some chapters and verses differently.</p>
      )}
    </div>
  );
}
