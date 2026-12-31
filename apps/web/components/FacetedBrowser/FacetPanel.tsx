"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FacetOrder } from "@singjam/core";
import OrderToggle, { COUNT_OR_AZ } from "@/components/OrderToggle";
import { findFacetOptions, orderOptions } from "./facetSearch";
import type { Facet, FacetOptionNode, OptionsFacet, RangeFacet } from "./FacetedBrowser.types";

const TOP_N = 8;
const TYPING_PAUSE_MS = 500;

export type FacetHandlers = {
  onToggle: (key: string, value: string) => void;
  onRange: (key: string, from: string, to: string) => void;
};

const chosenIn = (o: FacetOptionNode, selected: string[]): boolean =>
  !!o.children?.some((c) => selected.includes(c.value) || chosenIn(c, selected));

function OptionRow({ option, facet, nests, onToggle }: { option: FacetOptionNode; facet: OptionsFacet; nests: boolean; onToggle: FacetHandlers["onToggle"] }) {
  const [opened, setOpened] = useState(false);
  const on = facet.selected.includes(option.value);
  const kinds = option.children ?? [];
  const holdsChoice = chosenIn(option, facet.selected);
  const open = opened || holdsChoice;
  return (
    <li>
      <div className="flex items-center">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => onToggle(facet.key, option.value)}
          className={`group flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm md:min-h-[30px] ${on ? "font-semibold text-amber-700" : "text-zinc-600 hover:text-amber-700"}`}
        >
          <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "border-amber-700 bg-amber-700 text-white" : "border-zinc-400 bg-white group-hover:border-amber-600"}`}>
            {on && (
              <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5L5 9l4.5-6" /></svg>
            )}
          </span>
          <span className="min-w-0 flex-1 break-words">{option.value}</span>
          <span className="text-xs font-normal tabular-nums text-zinc-500">{option.count.toLocaleString("en-US")}</span>
        </button>
        {nests && kinds.length === 0 && <span className="ml-1 w-9 shrink-0 md:w-6" />}
        {kinds.length > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} kinds of ${option.value}`}
            disabled={holdsChoice}
            onClick={() => setOpened((o) => !o)}
            className="ml-1 flex h-11 w-9 shrink-0 items-center justify-center rounded text-xs text-zinc-500 hover:bg-zinc-100 disabled:hover:bg-transparent md:h-[30px] md:w-6"
          >
            <span aria-hidden="true">{open ? "▾" : "▸"}</span>
          </button>
        )}
      </div>
      {open && kinds.length > 0 && (
        <ul className="ml-2 border-l border-zinc-200 pl-3">
          {kinds.map((k) => <OptionRow key={k.value} option={k} facet={facet} nests={nests} onToggle={onToggle} />)}
        </ul>
      )}
    </li>
  );
}

function OptionList({ facet, onToggle }: { facet: OptionsFacet; onToggle: FacetHandlers["onToggle"] }) {
  const [showAll, setShowAll] = useState(false);
  const { options, selected } = facet;
  const shown = showAll ? options : options.filter((o, i) => i < TOP_N || selected.includes(o.value) || chosenIn(o, selected));
  // Every row leaves room for the arrow if any has one, so the counts line up.
  const nests = options.some((o) => o.children?.length);
  return (
    <>
      <ul>{shown.map((o) => <OptionRow key={o.value} option={o} facet={facet} nests={nests} onToggle={onToggle} />)}</ul>
      {options.length > TOP_N && (showAll || shown.length < options.length) && (
        <button type="button" onClick={() => setShowAll((s) => !s)} className="min-h-11 text-sm font-medium text-amber-700 hover:underline md:min-h-[30px]">
          {showAll ? "Show fewer" : `Show all ${options.length}`}
          <span className="sr-only"> in {facet.label}</span>
        </button>
      )}
    </>
  );
}

