"use client";

import { useRef, type ReactNode } from "react";
import { pageRangeLabel, type PageSize } from "@singjam/core";
import FiltersButton from "@/components/FiltersButton";
import Pagination from "@/components/Pagination/Pagination";
import FacetPanel, { type FacetHandlers } from "./FacetPanel";
import type { Facet, FacetedBrowserData } from "./FacetedBrowser.types";

type Chip = { key: string; label: string; remove: () => void };

function chipsFor(facets: Facet[], { onToggle, onRange }: FacetHandlers): Chip[] {
  return facets.flatMap((f): Chip[] => {
    if (f.kind === "options") return f.selected.map((v) => ({ key: `${f.key}:${v}`, label: v, remove: () => onToggle(f.key, v) }));
    return f.from || f.to ? [{ key: f.key, label: `${f.from || "…"}–${f.to || "…"}`, remove: () => onRange(f.key, "", "") }] : [];
  });
}

// A list with filters, numbered pages and room for its own tools. It knows nothing about
// what it lists: the page passes the filters, the drawn results and what to do on a change.
export default function FacetedBrowser({
  facets, column, page, size, total, unit, loading, error, emptyText,
  toolbar, skeleton, children, panelOpen, onPanel, onToggle, onRange, onClear, onPage, onSize, onRetry,
}: FacetedBrowserData & FacetHandlers & {
  // Sort and other tools beside the count.
  toolbar?: ReactNode;
  skeleton: ReactNode;
  // The results on this page.
  children: ReactNode;
  panelOpen: boolean;
  onPanel: (open: boolean) => void;
  onClear: () => void;
  onPage: (page: number) => void;
  onSize: (size: PageSize) => void;
  onRetry: () => void;
}) {
  const results = useRef<HTMLDivElement>(null);
  const focusResults = () => results.current?.focus({ preventScroll: true });
  const scrollToTop = () => results.current?.scrollIntoView({ block: "start" });
  const showTop = () => { focusResults(); scrollToTop(); };
  const chips = chipsFor(facets, { onToggle, onRange });
  // No number until it's known: the last one belongs to other filters.
  const things = loading || error ? `${unit}s` : `${total.toLocaleString("en-US")} ${unit}${total === 1 ? "" : "s"}`;
  const panel = <FacetPanel facets={facets} column={column} onToggle={onToggle} onRange={onRange} />;
  const done = (
    <button type="button" onClick={() => { onPanel(false); showTop(); }} className={`mt-3 h-11 w-full rounded-full bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 ${column ? "md:hidden" : ""}`}>
      Show {things}
    </button>
  );
  const box = "rounded-2xl border border-zinc-200 bg-white px-4 pb-4 pt-1";

  return (
    <div className={column ? "space-y-3 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:items-start md:gap-6 md:space-y-0" : ""}>
      {column && (
        <aside aria-label="Filters" className="space-y-2">
          <button
            type="button"
            aria-expanded={panelOpen}
            onClick={() => onPanel(!panelOpen)}
            className={`flex h-12 w-full items-center justify-between rounded-xl border px-4 text-sm font-medium md:hidden ${chips.length ? "border-amber-400 bg-amber-50 text-amber-800" : "border-zinc-200 bg-white text-zinc-600"}`}
          >
            <span>Filters{chips.length > 0 && ` · ${chips.length}`}</span>
            <span aria-hidden="true" className="text-lg">{panelOpen ? "−" : "+"}</span>
          </button>
          <div className={`${box} md:border-0 md:bg-transparent md:p-0 ${panelOpen ? "" : "hidden md:block"}`}>{panel}{done}</div>
        </aside>
      )}

      <div ref={results} tabIndex={-1} aria-busy={loading} className="min-w-0 scroll-mt-20 space-y-3 focus:outline-none">
        <div className="flex flex-wrap items-center gap-2">
          <span aria-live="polite" className="mr-auto text-sm text-zinc-600">{loading ? "Loading…" : error ? null : pageRangeLabel({ page, size, total, unit })}</span>
          {toolbar}
          {!column && facets.length > 0 && <FiltersButton count={chips.length} expanded={panelOpen} onClick={() => onPanel(!panelOpen)} />}
        </div>
        {!column && panelOpen && facets.length > 0 && <section aria-label="Filters" className={box}>{panel}{done}</section>}

        {/* A chip goes when it's pressed, so the focus moves to the results rather than being lost. */}
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {chips.map((c) => (
              <button key={c.key} type="button" onClick={() => { c.remove(); focusResults(); }} aria-label={`Remove filter ${c.label}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 text-xs font-medium text-amber-800 hover:bg-amber-100">
                {c.label} <span aria-hidden="true">✕</span>
              </button>
            ))}
            {chips.length > 1 && <button type="button" onClick={() => { onClear(); focusResults(); }} className="min-h-8 px-1.5 text-xs font-medium text-zinc-600 hover:text-red-600">Clear all</button>}
          </div>
        )}

        {loading ? skeleton : error ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-8 text-center text-sm text-red-700">
            {error} <button type="button" onClick={onRetry} className="font-medium underline">Try again</button>
          </div>
        ) : total === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-8 text-center text-sm text-zinc-600">{emptyText}</div>
        ) : children}

        {!error && <Pagination page={page} size={size} total={total} unit={unit} onPage={(p) => { onPage(p); showTop(); }} onSize={(s) => { onSize(s); if ((results.current?.getBoundingClientRect().top ?? 0) < 0) scrollToTop(); }} />}
      </div>
    </div>
  );
}
