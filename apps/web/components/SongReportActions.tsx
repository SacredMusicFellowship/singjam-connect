"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const BUTTON = "rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50";

// Fix the song in the editor first, then settle all its reports here at once.
// Every reporter is told the outcome, with the reply if there is one.
export default function SongReportActions({ songId }: { songId: string }) {
  const router = useRouter();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve(outcome: "fixed" | "dismissed") {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/songs/${songId}/reports/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcome, reply }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError((await res?.json().catch(() => null))?.error ?? "Couldn't save — try again");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:w-72">
      <input
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        aria-label="Reply to the reporters (optional)"
        placeholder="Reply to the reporters (optional)"
        maxLength={1000}
        className="rounded-xl border border-zinc-300 px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
      <div className="flex flex-wrap gap-2 sm:justify-end">
        <button onClick={() => resolve("fixed")} disabled={busy} className={BUTTON}>Fixed</button>
        <button onClick={() => resolve("dismissed")} disabled={busy} className={BUTTON}>Not a problem</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