// Waits for a pause in typing, so "1950" isn't asked for as 1, 19 and 195.
function RangeInputs({ facet, onRange }: { facet: RangeFacet; onRange: FacetHandlers["onRange"] }) {
  const [draft, setDraft] = useState({ from: facet.from, to: facet.to });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => setDraft({ from: facet.from, to: facet.to }), [facet.from, facet.to]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = (next: { from: string; to: string }) => {
    clearTimeout(timer.current);
    if (next.from !== facet.from || next.to !== facet.to) onRange(facet.key, next.from, next.to);
  };
  const type = (end: "from" | "to", value: string) => {
    const next = { ...draft, [end]: value.replace(/\D/g, "") };
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(next), TYPING_PAUSE_MS);
  };
  const input = "h-11 w-full min-w-0 rounded-xl border border-zinc-300 bg-white px-2.5 text-sm focus:border-amber-400 focus:outline-none md:h-9";
  return (
    <div className="flex items-center gap-1.5 pt-1.5">
      <input type="text" inputMode="numeric" maxLength={4} aria-label={`From ${facet.label.toLowerCase()}`} value={draft.from} placeholder={facet.min === null ? "From" : String(facet.min)} onChange={(e) => type("from", e.target.value)} onBlur={() => apply(draft)} className={input} />
      <span aria-hidden="true" className="text-xs text-zinc-500">–</span>
      <input type="text" inputMode="numeric" maxLength={4} aria-label={`To ${facet.label.toLowerCase()}`} value={draft.to} placeholder={facet.max === null ? "To" : String(facet.max)} onChange={(e) => type("to", e.target.value)} onBlur={() => apply(draft)} className={input} />
    </div>
  );
}

const HEADING = "text-xs font-semibold uppercase tracking-wide text-slate-500";

function FacetSection({ facet, startOpen, column, onToggle, onRange }: FacetHandlers & { facet: Facet; startOpen: boolean; column: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const chosen = facet.kind === "options" ? facet.selected.length : Number(!!(facet.from || facet.to));
  return (
    <section className={`border-b border-zinc-100 last:border-0 ${column ? "md:border-0 md:pb-5" : ""}`}>
      {column && <h3 className={`hidden md:block ${HEADING}`}>{facet.label}</h3>}
      <h3 className={column ? "md:hidden" : ""}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={`flex min-h-11 w-full items-center justify-between text-left ${HEADING}`}>
          <span>
            {facet.label}
            {chosen > 0 && <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800">{chosen}</span>}
          </span>
          <span aria-hidden="true">{open ? "▾" : "▸"}</span>
        </button>
      </h3>
      <div id={id} className={`pb-2 md:pb-0 ${open ? "" : column ? "hidden md:block" : "hidden"}`}>
        {facet.kind === "options" ? <OptionList facet={facet} onToggle={onToggle} /> : <RangeInputs facet={facet} onRange={onRange} />}
      </div>
    </section>
  );
}

// One search across every filter's names.
function FindFilter({ facets, onToggle }: { facets: Facet[]; onToggle: FacetHandlers["onToggle"] }) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const matches = findFacetOptions(facets, text);
  return (
    <div>
      <input
        ref={input}
        type="search"
        aria-label="Find a filter"
        placeholder="Find a filter…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm focus:border-amber-400 focus:outline-none md:h-9"
      />
      <div aria-live="polite">
        {text.trim() && matches.length === 0 && <p className="pt-2 text-sm text-zinc-600">No filter matches “{text.trim()}”.</p>}
        {matches.length > 0 && (
          <ul aria-label="Matching filters" className="pt-1">
            {matches.map((m) => (
              <li key={`${m.key}:${m.value}`}>
                <button
                  type="button"
                  aria-pressed={m.selected}
                  // The match goes when it's picked. From the keyboard (detail 0) the focus returns to the
                  // box; after a tap that would open the phone's keyboard again.
                  onClick={(e) => { onToggle(m.key, m.value); setText(""); if (e.detail === 0) input.current?.focus(); }}
                  className={`flex min-h-11 w-full items-center gap-2 text-left text-sm hover:text-amber-700 md:min-h-[30px] ${m.selected ? "font-semibold text-amber-700" : "text-zinc-600"}`}
                >
                  <span className="min-w-0 flex-1 break-words">{m.value} <span className="font-normal text-zinc-500">· {m.label}</span></span>
                  <span className="text-xs font-normal tabular-nums text-zinc-500">{m.count.toLocaleString("en-US")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// Every filter with its counts. In a column all sections are open from tablet width up.
export default function FacetPanel({ facets, column, onToggle, onRange }: FacetHandlers & { facets: Facet[]; column: boolean }) {
  const [order, setOrder] = useState<FacetOrder>("count");
  const ordered = facets.map((f) => (f.kind === "options" ? { ...f, options: orderOptions(f.options, order) } : f));
  return (
    <>
      <h2 className="sr-only">Filters</h2>
      <div className={`space-y-2 pb-2 pt-3 ${column ? "md:pb-5 md:pt-0" : ""}`}>
        <OrderToggle value={order} onChange={setOrder} options={COUNT_OR_AZ} size="xs" />
        <FindFilter facets={facets} onToggle={onToggle} />
      </div>
      {ordered.map((f, i) => <FacetSection key={f.key} facet={f} startOpen={i < 2} column={column} onToggle={onToggle} onRange={onRange} />)}
    </>
  );
}
