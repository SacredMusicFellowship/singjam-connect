"use client";

import { useState } from "react";
import { formatJamTime, jamShareText } from "@singjam/core";

export default function ShareJamButton({
  path,
  name,
  startsAt,
  timezone,
}: {
  path: string;
  name: string;
  startsAt: string | null;
  timezone: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function share() {
    const url = `${window.location.origin}${path}`;
    setFailed(false);
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text: jamShareText(name, formatJamTime(startsAt, timezone)), url });
      } catch (e: any) {
        if (e?.name !== "AbortError") setFailed(true);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
    >
      <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15m0-3l-3-3m0 0l-3 3m3-3V15" />
      </svg>
      {copied ? "Link copied" : failed ? "Couldn't share" : "Share"}
    </button>
  );
}
