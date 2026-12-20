"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CHART_REPORT_REASONS,
  SONG_REPORT_AREAS,
  songReportArea,
  songReportProblem,
  type ChartReportReason,
  type SongReportArea,
} from "@singjam/core";

const INPUT = "w-full rounded-xl border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400";
const LINK = "text-xs text-zinc-400 underline-offset-2 hover:text-zinc-600 hover:underline";

function Pill({ name, checked, onChange, children }: { name: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label
      className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium focus-within:ring-2 focus-within:ring-amber-400 ${checked ? "border-zinc-800 bg-zinc-800 text-white" : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100"}`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

// Anyone signed in can report a problem with any part of a song. A chord chart
// report goes to the chart's own review; everything else waits as a song report.
// Both land in the song editors' "Songs to review".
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
  const [area, setArea] = useState<SongReportArea | null>(null);
  const [reason, setReason] = useState<ChartReportReason | null>(null);
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (!isLoggedIn) return <Link href={signInHref} className={LINK}>Report a problem with this song</Link>;
  if (state === "sent") return <p className="text-xs text-zinc-500">Thanks — a song editor will take a look.</p>;
  if (!open) return <button onClick={() => setOpen(true)} className={LINK}>Report a problem with this song</button>;

  const chart = area === "chart";
  const ready = chart ? !!reason : !!area && !songReportProblem({ area, note, sourceUrl: link });

  function close() {
    setOpen(false);
    setArea(null);
    setReason(null);
    setNote("");
    setLink("");
    setError(null);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setState("sending");
    setError(null);
    const res = await fetch(chart ? `/api/songs/${songId}/charts/report` : `/api/songs/${songId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(chart ? { reason, note, suggestedUrl: link } : { area, note, sourceUrl: link }),
    }).catch(() => null);
    if (res?.ok) return setState("sent");
    setState("idle");
    setError((await res?.json().catch(() => null))?.error ?? "Couldn't send — try again");
  }

  const areas = SONG_REPORT_AREAS.filter((a) => a.key !== "chart" || hasChart);

  return (
    <form
      onSubmit={send}
      onKeyDown={(e) => { if (e.key === "Escape") close(); }}
      className="max-w-md space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3"
    >
      <fieldset>
        <legend className="mb-2 text-xs font-medium text-zinc-700">What&apos;s wrong?</legend>
        <div className="flex flex-wrap gap-2">
          {areas.map((a) => (
            <Pill key={a.key} name="area" checked={area === a.key} onChange={() => { setArea(a.key); setError(null); }}>
              {a.label}
            </Pill>
          ))}
        </div>
      </fieldset>
      {chart && (
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-zinc-700">What&apos;s wrong with the chart?</legend>
          <div className="flex flex-wrap gap-2">
            {CHART_REPORT_REASONS.map((r) => (
              <Pill key={r.key} name="reason" checked={reason === r.key} onChange={() => setReason(r.key)}>
                {r.label}
              </Pill>
            ))}
          </div>
        </fieldset>
      )}
      {area && (
        <>
          {chart ? (
            <input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Details (optional)" placeholder="Details (optional)" maxLength={300} className={INPUT} />
          ) : (
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label={songReportArea(area)!.prompt}
              placeholder={songReportArea(area)!.prompt}
              maxLength={1000}
              rows={3}
              className={INPUT}
            />
          )}
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            aria-label={chart ? "A better Ultimate Guitar link (optional)" : "Where you found it (optional link)"}
            placeholder={chart ? "A better Ultimate Guitar link (optional)" : "Where you found it (optional link)"}
            maxLength={500}
            className={INPUT}
          />
        </>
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
