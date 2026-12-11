"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatGuideDate } from "../guideText";

export type GuideVersion = { version: number; note: string; savedAt: string; savedBy: string | null; kept: boolean };

type Props = { slug: string; body: string; version: number; history: GuideVersion[] };

export default function AssistantGuideEditor({ slug, body: savedBody, version, history }: Props) {
  const router = useRouter();
  const [body, setBody] = useState(savedBody);
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "preview" | number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const dirty = body.trim() !== savedBody.trim();

  useEffect(() => {
    setBody(savedBody);
    setNote("");
    setPreview(null);
  }, [version, savedBody]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function call(url: string, init: RequestInit) {
    const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
    return data;
  }

  async function save() {
    setBusy("save");
    setError(null);
    try {
      const data = await call(`/api/admin/assistant-guides/${slug}`, { method: "PUT", body: JSON.stringify({ body, note, version }) });
      setSaved(data.version);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  async function showPreview() {
    setBusy("preview");
    setError(null);
    try {
      const data = await call(`/api/admin/assistant-guides/${slug}/preview`, { method: "POST", body: JSON.stringify({ body, note }) });
      setPreview(data.text);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  async function load(v: number) {
    setBusy(v);
    setError(null);
    try {
      const data = await call(`/api/admin/assistant-guides/${slug}/versions/${v}`, { method: "GET" });
      setBody(data.body);
      setNote(`Back to version ${v}.`);
      setPreview(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  return (
    <div className="space-y-6">
      {saved !== null && <p className="text-sm text-emerald-700">Saved as version {saved}. Assistants read it from now on.</p>}

      {preview === null ? (
        <textarea
          aria-label="Guide rules"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          spellCheck
          className="h-[60vh] w-full rounded-2xl border border-zinc-200 bg-white p-4 font-mono text-sm leading-relaxed text-zinc-900 focus:border-zinc-400 focus:outline-none"
        />
      ) : (
        <pre
          aria-label="Preview"
          className="h-[60vh] w-full overflow-auto whitespace-pre-wrap rounded-2xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-sm leading-relaxed text-zinc-900"
        >
          {preview}
        </pre>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm">
          <span className="font-medium text-zinc-900">What changed</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Shown to assistants in the list of changes"
            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-400 focus:outline-none"
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => (preview === null ? showPreview() : setPreview(null))}
            disabled={busy !== null}
            className="whitespace-nowrap rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            {preview !== null ? "Back to editing" : busy === "preview" ? "Loading…" : "Preview"}
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy !== null || !dirty || !note.trim()}
            className="whitespace-nowrap rounded-full bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
          >
            {busy === "save" ? "Saving…" : `Save as version ${version + 1}`}
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Versions</h2>
        <div className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          {history.map((v) => (
            <div key={v.version} className="flex items-start justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900">
                  Version {v.version} · {formatGuideDate(v.savedAt)}
                  {v.savedBy && ` · ${v.savedBy}`}
                  {v.version === version && <span className="ml-2 text-xs font-normal text-zinc-500">Current</span>}
                </p>
                <p className="mt-0.5 whitespace-pre-line text-xs text-zinc-500">{v.note}</p>
              </div>
              {v.kept && v.version !== version && (
                <button
                  type="button"
                  onClick={() => load(v.version)}
                  disabled={busy !== null}
                  className="shrink-0 whitespace-nowrap rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                >
                  {busy === v.version ? "Loading…" : "Load into editor"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
