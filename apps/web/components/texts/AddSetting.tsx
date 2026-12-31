"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseRecordingLink } from "@singjam/core";
import { useProfile } from "@/components/ProfileProvider";

// Another melody for these words, added from the text's own page: a recording
// of it tells us which melody it is, and who wrote it is checked against
// sources before it's saved (as when adding any song).
export default function AddSetting({ textId, title, path, tuneNames }: { textId: string; title: string; path: string; tuneNames: boolean }) {
  const router = useRouter();
  const { signedIn } = useProfile();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [composer, setComposer] = useState("");
  const [tune, setTune] = useState("");
  const [singer, setSinger] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; slug?: string | null } | null>(null);
  const recording = parseRecordingLink(link);

  if (!signedIn) {
    return (
      <p className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 text-center text-sm text-zinc-500">
        Sing it to another melody?{" "}
        <Link href={`/auth?next=${encodeURIComponent(path)}`} className="font-medium text-amber-700 hover:underline">Sign in to add it</Link>
      </p>
    );
  }
  if (!open) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 text-center">
        <p className="text-sm text-zinc-500">Sing it to another melody?</p>
        <button type="button" onClick={() => setOpen(true)} className="mt-2 rounded-full bg-zinc-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700">
          Add another setting
        </button>
      </div>
    );
  }

  async function add() {
    if (!recording) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/songs/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title, text_id: textId, confirmed: true,
        new_tune: { recording_url: recording.url, name: tuneNames ? tune.trim() : "" },
        writers_hint: composer.trim() || null,
        youtube_performer: singer.trim() || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) return router.push(`/songs/${json.slug ?? json.id}`);
    setError({ text: json.error ?? "Something went wrong. Please try again.", slug: res.status === 409 ? json.slug ?? json.id : null });
  }

  const input = "mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-amber-400";
  return (
    <section aria-labelledby="add-setting-heading" className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div>
        <h2 id="add-setting-heading" className="text-base font-semibold">Add another setting of {title}</h2>
        <p className="mt-0.5 text-xs text-zinc-500">A link to a recording tells us which melody it is. We'll fill in the rest.</p>
      </div>
      <label className="block text-sm font-medium text-zinc-700">
        Link to a recording <span className="text-red-500">*</span>
        <input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="A YouTube or Spotify link" className={input} />
        {link.trim() && !recording && <span className="mt-1 block text-xs font-normal text-amber-700">Paste a link to one YouTube video or Spotify track.</span>}
      </label>
      {recording?.kind === "youtube" && (
        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <iframe className="aspect-video w-full" src={`https://www.youtube.com/embed/${recording.id}`} title="The recording" allow="encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      )}
      <label className="block text-sm font-medium text-zinc-700">
        Who wrote the music? <span className="font-normal text-zinc-400">Optional</span>
        <input value={composer} onChange={(e) => setComposer(e.target.value)} maxLength={160} placeholder="e.g. Debbie Friedman" className={input} />
      </label>
      {tuneNames && (
        <label className="block text-sm font-medium text-zinc-700">
          Tune name <span className="font-normal text-zinc-400">Optional</span>
          <input value={tune} onChange={(e) => setTune(e.target.value)} maxLength={80} placeholder="e.g. Hyfrydol" className={input} />
        </label>
      )}
      {recording?.kind === "youtube" && (
        <label className="block text-sm font-medium text-zinc-700">
          Who sings it? <span className="font-normal text-zinc-400">Optional</span>
          <input value={singer} onChange={(e) => setSinger(e.target.value)} maxLength={80} className={input} />
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error.text}{error.slug && <> <Link prefetch={false} href={`/songs/${error.slug}`} className="font-medium text-amber-700 hover:underline">Open it</Link></>}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={add} disabled={!recording || busy} className="rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-400 disabled:opacity-50">
          {busy ? "Adding it…" : "Add this setting"}
        </button>
        <button type="button" onClick={() => { setOpen(false); setError(null); }} className="rounded-full border border-zinc-200 px-5 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-50">
          Cancel
        </button>
      </div>
    </section>
  );
}
