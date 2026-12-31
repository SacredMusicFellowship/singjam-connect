"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { catalogChanges, type CatalogField, type CatalogKind, type CatalogSuggestion, type CatalogValue } from "@singjam/core";
import SuggestionRow from "@/components/SuggestionRow";

// The top of a catalogue editor (text, tune, prayer, artist), as the song
// editor's: View opens its page, Suggest improvements gathers a review, and
// Save saves every change on the page that hasn't been saved yet.

type Saver = () => Promise<void>;
const SaveAllContext = createContext<{ set: (key: string, save: Saver | null) => void } | null>(null);

// The page's unsaved work. Each form names its save with useUnsaved while it
// has something to save; Save runs them all.
export function useSaveAll() {
  const savers = useRef(new Map<string, Saver>());
  const [count, setCount] = useState(0);
  const ctx = useMemo(() => ({
    set(key: string, save: Saver | null) {
      if (save) savers.current.set(key, save);
      else savers.current.delete(key);
      setCount(savers.current.size);
    },
  }), []);
  const saveAll = useCallback(async () => {
    for (const save of [...savers.current.values()]) await save();
  }, []);
  return { ctx, dirty: count > 0, saveAll, Provider: SaveAllContext.Provider };
}

// `save` is null when the form has nothing to save. It throws on failure.
export function useUnsaved(key: string, save: Saver | null) {
  const ctx = useContext(SaveAllContext);
  const latest = useRef(save);
  latest.current = save;
  const active = !!save;
  useEffect(() => {
    if (!ctx) return;
    ctx.set(key, active ? () => latest.current!() : null);
    return () => ctx.set(key, null);
  }, [ctx, key, active]);
}

const LABELS: Record<CatalogField, string> = {
  original_title: "Title in its own script",
  first_line: "First line",
  year: "Year",
  kind: "Kind",
  authors: "Writers",
  composers: "Composers",
  meter: "Meter",
  published_in: "First published in",
  notes: "Notes",
  aliases: "Other names",
};
const shown = (v: CatalogValue | null | undefined) => (v === null || v === undefined ? "" : Array.isArray(v) ? v.join(", ") : String(v));

type Proposal = {
  requested_at: string;
  finished_at?: string;
  error?: boolean;
  suggestions?: CatalogSuggestion[];
  checks?: { name: string; ok: boolean }[];
};

export type CatalogReviewProps = {
  kind: CatalogKind;
  id: string;
  current: Partial<Record<CatalogField, CatalogValue | null>>;
  onApply: (accepted: CatalogSuggestion[]) => void;
};

function useCatalogReview({ kind, id }: Pick<CatalogReviewProps, "kind" | "id">) {
  const url = `/api/catalog/${kind}/${id}/enrich`;
  const [suggesting, setSuggesting] = useState(false);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wait = useCallback(async (requestedAt: string) => {
    setSuggesting(true);
    try {
      const deadline = new Date(requestedAt).getTime() + 4 * 60_000;
      while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 4000));
        const poll = await fetch(url);
        if (!poll.ok) continue;
        const { proposal: p } = (await poll.json()) as { proposal: Proposal | null };
        if (p?.requested_at !== requestedAt) throw new Error("superseded");
        if (!p.finished_at) continue;
        if (p.error) throw new Error("failed");
        setProposal(p);
        return;
      }
      throw new Error("timed out");
    } catch {
      setError("Couldn't gather suggestions. Try again in a minute.");
    } finally {
      setSuggesting(false);
    }
  }, [url]);

  const start = useCallback(async () => {
    setError(null);
    setProposal(null);
    const res = await fetch(url, { method: "POST" });
    if (!res.ok) return setError("Couldn't start gathering suggestions. Try again in a minute.");
    const { requestedAt } = await res.json();
    await wait(requestedAt);
  }, [url, wait]);

  const close = useCallback(() => {
    setProposal(null);
    void fetch(url, { method: "DELETE" });
  }, [url]);

  // Coming back to the editor picks up a review still running or finished in the last half hour.
  useEffect(() => {
    let live = true;
    void fetch(url).then((r) => (r.ok ? r.json() : null)).then((body: { proposal: Proposal | null } | null) => {
      const p = body?.proposal;
      if (!live || !p?.requested_at) return;
      const age = Date.now() - new Date(p.requested_at).getTime();
      if (p.finished_at && !p.error && age < 30 * 60_000) setProposal(p);
      else if (!p.finished_at && age < 4 * 60_000) void wait(p.requested_at);
    }).catch(() => {});
    return () => { live = false; };
  }, [url, wait]);

  return { suggesting, proposal, error, start, close };
}

