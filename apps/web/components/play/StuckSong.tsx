"use client";

import { useEffect, useRef, useState } from "react";
import type { StuckSong as Song } from "@/app/api/play/stuck/route";

export type { Song as StuckSongResult };

function Cover({ song, size }: { song: Song; size: "sm" | "lg" }) {
  const box = size === "lg" ? "h-24 w-24 rounded-xl sm:h-28 sm:w-28" : "h-12 w-12 rounded-lg";
  return song.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={song.image} alt="" className={`${box} flex-none object-cover`} />
  ) : (
    <span className={`${box} flex flex-none items-center justify-center bg-amber-100 text-amber-700`} aria-hidden="true">♪</span>
  );
}

export function StuckSearch({ fallback, onPick, heading }: { fallback: Song[]; onPick: (song: Song) => void; heading: React.Ref<HTMLHeadingElement> }) {
  const [q, setQ] = useState("");
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setSongs([]);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(() => {
      fetch(`/api/play/stuck?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => { setSongs(d.songs ?? []); setLoading(false); })
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const list = showFallback && !q.trim() ? fallback : songs;

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight text-white outline-none sm:text-4xl">What's the last song that got stuck in your head?</h2>
      <label className="sr-only" htmlFor="stuck-q">Song or artist</label>
      <input
        id="stuck-q"
        ref={input}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Start typing a song or artist"
        autoComplete="off"
        className="min-h-12 w-full rounded-xl border-0 bg-white px-4 text-base text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
      />
      {list.length > 0 && (
        <ul className={`grid gap-2 transition-opacity ${loading ? "opacity-60" : ""}`} aria-label="Songs">
          {list.map((song) => (
            <li key={`${song.id ?? song.spotify_url}-${song.title}`}>
              <button type="button" onClick={() => onPick(song)} className="flex w-full items-center gap-3 rounded-xl bg-white/10 p-2 pr-4 text-left text-white transition-colors hover:bg-white/20">
                <Cover song={song} size="sm" />
                <span className="grid min-w-0">
                  <span className="truncate font-semibold">{song.title}</span>
                  <span className="truncate text-sm text-slate-300">{[song.artist, song.year].filter(Boolean).join(" · ")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && !loading && songs.length === 0 && (
        <p className="text-sm text-slate-300">Nothing found. Try the artist's name, or a few words from the title.</p>
      )}
      {!q.trim() && !showFallback && (
        <div>
          <button type="button" className="min-h-11 text-sm font-semibold text-amber-400 hover:underline" onClick={() => setShowFallback(true)}>Can't think of one?</button>
        </div>
      )}
    </>
  );
}

export function StuckReveal({ song, onNext, heading }: { song: Song; onNext: () => void; heading: React.Ref<HTMLHeadingElement> }) {
  const [knowers, setKnowers] = useState<number | null>(null);

  useEffect(() => {
    if (!song.id) return;
    fetch(`/api/songs/${song.id}/count`).then((r) => r.json()).then((d) => setKnowers(d.count ?? 0)).catch(() => {});
  }, [song.id]);

  const line = !song.id
    ? "New to SingJam. Save your songbook at the end and it joins the library."
    : knowers === null ? "" : knowers === 0 ? "Nobody on SingJam has it in their songbook yet. You'd be the first." : `${knowers} ${knowers === 1 ? "person" : "people"} on SingJam know it too.`;

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold leading-tight text-white outline-none sm:text-3xl">Good one.</h2>
      <div className="flex items-center gap-4 rounded-2xl bg-white p-4 text-zinc-900 sm:p-5">
        <Cover song={song} size="lg" />
        <div className="grid min-w-0 gap-1">
          <span className="text-2xl font-bold leading-tight">{song.title}</span>
          <span className="text-zinc-500">{[song.artist, song.year].filter(Boolean).join(" · ")}</span>
          {line && <span className="text-sm text-amber-800">{line}</span>}
        </div>
      </div>
      <p className="text-sm text-slate-300">It's the first song in your songbook. Now let's find the rest. You know more than you think.</p>
      <div>
        <button type="button" onClick={onNext} className="inline-flex min-h-11 items-center rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-400">Let's go</button>
      </div>
    </>
  );
}
