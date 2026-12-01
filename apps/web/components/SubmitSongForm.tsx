"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ADD_HINT_FIELDS, addHintField, addSongSpellingNote, isVersionLink, KNOWN_AS, loadAddHintSuggestions, parseRecordingLink, suggestNames,
  type AddHintField, type KnownAs,
} from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";

type Match = {
  title: string;
  artist: string | null;
  artist_known?: boolean;
  spotify_url: string | null;
  release_year: number | null;
  youtube_id: string | null;
  youtube_official: boolean;
  existing: { id: string; slug: string | null; title: string; display_artist: string | null; match: "same" | "possible" } | null;
  // The found song's text, when we hold it, with one song per tune.
  text?: { text_id: string; tunes: TextTune[] } | null;
};

type TextTune = { id: string; slug: string | null; title: string; display_artist: string | null; tune: string | null };
type NewTune = { recording_url: string; name: string };

type Step =
  | { type: "input" }
  | { type: "looking-up" }
  | { type: "preview"; match: Match }
  | { type: "submitting" };

function spotifyTrackId(url: string | null): string | null {
  if (!url) return null;
  return url.match(/\/track\/([a-zA-Z0-9]+)/)?.[1] ?? null;
}

// `defaultTitle` is what the visitor searched for, taken when the form opens.
// With `onAdded` (a set's Add songs), the form starts open and hands back the
// song it added, or the one already in the library, instead of opening it.
// `setId` lets enrichment use that set's jam tags as context.
export type AddedSong = { id: string; title: string; display_artist: string | null };