function ReviewPanel({ proposal, current, onApply, onClose }: { proposal: Proposal; current: CatalogReviewProps["current"]; onApply: CatalogReviewProps["onApply"]; onClose: () => void }) {
  const rows = catalogChanges(proposal.suggestions ?? [], current);
  const [accepted, setAccepted] = useState(() => new Set(rows.filter((r) => r.agreed).map((r) => r.field)));
  const chosen = rows.filter((r) => accepted.has(r.field));
  return (
    <div className="space-y-4 rounded-xl border border-violet-200 bg-violet-50 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-violet-900">Suggested improvements</h2>
          <p className="mt-0.5 text-xs text-violet-700">Unlabelled items were confirmed by two sources. Applying fills them in below; nothing is saved until you press Save.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close suggestions" className="text-lg leading-none text-violet-400 hover:text-violet-600">×</button>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-violet-800">No changes to suggest — the sources match what&apos;s already here.</p>
      ) : (
        <>
          <div className="space-y-2">
            {rows.map((r) => (
              <SuggestionRow
                key={r.field}
                label={LABELS[r.field]}
                current={r.field === "aliases" ? "" : shown(current[r.field])}
                suggested={shown(r.value)}
                source={r.source}
                accepted={accepted.has(r.field)}
                onChange={(on) => setAccepted((prev) => { const s = new Set(prev); if (on) s.add(r.field); else s.delete(r.field); return s; })}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => { onApply(chosen); onClose(); }}
            disabled={chosen.length === 0}
            className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
          >
            Apply {chosen.length} suggestion{chosen.length !== 1 ? "s" : ""}
          </button>
        </>
      )}
      {!!proposal.checks?.length && (
        <p className="text-xs text-violet-700">
          Checked: {proposal.checks.map((c) => (c.ok ? c.name : `${c.name} (no answer)`)).join(" · ")}
        </p>
      )}
    </div>
  );
}

export function CatalogEditorHeader({ section, sectionHref, title, subtitle, viewHref, review, dirty, onSave, status }: {
  section: string;
  sectionHref: string;
  title: string;
  subtitle?: React.ReactNode;
  viewHref: string | null;
  review?: CatalogReviewProps;
  dirty: boolean;
  onSave: () => void;
  status: string | null;
}) {
  const saving = status === "Saving…";
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link prefetch={false} href={sectionHref} className="text-xs font-medium uppercase tracking-wide text-teal-700 hover:underline">{section}</Link>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <div className="text-sm text-slate-500">{subtitle}</div>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {status && !saving && <span className="text-sm text-slate-500">{status}</span>}
          {viewHref && (
            // Not prefetched: a copy fetched when the editor opened would miss what was just saved.
            <Link
              href={viewHref}
              prefetch={false}
              onClick={(e) => { if (dirty && !confirm("You have unsaved changes. Leave without saving?")) e.preventDefault(); }}
              className="rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View
            </Link>
          )}
          {review && <SuggestButton />}
          <button
            type="button"
            onClick={onSave}
            disabled={saving || !dirty}
            className="rounded-full bg-amber-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
      {review && <ReviewArea review={review} />}
    </>
  );
}

// The header's button and the panel below it share one review.
const ReviewContext = createContext<ReturnType<typeof useCatalogReview> | null>(null);

function SuggestButton() {
  const r = useContext(ReviewContext);
  if (!r) return null;
  return (
    <button
      type="button"
      onClick={() => void r.start()}
      disabled={r.suggesting}
      title="Asks two AIs, and Hymnary, Sefaria and Wikipedia where they apply, then lets you pick what to apply."
      className="rounded-full border border-violet-300 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-40"
    >
      {r.suggesting ? "Gathering suggestions…" : "✦ Suggest improvements"}
    </button>
  );
}

function ReviewArea({ review }: { review: CatalogReviewProps }) {
  const r = useContext(ReviewContext);
  if (!r) return null;
  return (
    <>
      {r.error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{r.error}</div>}
      {r.suggesting && (
        <div role="status" className="rounded-xl border border-violet-200 bg-violet-50 px-5 py-4 text-sm text-violet-800">
          Checking GPT, Claude and the free sources — usually under a minute. You can keep editing meanwhile.
        </div>
      )}
      {r.proposal?.suggestions && (
        <ReviewPanel key={r.proposal.requested_at} proposal={r.proposal} current={review.current} onApply={review.onApply} onClose={r.close} />
      )}
    </>
  );
}

// Wraps an editor that offers a review, so its header's button and panel share it.
export function CatalogReviewProvider({ kind, id, children }: { kind: CatalogKind; id: string; children: React.ReactNode }) {
  const r = useCatalogReview({ kind, id });
  return <ReviewContext.Provider value={r}>{children}</ReviewContext.Provider>;
}
