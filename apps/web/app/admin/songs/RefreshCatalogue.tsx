"use client";

import { useState } from "react";

const FAILED = "Couldn't refresh the catalogue pages.";

// Catalogue pages refresh by themselves within an hour of a change; this does it now.
export default function RefreshCatalogue() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function refresh(everything: boolean) {
    if (everything && !confirm("Refresh every catalogue page? Each one is built again when someone next opens it.")) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/songs/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ everything }),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !result) return setStatus(result?.error ?? FAILED);
      setStatus(
        result.everything ? "Every catalogue page will show the latest."
          : result.changes === 0 ? "Already up to date."
          : result.songs === 0 ? "List pages refreshed."
          : `${result.songs} song page${result.songs === 1 ? "" : "s"}${result.lists ? " and the list pages" : ""} refreshed.`,
      );
    } catch {
      setStatus(FAILED);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span role="status" className="text-xs text-slate-500">{status}</span>
      <button type="button" disabled={busy} onClick={() => refresh(true)} className="text-xs text-slate-500 underline hover:text-slate-900 disabled:opacity-40">
        Refresh everything
      </button>
      <button type="button" disabled={busy} onClick={() => refresh(false)} className="rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40">
        {busy ? "Refreshing…" : "Refresh catalogue"}
      </button>
    </div>
  );
}