export default function SubmitSongForm({ defaultTitle = "", defaultArtist = "", defaultVersionUrl = "", onAdded, onCancel, setId }: {
  defaultTitle?: string;
  // From the search box: "Title - Artist", or a pasted link and what it names.
  defaultArtist?: string;
  defaultVersionUrl?: string;
  setId?: string;
  onAdded?: (song: AddedSong) => void;
  onCancel?: () => void;
} = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(!!onAdded);
  const [title, setTitle] = useState(defaultTitle);
  const [artist, setArtist] = useState(defaultArtist);
  const [knownAs, setKnownAs] = useState<KnownAs | null>(null);
  const [hint, setHint] = useState("");
  const [versionUrl, setVersionUrl] = useState(defaultVersionUrl);
  const [firstLine, setFirstLine] = useState("");
  const [step, setStep] = useState<Step>({ type: "input" });
  const [addingTune, setAddingTune] = useState(false);
  const [newTune, setNewTune] = useState<NewTune>({ recording_url: "", name: "" });
  const [error, setError] = useState<string | null>(null);

  // Fields still showing the search box's last defaults follow new ones (a pasted
  // link's title arrives a moment later); anything the member typed stays.
  const defaults = useRef({ title: defaultTitle, artist: defaultArtist, versionUrl: defaultVersionUrl });
  useEffect(() => {
    const was = defaults.current;
    setTitle((t) => (t === was.title ? defaultTitle : t));
    setArtist((a) => (a === was.artist ? defaultArtist : a));
    setVersionUrl((v) => (v === was.versionUrl ? defaultVersionUrl : v));
    defaults.current = { title: defaultTitle, artist: defaultArtist, versionUrl: defaultVersionUrl };
  }, [defaultTitle, defaultArtist, defaultVersionUrl]);

  function reset() {
    setStep({ type: "input" });
    setError(null);
    setAddingTune(false);
    setNewTune({ recording_url: "", name: "" });
  }

  // Only the field the answer shows is sent: the artist for a recording (or no answer), otherwise the answer's own field.
  const field = addHintField(knownAs);
  const sentArtist = field === "artist" ? artist.trim() : "";
  const version = isVersionLink(versionUrl) ? versionUrl.trim() : null;

  const typed = (): Match => ({
    title: title.trim(), artist: sentArtist || null, spotify_url: null, release_year: null, youtube_id: null, youtube_official: false, existing: null,
  });

  async function lookup() {
    if (!title.trim()) return;
    setError(null);
    setStep({ type: "looking-up" });
    const params = new URLSearchParams({ title: title.trim() });
    if (sentArtist) params.set("artist", sentArtist);
    if (version) params.set("link", version);
    try {
      const res = await fetch(`/api/songs/lookup?${params}`);
      setStep({ type: "preview", match: res.ok ? await res.json() : typed() });
    } catch {
      setStep({ type: "preview", match: typed() });
    }
  }

  async function submit(match: Match, addAnyway = false, newTune?: NewTune) {
    setError(null);
    setStep({ type: "submitting" });
    const res = await fetch("/api/songs/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...match, confirmed: true, add_anyway: addAnyway, new_tune: newTune ?? null,
        known_as: knownAs, hint: field === "artist" ? null : hint.trim() || null, version_url: version,
        first_line_hint: firstLine.trim() || null, set_id: setId ?? null,
      }),
    });
    const json = await res.json();
    if (onAdded && (res.ok || (res.status === 409 && json.id))) {
      const existing = res.ok ? null : match.existing;
      onAdded({ id: json.id, title: existing?.title ?? match.title, display_artist: existing ? existing.display_artist : match.artist });
      return;
    }
    if (res.status === 409) {
      setError("This song is already in our library.");
      setStep({ type: "preview", match });
      if (json.slug) setTimeout(() => router.push(`/songs/${json.slug}`), 1500);
      return;
    }
    if (!res.ok) {
      setError(json.error ?? "Something went wrong. Please try again.");
      setStep({ type: "preview", match });
      return;
    }
    router.push(`/songs/${json.slug}`);
  }

  if (!open) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 text-center">
        <p className="text-sm text-zinc-500">Can't find your song?</p>
        <button
          onClick={() => {
            setOpen(true);
            if (!title.trim()) setTitle(defaultTitle);
            if (!artist.trim()) setArtist(defaultArtist);
            if (!versionUrl.trim()) setVersionUrl(defaultVersionUrl);
          }}
          className="mt-2 rounded-full bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 transition-colors"
        >
          Add a missing song
        </button>
      </div>
    );
  }

  const isInput = step.type === "input";
  const isLookingUp = step.type === "looking-up";
  const isPreview = step.type === "preview";
  const isSubmitting = step.type === "submitting";
  const busy = isLookingUp || isSubmitting;
  const tunes = step.type === "preview" && step.match.text?.tunes.length ? step.match.text.tunes : null;

  return (
    // In a set's Add songs it sits inside that panel, so it draws no box of its own.
    <div className={onAdded ? "space-y-4 pt-2" : "rounded-2xl border border-zinc-200 bg-white p-5 space-y-4"}>
      <div>
        <h2 className="text-base font-semibold">Add a missing song</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          {onAdded
            ? "We'll look it up, add it to the library and put it in this set."
            : "We'll look it up and add it to the library. It'll be available for you to add to your repertoire straight away."}
        </p>
      </div>

      <div>
        <label htmlFor="add-song-title" className="block text-sm font-medium text-zinc-700 mb-1">
          Song title <span className="text-red-500">*</span>
        </label>
        <input
          id="add-song-title"
          value={title}
          onChange={(e) => { setTitle(e.target.value); reset(); }}
          disabled={busy}
          placeholder="e.g. Proud Mary"
          className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent disabled:opacity-50"
        />
      </div>

      <KnownAsChoice knownAs={knownAs} disabled={busy} onKnownAs={(v) => { setKnownAs(v); reset(); }} />

      <HintField
        field={field}
        value={field === "artist" ? artist : hint}
        disabled={busy}
        onChange={(v) => { if (field === "artist") setArtist(v); else setHint(v); reset(); }}
      />

      <div>
        <label htmlFor="add-song-version" className="block text-sm font-medium text-zinc-700 mb-1">
          A version you sing it like <span className="font-normal text-zinc-400">Optional</span>
        </label>
        <input
          id="add-song-version"
          value={versionUrl}
          onChange={(e) => { setVersionUrl(e.target.value); reset(); }}
          disabled={busy}
          inputMode="url"
          placeholder="A YouTube, Spotify, Hymnary or Dil Beyti link"
          className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent disabled:opacity-50"
        />
        {versionUrl.trim() && !version && (
          <p className="mt-1 text-xs text-amber-700">Paste a link to one YouTube video, Spotify track or score page.</p>
        )}
      </div>

      {isLookingUp && <p className="text-xs text-zinc-400">Looking it up…</p>}

      {isSubmitting && <p className="text-xs text-zinc-400">Adding it to the library…</p>}

      {step.type === "preview" && (tunes ? (
        <TuneChoice
          tunes={tunes}
          onPick={onAdded ? (t) => onAdded({ id: t.id, title: t.title, display_artist: t.display_artist }) : undefined}
          adding={addingTune}
          onAdding={setAddingTune}
          newTune={newTune}
          onNewTune={setNewTune}
          onAddTune={() => submit(step.match, true, newTune)}
        />
      ) : (
        <MatchPreview match={step.match} typedArtist={sentArtist} />
      ))}

      {step.type === "preview" && !tunes && step.match.existing?.match !== "same" && (
        <FirstLineHint firstLine={firstLine} onFirstLine={setFirstLine} />
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {(isInput || isPreview) && (
          <>
            {isInput && (
              <button
                onClick={lookup}
                disabled={!title.trim()}
                className="rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
              >
                Look up
              </button>
            )}

            {step.type === "preview" && step.match.existing && onAdded && !tunes && (
              <button
                onClick={() => { const e = step.match.existing!; onAdded({ id: e.id, title: e.title, display_artist: e.display_artist }); }}
                className="rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-400 transition-colors"
              >
                Add it to the set
              </button>
            )}

            {step.type === "preview" && step.match.existing?.match === "possible" && (!tunes || !!sentArtist) && (
              <button
                onClick={() => submit(step.match, true)}
                className="rounded-full border border-zinc-200 px-5 py-2 text-sm text-zinc-500 hover:bg-zinc-50 transition-colors"
              >
                It&apos;s a different song — add it
              </button>
            )}

            {step.type === "preview" && !step.match.existing && (
              <>
                <button
                  onClick={() => submit(step.match)}
                  className="rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-400 transition-colors"
                >
                  {step.match.youtube_id || step.match.spotify_url ? "Yes, that's the song — add it" : "Add song"}
                </button>
                {(step.match.youtube_id || step.match.spotify_url) && (
                  <button
                    onClick={() => submit(typed())}
                    className="rounded-full border border-zinc-200 px-5 py-2 text-sm text-zinc-500 hover:bg-zinc-50 transition-colors"
                  >
                    Not it — add what I typed
                  </button>
                )}
              </>
            )}

            <button
              onClick={() => { setOpen(false); setTitle(""); setArtist(""); setKnownAs(null); setHint(""); setVersionUrl(""); setFirstLine(""); reset(); onCancel?.(); }}
              className="rounded-full border border-zinc-200 px-5 py-2 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// How the person knows the song tells enrichment where to look.
function KnownAsChoice({ knownAs, disabled, onKnownAs }: { knownAs: KnownAs | null; disabled: boolean; onKnownAs: (v: KnownAs | null) => void }) {
  return (
    <div>
      <p id="known-as-label" className="text-sm font-medium text-zinc-700">
        How do you know it? <span className="font-normal text-zinc-400">Optional</span>
      </p>
      <div role="group" aria-labelledby="known-as-label" className="mt-1.5 flex flex-wrap gap-2">
        {KNOWN_AS.map((k) => (
          <button
            key={k.value}
            type="button"
            disabled={disabled}
            aria-pressed={knownAs === k.value}
            onClick={() => onKnownAs(knownAs === k.value ? null : k.value)}
            className={`rounded-full border px-3 py-1 text-sm transition-colors disabled:opacity-50 ${
              knownAs === k.value ? "border-amber-500 bg-amber-500 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-amber-300"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// The one field an answer brings up, suggesting names we already hold as the person types.
function HintField({ field, value, disabled, onChange }: { field: AddHintField; value: string; disabled: boolean; onChange: (v: string) => void }) {
  const [names, setNames] = useState<Record<string, string[]>>({});
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (field === "artist" || names[field]) return;
    loadAddHintSuggestions(supabaseBrowser(), field)
      .then((list) => setNames((n) => ({ ...n, [field]: list })))
      .catch(() => setNames((n) => ({ ...n, [field]: [] })));
  }, [field, names]);
  const { label, placeholder } = ADD_HINT_FIELDS[field];
  const suggestions = focused ? suggestNames(names[field] ?? [], value) : [];
  const id = `add-song-${field}`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-zinc-700 mb-1">
        {label} <span className="font-normal text-zinc-400">Optional</span>
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        disabled={disabled}
        maxLength={80}
        autoComplete="off"
        placeholder={placeholder}
        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent disabled:opacity-50"
      />
      {suggestions.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-2" aria-label={`${label} suggestions`}>
          {suggestions.map((name) => (
            <button
              key={name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onChange(name)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-600 hover:border-amber-300"
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// An optional detail that helps enrichment get the words right; skipping it
// adds the song exactly as before.
function FirstLineHint({ firstLine, onFirstLine }: { firstLine: string; onFirstLine: (v: string) => void }) {
  return (
    <div className="space-y-1.5 rounded-xl bg-zinc-50 p-3">
      <label htmlFor="add-song-first-line" className="block text-sm font-medium text-zinc-700">
        How does it start? <span className="font-normal text-zinc-400">Optional</span>
      </label>
      <input
        id="add-song-first-line"
        value={firstLine}
        onChange={(e) => onFirstLine(e.target.value)}
        maxLength={200}
        placeholder="The first line, if you know it"
        className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
      />
      <p className="text-xs text-zinc-500">Helps us fill in the right writers, words and details.</p>
    </div>
  );
}

// The words are already here, one song per tune. Pick the tune you sing, or add
// yours with a recording of it, which is how we know which melody it is.
function TuneChoice({ tunes, onPick, adding, onAdding, newTune, onNewTune, onAddTune }: {
  tunes: TextTune[];
  onPick?: (t: TextTune) => void;
  adding: boolean;
  onAdding: (v: boolean) => void;
  newTune: NewTune;
  onNewTune: (t: NewTune) => void;
  onAddTune: () => void;
}) {
  const linkOk = !!parseRecordingLink(newTune.recording_url);
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-700">
        <span className="font-medium">{tunes[0].title}</span> is already in the library. Which tune do you sing it to?
      </p>
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200">
        {tunes.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="min-w-0 text-sm text-zinc-800">
              {t.tune ?? <span className="text-zinc-500">Tune not named</span>}
              {t.display_artist && <span className="text-zinc-500"> · {t.display_artist}</span>}
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <Link href={`/songs/${t.slug ?? t.id}`} className="text-sm font-medium text-amber-600 hover:text-amber-500">
                Open
              </Link>
              {onPick && (
                <button
                  type="button"
                  onClick={() => onPick(t)}
                  className="rounded-full bg-amber-500 px-3 py-1 text-sm font-semibold text-white hover:bg-amber-400 transition-colors"
                >
                  Add this one
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="space-y-3 rounded-xl bg-zinc-50 p-3">
          <div>
            <label htmlFor="add-tune-link" className="block text-sm font-medium text-zinc-700">
              Link to a recording of your tune <span className="text-red-500">*</span>
            </label>
            <input
              id="add-tune-link"
              value={newTune.recording_url}
              onChange={(e) => onNewTune({ ...newTune, recording_url: e.target.value })}
              placeholder="A YouTube or Spotify link"
              inputMode="url"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
            />
            {newTune.recording_url.trim() && !linkOk && (
              <p className="mt-1 text-xs text-amber-700">Paste a link to one YouTube video or Spotify track.</p>
            )}
          </div>
          <div>
            <label htmlFor="add-tune-name" className="block text-sm font-medium text-zinc-700">
              Tune name <span className="font-normal text-zinc-400">Optional</span>
            </label>
            <input
              id="add-tune-name"
              value={newTune.name}
              onChange={(e) => onNewTune({ ...newTune, name: e.target.value })}
              maxLength={80}
              placeholder="Its name or composer, if you know it"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
            />
          </div>
          <button
            type="button"
            onClick={onAddTune}
            disabled={!linkOk}
            className="rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
          >
            Add this tune
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onAdding(true)}
          className="rounded-full border border-zinc-200 px-5 py-2 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors"
        >
          I sing it to a different tune
        </button>
      )}
    </div>
  );
}

function MatchPreview({ match, typedArtist }: { match: Match; typedArtist: string }) {
  const trackId = spotifyTrackId(match.spotify_url);
  const note = addSongSpellingNote(typedArtist, match);
  return (
    <div className="space-y-2">
      {match.existing ? (
        <p className="text-sm text-zinc-700">
          Already in the library: <span className="font-medium">{match.existing.title}</span>
          {match.existing.display_artist && <span className="text-zinc-500"> · {match.existing.display_artist}</span>}
          <Link href={`/songs/${match.existing.slug ?? match.existing.id}`} className="ml-2 font-medium text-amber-600 hover:text-amber-500">
            Open it
          </Link>
        </p>
      ) : (
        <p className="text-sm text-zinc-700">
          Is this the song? <span className="font-medium">{match.title}</span>
          {match.artist && <span className="text-zinc-500"> · {match.artist}</span>}
        </p>
      )}
      {note && (
        <p role={note.tone === "warning" ? "alert" : undefined} className={note.tone === "warning" ? "rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800" : "text-xs text-zinc-500"}>
          {note.text}
        </p>
      )}
      {match.youtube_id ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <iframe
            className="aspect-video w-full"
            src={`https://www.youtube.com/embed/${match.youtube_id}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : trackId ? (
        <div className="overflow-hidden rounded-xl">
          <iframe
            src={`https://open.spotify.com/embed/track/${trackId}?utm_source=generator`}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="border-0"
          />
        </div>
      ) : (
        <p className="text-xs text-zinc-400">No recording found to preview — you can still add the song.</p>
      )}
    </div>
  );
}
