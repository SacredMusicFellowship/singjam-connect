"use client";

import { useEffect, useId, useState } from "react";
import { UNKNOWN_RECORDING_ARTIST } from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";

// Asks who sings a video when its channel and title don't say, starting from
// the uploader's name and suggesting artists we already have as the editor types.
export default function PerformerPrompt({
  initialName,
  saving,
  onSave,
  onCancel,
}: {
  initialName: string;
  saving: boolean;
  onSave: (performer: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const listId = useId();

  useEffect(() => {
    const q = name.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    let stale = false;
    const timer = setTimeout(async () => {
      const { data } = await supabaseBrowser()
        .from("artists")
        .select("name")
        .ilike("name", `%${q.replace(/[\\%_]/g, "\\$&")}%`)
        .neq("name", UNKNOWN_RECORDING_ARTIST)
        .order("name")
        .limit(8);
      if (!stale) setSuggestions((data ?? []).map((a) => a.name));
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [name]);

  return (
    <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5">
      <label className="block text-xs font-medium text-zinc-700">
        Who sings this video?
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onSave(name); if (e.key === "Escape") onCancel(); }}
          list={listId}
          autoFocus
          className="mt-1 block w-full rounded-xl border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-normal focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
        />
        <datalist id={listId}>
          {suggestions.map((s) => <option key={s} value={s} />)}
        </datalist>
      </label>
      <p className="text-xs text-zinc-500">We couldn’t tell from the video. Leave it blank if nobody knows.</p>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onSave(name)}
          disabled={saving}
          className="rounded-full bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button onClick={onCancel} className="text-xs text-zinc-400 hover:text-zinc-600">Cancel</button>
      </div>
    </div>
  );
}
