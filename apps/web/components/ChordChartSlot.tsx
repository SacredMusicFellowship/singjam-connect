"use client";

import { useState } from "react";
import ChordsLink from "@/components/ChordsLink";
import { UltimateGuitarIcon } from "@/components/setDetailShared";

// A song's chart in a row of controls: the Chords link when there is one, else
// its Score; for anyone signed in, the dashed "add chart" button and URL field
// when there's neither. Meant for the end of a flex-wrap row: the URL field takes a line
// of its own beneath it.
export default function ChordChartSlot({
  songId,
  url,
  score,
  canAdd,
  onAdded,
  size = "sm",
  fullLabel = false,
}: {
  songId: string;
  url: string | null | undefined;
  score?: string | null;
  canAdd: boolean;
  onAdded: (url: string) => void;
  size?: "sm" | "md";
  // The icon + label pill on phones too, where the row has room for it.
  fullLabel?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);

  if (url) {
    return <ChordsLink href={url} size={size} pill fullLabel={fullLabel} />;
  }
  if (score) return <ChordsLink href={score} kind="score" size={size} pill fullLabel={fullLabel} />;

  if (notice) return <span className="whitespace-normal text-xs text-zinc-500 max-sm:col-span-full">{notice}</span>;

  if (!canAdd) return null;

  function close() {
    setAdding(false);
    setInput("");
    setError(null);
  }

  async function save() {
    const next = input.trim();
    if (!next) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/songs/${songId}/charts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: next }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't save the chart");
      return;
    }
    close();
    if (json.live) onAdded(next);
    else setNotice("Thanks — a song editor will check it before it replaces the current chart.");
  }

  return (
    <>
      {!fullLabel && <button
        onClick={() => (adding ? close() : setAdding(true))}
        className={`sm:hidden inline-flex shrink-0 items-center justify-center rounded-full border px-2.5 py-0.5 transition-all max-sm:col-start-4 ${adding ? "opacity-100 border-zinc-400" : "opacity-50 border-dashed border-zinc-400 hover:opacity-80 hover:border-zinc-500"}`}
        title="Add chord chart"
        aria-label="Add chord chart"
      >
        <UltimateGuitarIcon />
      </button>}
      <button
        onClick={() => (adding ? close() : setAdding(true))}
        className={`${fullLabel ? "inline-flex justify-center max-sm:col-start-4" : "hidden sm:inline-flex"} shrink-0 items-center gap-1.5 rounded-full border border-dashed pl-1.5 pr-3 transition-all ${size === "md" ? (fullLabel ? "py-0.5 sm:py-1.5" : "py-1.5") : "py-1"} ${adding ? "opacity-100 border-zinc-400" : "opacity-50 border-zinc-400 hover:opacity-80 hover:border-zinc-500"}`}
        title="Add chord chart"
      >
        <UltimateGuitarIcon />
        <span className={`font-medium text-zinc-600 ${size === "md" ? (fullLabel ? "text-xs sm:text-sm" : "text-sm") : "text-xs"}`}>Chords</span>
      </button>
      {adding && (
        <div className="basis-full flex flex-wrap items-center gap-2 whitespace-normal max-sm:col-span-full">
          <input
            type="url"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste an Ultimate Guitar link…"
            className="min-w-0 flex-1 rounded-xl border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
            onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") close(); }}
            autoFocus
          />
          <button
            onClick={save}
            disabled={saving || !input.trim()}
            className="rounded-full bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button onClick={close} className="text-xs text-zinc-400 hover:text-zinc-600">
            Cancel
          </button>
          {error && <span className="basis-full text-xs text-red-500">{error}</span>}
        </div>
      )}
    </>
  );
}
