"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CHART_REPORT_REASONS,
  SONG_REPORT_AREAS,
  songReportAreas,
  songReportPrompt,
  songReportProblem,
  type ChartReportReason,
  type SongReportArea,
} from "@singjam/core";

const INPUT = "w-full rounded-xl border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400";
const LINK = "text-xs text-zinc-400 underline-offset-2 hover:text-zinc-600 hover:underline";

function Pill({ type, name, checked, onChange, children }: { type: "checkbox" | "radio"; name: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label
      className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium focus-within:ring-2 focus-within:ring-amber-400 ${checked ? "border-zinc-800 bg-zinc-800 text-white" : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100"}`}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

async function post(path: string, body: unknown): Promise<string | null> {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (res?.ok) return null;
  return (await res?.json().catch(() => null))?.error ?? "Couldn't send — try again";
}

// Anyone signed in can report problems with any parts of a song at once. The chord
// chart goes to the chart's own review; the rest is one song report. Both land in
// the song editors' "Songs to review".
export default function ReportSongButton({
  songId,
  hasChart,
  isLoggedIn,
  signInHref,
}: {
  songId: string;
  hasChart: boolean;
  isLoggedIn: boolean;
  signInHref: string;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<SongReportArea[]>([]);
  const [reason, setReason] = useState<ChartReportReason | null>(null);
  const [chartNote, setChartNote] = useState("");
  const [chartLink, setChartLink] = useState("");
  const [note, setNote] = useState("");
  const [source, setSource] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (!isLoggedIn) return <Link prefetch={false} href={signInHref} className={LINK}>Report a problem with this song</Link>;
  if (state === "sent") return <p className="text-xs text-zinc-500">Thanks — a song editor will take a look.</p>;
  if (!open) return <button onClick={() => setOpen(true)} className={LINK}>Report a problem with this song</button>;

  const chart = picked.includes("chart");
  const areas = songReportAreas(picked);
  const ready = picked.length > 0 && (!chart || !!reason) && (!areas.length || !songReportProblem({ areas, note, sourceUrl: source }));

  function toggle(key: SongReportArea) {
    setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    setError(null);
  }

  function close() {
    setOpen(false);
    setPicked([]);
    setReason(null);
    setChartNote("");
    setChartLink("");
    setNote("");
    setSource("");
    setError(null);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setState("sending");
    setError(null);
    // Each part is sent on its own; one that goes through is taken off the form,
    // so trying again doesn't send it twice.
    if (chart) {
      const failed = await post(`/api/songs/${songId}/charts/report`, { reason, note: chartNote, suggestedUrl: chartLink });
      if (failed) return (setState("idle"), setError(failed));
      setPicked((prev) => prev.filter((k) => k !== "chart"));
    }
    if (areas.length) {
      const failed = await post(`/api/songs/${songId}/report`, { areas, note, sourceUrl: source });
      if (failed) return (setState("idle"), setError(failed));
    }
    setState("sent");
  }

  const choices = SONG_REPORT_AREAS.filter((a) => a.key !== "chart" || hasChart);

  return (
    <form
      onSubmit={send}
      onKeyDown={(e) => { if (e.key === "Escape") close(); }}
      className="max-w-md space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3"
    >
      <fieldset>
        <legend className="mb-2 text-xs font-medium text-zinc-700">What&apos;s wrong? Choose all that apply.</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((a) => (
            <Pill key={a.key} type="checkbox" name="areas" checked={picked.includes(a.key)} onChange={() => toggle(a.key)}>
              {a.label}
            </Pill>
          ))}
        </div>
      </fieldset>
      {chart && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-xs font-medium text-zinc-700">What&apos;s wrong with the chord chart?</legend>
          <div className="flex flex-wrap gap-2">
            {CHART_REPORT_REASONS.map((r) => (
              <Pill key={r.key} type="radio" name="reason" checked={reason === r.key} onChange={() => setReason(r.key)}>
                {r.label}
              </Pill>
            ))}
          </div>
          <input value={chartNote} onChange={(e) => setChartNote(e.target.value)} aria-label="Details about the chart (optional)" placeholder="Details about the chart (optional)" maxLength={300} className={INPUT} />
          <input
            type="url"
            value={chartLink}
            onChange={(e) => setChartLink(e.target.value)}
            aria-label="A better Ultimate Guitar link (optional)"
            placeholder="A better Ultimate Guitar link (optional)"
            maxLength={500}
            className={INPUT}
          />
        </fieldset>
      )}
      {areas.length > 0 && (
        <div className="space-y-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label={songReportPrompt(areas)}
            placeholder={songReportPrompt(areas)}
            maxLength={1000}
            rows={3}
            className={INPUT}
          />
          <input
            type="url"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            aria-label="Where you found it (optional link)"
            placeholder="Where you found it (optional link)"
            maxLength={500}
            className={INPUT}
          />
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!ready || state === "sending"}
          className="rounded-full bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
        >
          {state === "sending" ? "Sending…" : "Report"}
        </button>
        <button type="button" onClick={close} className="text-xs text-zinc-500 hover:text-zinc-700">Cancel</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
