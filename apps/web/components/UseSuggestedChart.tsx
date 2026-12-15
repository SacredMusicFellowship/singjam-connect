"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Replaces a reported chart with the one the member suggested.
export default function UseSuggestedChart({ submissionId, url }: { submissionId: string; url: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function use() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/charts/${submissionId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "replace", url }),
    }).catch(() => null);
    if (res?.ok) return router.refresh();
    setBusy(false);
    setError((await res?.json().catch(() => null))?.error ?? "Couldn't save — try again");
  }

  return (
    <>
      <button onClick={use} disabled={busy} className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50">
        Use this chart
      </button>
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
    </>
  );
}
