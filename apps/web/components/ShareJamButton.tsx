"use client";

import { useState } from "react";
import { formatJamTime, jamShareText, shareMessage } from "@singjam/core";
import { cancelJamInviteLink, createJamInviteLink } from "@/lib/jamInviteLink";

// Phones get the share sheet. Wider screens copy the link, as the invite
// panel's "Copy link" does: a desktop share sheet (macOS has one) offers
// AirDrop and Notes, not the messaging apps people would pick on a phone.
const PHONE_WIDTH = "(max-width: 767px)";

/**
 * A public jam shares its page. A private jam shares a tracked invite link
 * instead, so the host sees who invited whom and their guest-invite setting
 * holds; pass inviteJamId for that.
 */
export default function ShareJamButton({
  path,
  name,
  startsAt,
  timezone,
  inviteJamId,
}: {
  path: string;
  name: string;
  startsAt: string | null;
  timezone: string | null;
  inviteJamId?: string;
}) {
  const [status, setStatus] = useState<"idle" | "busy" | "copied" | "failed">("idle");

  function flash(next: "copied" | "failed") {
    setStatus(next);
    setTimeout(() => setStatus("idle"), 2000);
  }

  async function linkToShare(): Promise<{ url: string; message: string; inviteId?: string } | null> {
    if (!inviteJamId) {
      const url = `${window.location.origin}${path}`;
      return { url, message: shareMessage(jamShareText(name, formatJamTime(startsAt, timezone)), url) };
    }
    setStatus("busy");
    const result = await createJamInviteLink(inviteJamId);
    setStatus("idle");
    return "error" in result ? null : result.link;
  }

  async function share() {
    const link = await linkToShare();
    if (!link) return flash("failed");
    if (navigator.share && window.matchMedia(PHONE_WIDTH).matches) {
      try {
        await navigator.share({ text: link.message });
      } catch (e: any) {
        if (e?.name === "AbortError") {
          if (inviteJamId && link.inviteId) cancelJamInviteLink(inviteJamId, link.inviteId);
        } else {
          flash("failed");
        }
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(link.url);
      flash("copied");
    } catch {
      flash("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      disabled={status === "busy"}
      className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
    >
      <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15m0-3l-3-3m0 0l-3 3m3-3V15" />
      </svg>
      {status === "copied" ? "Link copied" : status === "failed" ? "Couldn't share" : "Share"}
    </button>
  );
}
