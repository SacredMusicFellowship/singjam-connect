"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseRecordingLink } from "@singjam/core";
import { useProfile } from "@/components/ProfileProvider";

// Other words sung to this melody, added from the tune's own page: the music
// is the tune's, and who wrote the words is checked against sources before
// it's saved (as when adding any song).
export default function AddWords({ tuneId, tune, path }: { tuneId: string; tune: string; path: string }) {
  const router = useRouter();
  const { signedIn } = useProfile();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [writer, setWriter] = useState("");
  const [link, setLink] = useState("");
  const [singer, setSinger] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; slug?: string | null } | null>(null);
  const recording = parseRecordingLink(link);
  const badLink = !!link.trim() && !recording;

  if (!signedIn) {
    return (
      <p className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 text-center text-sm text-zinc-500">
        Sing other words to this melody?{" "}
        <Link href={`/auth?next=${encodeURIComponent(path)}`} className="font-medium text-amber-700 hover:underline">Sign in to add them</Link>
      </p>
    );
  }
  if (!open) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 text-center">
        <p className="text-sm text-zinc-500">Sing other words to this melody?</p>
        <button type="button" onClick={() => setOpen(true)} className="mt-2 rounded-full bg-zinc-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700">
          Add other words
        </button>
      </div>
    );
  }

  async function add() {
    if (!title.trim() || badLink) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/songs/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(), tune_id: tuneId, confirmed: true,
        writers_hint: writer.trim() || null,
        recording_url: recording?.url ?? null,
        youtube_performer: recording?.kind === "youtube" ? singer.trim() || null : null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) return router.push(`/songs/${json.slug ?? json.id}`);
    setError({ text: json.error ?? "Something went wrong. Please try again.", slug: res.status === 409 ? json.slug ?? json.id : null });
  }

  const input = "mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-amber-400";
  return (
    <section aria-labelledby="add-words-heading" className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div>
        <h2 id="add-words-heading" className="text-base font-semibold">Add other words sung to {tune}</h2>
        <p className="mt-0.5 text-xs text-zinc-500">Tell us what the words are called. We'll fill in the rest.</p>
      </div>
      <label className="block text-sm font-medium text-zinc-700">
        Title of the words <span className="text-red-500">*</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="e.g. Lord of All Hopefulness" className={input} />
      </label>
      <label className="block text-sm font-medium text-zinc-700">
        Who wrote the words? <span className="font-normal text-zinc-400">Optional</span>
        <input value={writer} onChange={(e) => setWriter(e.target.value)} maxLength={160} placeholder="e.g. Jan Struther" className={input} />
      </label>
      <label className="block text-sm font-medium text-zinc-700">
        Link to a recording <span className="font-normal text-zinc-400">Optional</span>
        <input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="A YouTube or Spotify link" className={input} />
        {badLink && <span className="mt-1 block text-xs font-normal text-amber-700">Paste a link to one YouTube video or Spotify track.</span>}
      </label>
      {recording?.kind === "youtube" && (
        <>
          <div className="overflow-hidden rounded-xl border border-zinc-200">
            <iframe className="aspect-video w-full" src={`https://www.youtube.com/embed/${recording.id}`} title="The recording" allow="encrypted-media; picture-in-picture" allowFullScreen />
          </div>
          <label className="block text-sm font-medium text-zinc-700">
            Who sings it? <span className="font-normal text-zinc-400">Optional</span>
            <input value={singer} onChange={(e) => setSinger(e.target.value)} maxLength={80} className={input} />
          </label>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error.text}{error.slug && <> <Link prefetch={false} href={`/songs/${error.slug}`} className="font-medium text-amber-700 hover:underline">Open it</Link></>}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={add} disabled={!title.trim() || badLink || busy} className="rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-400 disabled:opacity-50">
          {busy ? "Adding them…" : "Add these words"}
        </button>
        <button type="button" onClick={() => { setOpen(false); setError(null); }} className="rounded-full border border-zinc-200 px-5 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-50">
          Cancel
        </button>
      </div>
    </section>
  );
}
