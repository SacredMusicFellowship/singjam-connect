"use client";

import { useState } from "react";
import { CHART_REPORT_REASONS, type ChartReportReason } from "@singjam/core";

const INPUT = "w-full rounded-xl border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400";

// Anyone signed in can report a chart. It stays on the song and goes into the
// song editors' review list.
export default function ReportChartButton({ songId }: { songId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ChartReportReason | null>(null);
  const [note, setNote] = useState("");
  const [suggestedUrl, setSuggestedUrl] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "sent") return <p className="text-xs text-zinc-500">Thanks — a song editor will take a look.</p>;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    setState("sending");
    setError(null);
    const res = await fetch(`/api/songs/${songId}/charts/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, note, suggestedUrl }),
    }).catch(() => null);
    if (res?.ok) return setState("sent");
    setState("idle");
    setError((await res?.json().catch(() => null))?.error ?? "Couldn't send — try again");
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-zinc-400 underline-offset-2 hover:text-zinc-600 hover:underline">
        Report a problem with this chart
      </button>
    );
  }

  return (
    <form
      onSubmit={send}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      className="max-w-md space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3"
    >
      <fieldset>
        <legend className="mb-2 text-xs font-medium text-zinc-700">What&apos;s wrong with this chart?</legend>
        <div className="flex flex-wrap gap-2">
          {CHART_REPORT_REASONS.map((r) => (
            <label
              key={r.key}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium focus-within:ring-2 focus-within:ring-amber-400 ${reason === r.key ? "border-zinc-800 bg-zinc-800 text-white" : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100"}`}
            >
              <input type="radio" name="reason" value={r.key} checked={reason === r.key} onChange={() => setReason(r.key)} className="sr-only" />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Details (optional)" placeholder="Details (optional)" maxLength={300} className={INPUT} />
      <input
        type="url"
        value={suggestedUrl}
        onChange={(e) => setSuggestedUrl(e.target.value)}
        aria-label="A better Ultimate Guitar link (optional)"
        placeholder="A better Ultimate Guitar link (optional)"
        maxLength={500}
        className={INPUT}
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!reason || state === "sending"}
          className="rounded-full bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
        >
          {state === "sending" ? "Sending…" : "Report"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-zinc-500 hover:text-zinc-700">Cancel</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
