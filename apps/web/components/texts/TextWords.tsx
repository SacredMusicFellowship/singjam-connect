"use client";

import { useRef, useState } from "react";
import { stanzasShown, type WordsTab } from "@singjam/core";

// A text's words, a tab for each version. Every line is in the served page;
// "Show all" only reveals the stanzas past the first few. `headingOutside` (a
// text's page, where the words need no heading) puts the tabs above the box and
// keeps the heading for screen readers only; on a song page each box holds its own.
export default function TextWords({ tabs, note, links, headingOutside = false }: { tabs: WordsTab[]; note?: React.ReactNode; links?: React.ReactNode; headingOutside?: boolean }) {
  const [active, setActive] = useState(0);
  const [all, setAll] = useState(false);
  const ref = useRef<HTMLElement>(null);
  if (!tabs.length) return null;
  const tab = tabs[Math.min(active, tabs.length - 1)];
  const shown = all ? tab.stanzas.length : stanzasShown(tab.stanzas);
  const folds = stanzasShown(tab.stanzas) < tab.stanzas.length;
  const toggle = () => {
    setAll(!all);
    // Folding from far down the verses would leave the reader below the box.
    if (all && ref.current && ref.current.getBoundingClientRect().top < 0) ref.current.scrollIntoView({ block: "start" });
  };
  return (
    <section ref={ref} aria-labelledby="words-heading" className={headingOutside ? "space-y-2" : "space-y-3 rounded-xl border border-slate-200 bg-white p-5"}>
      <div className={`flex flex-wrap items-center gap-2 ${headingOutside ? (tabs.length > 1 ? "" : "hidden") : "justify-between"}`}>
        <h2 id="words-heading" className={headingOutside ? "sr-only" : "text-xs font-semibold uppercase tracking-wide text-slate-500"}>Words</h2>
        {tabs.length > 1 && (
          <div role="tablist" aria-label="Words" className="flex flex-wrap gap-1">
            {tabs.map((t, i) => (
              <button
                key={`${t.kind}:${t.language}`}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${i === active ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={headingOutside ? "space-y-3 rounded-2xl border border-zinc-200 p-5" : "space-y-3"}>
      <div role={tabs.length > 1 ? "tabpanel" : undefined} lang={tab.lang} dir={tab.rtl ? "rtl" : "ltr"} className={`space-y-4 text-slate-800 ${tab.rtl ? "text-base leading-loose" : "text-sm leading-relaxed"}`}>
        {tab.stanzas.map((stanza, i) => (
          <p key={i} className={i < shown ? undefined : "hidden"}>
            {stanza.map((line, j) => <span key={j} className="block">{line}</span>)}
          </p>
        ))}
      </div>
      {folds && (
        <button type="button" onClick={toggle} aria-expanded={all} className="text-sm font-medium text-amber-700 hover:underline">
          {all ? "Show fewer verses" : `Show all ${tab.stanzas.length} verses`}
        </button>
      )}
      {links}
      <p className="text-xs text-slate-400">
        {tab.source_url ? <a href={tab.source_url} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-slate-600 hover:underline">{tab.credit}</a> : tab.credit}
      </p>
      {note && <p className="text-xs text-slate-500">{note}</p>}
      </div>
    </section>
  );
}
