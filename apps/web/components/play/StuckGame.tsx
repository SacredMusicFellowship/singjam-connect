"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  inferPlayer,
  probeDecades,
  STUCK_CONFIDENCE,
  STUCK_FEELINGS,
  STUCK_SOURCES,
  whatChanged,
  type StuckAnswer,
  type StuckCard,
  type StuckConfidence,
  type StuckFeeling,
  type StuckPlay,
  type StuckProfile,
  type StuckSource,
} from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { StuckReveal, StuckSearch, type StuckSongResult } from "./StuckSong";

const KEY = "singjam.stuck.v1";
type Mark = { at: string; plays: number; kind: "age" | "genres"; guess: string; right: boolean };
type Saved = { plays: StuckPlay[]; marks: Mark[] };
type Step = "search" | "reveal" | "how" | "cards" | "feeling" | "confidence" | "learned";
type Anchored = { year: number | null; timeless: boolean; genres: string[] };

const short = (tag: string) => tag.split(" / ")[0];
function reasonLabel(c: StuckCard): string {
  switch (c.reason) {
    case "artist": return "Same artist";
    case "form": return c.because ? `Another ${short(c.because).toLowerCase()}` : "The same kind of song";
    case "occasion": return c.because ? `${short(c.because)} too` : "Sung at the same times";
    case "culture": return c.because ? `Also ${c.because}` : "From the same place";
    case "genre": return "Same kind of music";
    case "years": return "From the same years";
    case "decade": return "From another decade";
    case "folk": return "A folk song to try";
  }
}
const CONFIDENCE_SAVED: Record<StuckConfidence, string> = { lead: "Lead", support: "Support", learn: "Learn" };

const chip = "min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 aria-pressed:border-amber-400 aria-pressed:bg-amber-400 aria-pressed:text-slate-900";
const h = "text-2xl font-bold leading-tight text-white outline-none sm:text-3xl";
const hint = "text-sm text-slate-300";
const go = "inline-flex min-h-11 items-center rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-400";
const skip = "min-h-11 text-sm font-semibold text-amber-400 hover:underline";

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && Array.isArray(raw.plays)) return { plays: raw.plays, marks: Array.isArray(raw.marks) ? raw.marks : [] };
  } catch {}
  return { plays: [], marks: [] };
}

const born = (p: StuckProfile) => (p.birth ? (p.birth.from === p.birth.to ? `${p.birth.from}` : `${p.birth.from}–${p.birth.to}`) : null);
const pct = (n: number) => `${Math.round(n * 100)}%`;

// Adds a song we don't have to the library through the usual add-song path,
// which starts its enrichment. Resolves to its id, or null if it couldn't be added.
async function addToLibrary(song: StuckSongResult): Promise<string | null> {
  const res = await fetch("/api/songs/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: song.title, artist: song.artist, spotify_url: song.spotify_url, release_year: song.year, confirmed: true }),
  }).catch(() => null);
  if (!res) return null;
  const d = await res.json().catch(() => ({}));
  return res.ok || res.status === 409 ? d.id ?? null : null;
}

export default function StuckGame() {
  const [saved, setSaved] = useState<Saved>({ plays: [], marks: [] });
  const [userId, setUserId] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("search");
  const [song, setSong] = useState<StuckSongResult | null>(null);
  const [cards, setCards] = useState<StuckCard[] | null>(null);
  const [anchored, setAnchored] = useState<Anchored | null>(null);
  const [i, setI] = useState(0);
  const [learned, setLearned] = useState<string[]>([]);
  const [repNote, setRepNote] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [fallback, setFallback] = useState<StuckSongResult[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const draft = useRef<Partial<StuckPlay>>({});
  const songId = useRef<Promise<string | null>>(Promise.resolve(null));

  useEffect(() => {
    setSaved(load());
    supabaseBrowser().auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
  }, []);
  useEffect(() => {
    if (step !== "search") return;
    fetch("/api/play/anchor").then((r) => r.json()).then((d) => setFallback(d.songs ?? [])).catch(() => {});
  }, [step]);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [step, i]);

  const year = new Date().getFullYear();
  const profile = inferPlayer(saved.plays, year);

  const persist = (next: Saved) => {
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  };

  const pick = (s: StuckSongResult) => {
    setSong(s);
    setCards(null);
    setAnchored(null);
    setI(0);
    setRepNote(null);
    draft.current = {};
    songId.current = s.id ? Promise.resolve(s.id) : userId ? addToLibrary(s) : Promise.resolve(null);
    setStep("reveal");
  };

  const chooseSource = async (source?: StuckSource) => {
    draft.current.source = source;
    setStep("cards");
    const id = await songId.current;
    const seen = saved.plays.flatMap((p) => [...p.cards.map((c) => c.id), ...(p.song.id ? [p.song.id] : [])]);
    fetch("/api/play/anchor", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id, artist: song!.artist, year: song!.year, source,
        probe: probeDecades(saved.plays, year, song!.year),
        liked: profile.genres.slice(0, 3).map((g) => g.name),
        exclude: seen,
      }),
    })
      .then((r) => r.json())
      .then((d) => { setCards(d.cards ?? []); setAnchored(d.song ?? null); })
      .catch(() => setCards([]));
  };

  const answer = (a: StuckAnswer) => {
    const next = cards!.map((c, n) => (n === i ? { ...c, answer: a } : c));
    setCards(next);
    if (i + 1 < next.length) setI(i + 1);
    else setStep("feeling");
  };

  const finish = async (confidence?: StuckConfidence) => {
    draft.current.confidence = confidence;
    const id = await songId.current;
    const play: StuckPlay = {
      at: new Date().toISOString(),
      song: { id, title: song!.title, artist: song!.artist, year: anchored?.year ?? null, timeless: anchored?.timeless ?? false, genres: anchored?.genres ?? [] },
      source: draft.current.source,
      feeling: draft.current.feeling,
      confidence,
      cards: cards ?? [],
    };
    const plays = [...saved.plays, play];
    setLearned(whatChanged(profile, inferPlayer(plays, year)));
    persist({ ...saved, plays });
    setStep("learned");

    if (!confidence) return;
    if (!userId) return setRepNote("signin");
    if (!id) return setRepNote("I couldn't add this song to the library, so it isn't in your repertoire yet.");
    const { error } = await supabaseBrowser()
      .from("user_songs")
      .upsert({ user_id: userId, song_id: id, confidence, updated_at: new Date().toISOString() }, { onConflict: "user_id,song_id" });
    setRepNote(error ? "Your repertoire didn't save. Try again from the song's page." : `Saved to your repertoire as ${CONFIDENCE_SAVED[confidence]}.`);
  };

  const mark = (kind: Mark["kind"], guess: string, right: boolean) =>
    persist({ ...saved, marks: [...saved.marks, { at: new Date().toISOString(), plays: saved.plays.length, kind, guess, right }] });

  const title = song ? `“${song.title}”` : "";
  let body: React.ReactNode;
  if (step === "search") {
    body = <StuckSearch fallback={fallback} onPick={pick} heading={heading} />;
  } else if (step === "reveal" && song) {
    const note = song.id
      ? saved.plays.length ? "Let's see where this one takes you." : undefined
      : userId ? "New to SingJam. I'm adding it to the library now." : "New to SingJam. Sign in and it joins the library.";
    body = <StuckReveal song={song} heading={heading} onNext={() => setStep("how")} note={note} />;
  } else if (step === "how") {
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>How do you know {title}?</h2>
        <div className="flex flex-wrap gap-2">
          {STUCK_SOURCES.map((s) => (
            <button key={s.id} type="button" className={chip} onClick={() => chooseSource(s.id)}>{s.label}</button>
          ))}
        </div>
        <div><button type="button" className={skip} onClick={() => chooseSource()}>Not sure</button></div>
      </>
    );
  } else if (step === "cards") {
    if (!cards) {
      body = <p className={hint} role="status">Finding songs that go with it…</p>;
    } else if (cards.length === 0) {
      body = (
        <>
          <h2 ref={heading} tabIndex={-1} className={h}>Nothing close to this one in the library yet.</h2>
          <div><button type="button" className={go} onClick={() => setStep("feeling")}>Keep going</button></div>
        </>
      );
    } else {
      const c = cards[i];
      body = (
        <>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{i + 1} of {cards.length}</span>
          <h2 ref={heading} tabIndex={-1} className={h}>Know it?</h2>
          <div key={c.id} className="grid min-h-36 content-center gap-1 rounded-2xl bg-white p-5 text-zinc-900">
            <span className="text-xs font-semibold text-amber-700">{reasonLabel(c)}</span>
            <span className="text-2xl font-bold leading-tight">{c.title}</span>
            <span className="text-zinc-500">{[c.artist, c.year].filter(Boolean).join(" · ")}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button type="button" className="min-h-12 rounded-xl bg-amber-400 font-semibold text-slate-900 hover:bg-amber-300" onClick={() => answer("love")}>Love it</button>
            <button type="button" className="min-h-12 rounded-xl bg-white/10 font-semibold text-white hover:bg-white/20" onClick={() => answer("know")}>Know it</button>
            <button type="button" className="min-h-12 rounded-xl bg-white/10 font-semibold text-white hover:bg-white/20" onClick={() => answer("new")}>New to me</button>
          </div>
        </>
      );
    }
  } else if (step === "feeling") {
    const pickFeeling = (f?: StuckFeeling) => { draft.current.feeling = f; setStep("confidence"); };
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>What does {title} do for you?</h2>
        <div className="flex flex-wrap gap-2">
          {STUCK_FEELINGS.map((f) => (
            <button key={f.id} type="button" className={chip} onClick={() => pickFeeling(f.id)}>{f.label}</button>
          ))}
        </div>
        <div><button type="button" className={skip} onClick={() => pickFeeling()}>Skip</button></div>
      </>
    );
  } else if (step === "confidence") {
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>How well do you know {title}?</h2>
        <div className="flex flex-wrap gap-2">
          {STUCK_CONFIDENCE.map((c) => (
            <button key={c.id} type="button" className={chip} onClick={() => finish(c.id)}>{c.label}</button>
          ))}
        </div>
        <div><button type="button" className={skip} onClick={() => finish()}>Skip</button></div>
      </>
    );
  } else if (step === "learned") {
    const last = saved.plays.at(-1);
    const answered = last?.cards.filter((c) => c.answer) ?? [];
    const knew = answered.filter((c) => c.answer !== "new").length;
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>{learned.length ? "What I picked up this time" : "Nothing new this time. My guesses held."}</h2>
        {learned.length > 0 && (
          <ul className="grid gap-2">
            {learned.map((l) => <li key={l} className="rounded-xl bg-white/10 px-4 py-3 text-white">{l}</li>)}
          </ul>
        )}
        {answered.length > 0 && <p className={hint}>You knew {knew} of the {answered.length} songs I dealt from “{last!.song.title}”.</p>}
        {repNote === "signin" ? (
          <p className={hint}><Link href="/auth?next=/play/stuck" className="font-semibold text-amber-400 hover:underline">Sign in</Link> to keep your songs in your repertoire.</p>
        ) : repNote ? <p className={hint} role="status">{repNote}</p> : null}
        <div><button type="button" className={go} onClick={() => setStep("search")}>Another song stuck?</button></div>
      </>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 px-5 py-8 sm:px-10 sm:py-12">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/20 via-transparent to-transparent" />
        <div className="relative grid max-w-2xl gap-5">
          <p className="text-sm font-semibold text-amber-400">Song stuck in your head · play {saved.plays.length + (step === "learned" ? 0 : 1)}</p>
          {body}
        </div>
      </div>
      {saved.plays.length > 0 && (step === "search" || step === "learned") && (
        <Profile profile={profile} saved={saved} mark={mark} onClear={() => (confirmClear ? (persist({ plays: [], marks: [] }), setConfirmClear(false)) : setConfirmClear(true))} confirmClear={confirmClear} />
      )}
    </div>
  );
}

function Profile({ profile, saved, mark, onClear, confirmClear }: { profile: StuckProfile; saved: Saved; mark: (k: Mark["kind"], g: string, r: boolean) => void; onClear: () => void; confirmClear: boolean }) {
  const age = born(profile);
  const top = profile.genres.slice(0, 3).map((g) => g.name).join(", ");
  const marked = (kind: Mark["kind"], guess: string) => saved.marks.some((m) => m.kind === kind && m.guess === guess && m.plays === saved.plays.length);
  const tallyMarks = (kind: Mark["kind"]) => {
    const ms = saved.marks.filter((m) => m.kind === kind);
    return ms.length ? `${ms.filter((m) => m.right).length} of ${ms.length} marked right` : null;
  };
  const Guess = ({ kind, label, guess, detail }: { kind: Mark["kind"]; label: string; guess: string | null; detail?: string }) => (
    <div className="grid gap-2 border-b border-zinc-100 py-4 last:border-b-0">
      <span className="text-sm text-zinc-500">{label}</span>
      <span className="text-lg font-semibold text-zinc-900">{guess ?? "Not enough to guess yet"}</span>
      {detail && <span className="text-sm text-zinc-500">{detail}</span>}
      {guess && (marked(kind, guess) ? (
        <span className="text-sm text-zinc-500">Thanks, noted.</span>
      ) : (
        <div className="flex gap-2">
          <button type="button" className="min-h-11 rounded-full border border-zinc-200 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-50" onClick={() => mark(kind, guess, true)}>Right</button>
          <button type="button" className="min-h-11 rounded-full border border-zinc-200 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-50" onClick={() => mark(kind, guess, false)}>Not quite</button>
        </div>
      ))}
    </div>
  );

  return (
    <section className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6" aria-labelledby="stuck-profile">
      <h2 id="stuck-profile" className="text-xl font-bold text-zinc-900">What I know about you so far</h2>
      <p className="text-sm text-zinc-500">From {profile.plays} song{profile.plays === 1 ? "" : "s"} stuck in your head. Kept in this browser only.</p>
      <div>
        <Guess kind="age" label="Born around" guess={age} detail={[profile.birth ? `from ${profile.birth.clues} clue${profile.birth.clues === 1 ? "" : "s"}` : null, tallyMarks("age")].filter(Boolean).join(" · ") || undefined} />
        <Guess kind="genres" label="Your kinds of music" guess={top || null} detail={tallyMarks("genres") ?? undefined} />
        <div className="grid gap-1 border-b border-zinc-100 py-4">
          <span className="text-sm text-zinc-500">Where your songs come from</span>
          <span className="text-zinc-900">{profile.sources.map((s) => `${STUCK_SOURCES.find((x) => x.id === s.id)!.label} · ${s.count}`).join(", ") || "Nothing yet"}</span>
        </div>
        <div className="grid gap-1 py-4">
          <span className="text-sm text-zinc-500">What your songs do for you</span>
          <span className="text-zinc-900">{profile.feelings.map((f) => `${STUCK_FEELINGS.find((x) => x.id === f.id)!.label} · ${f.count}`).join(", ") || "Nothing yet"}</span>
        </div>
      </div>
      <div className="grid gap-2">
        <h3 className="text-sm font-semibold text-zinc-900">Every song so far</h3>
        <ul className="grid gap-2">
          {saved.plays.map((p, n) => (
            <li key={p.at} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl bg-zinc-50 px-4 py-3">
              <span className="min-w-0 font-medium text-zinc-900">{p.song.title}{p.song.artist ? <span className="font-normal text-zinc-500"> · {p.song.artist}</span> : null}</span>
              <span className="whitespace-nowrap text-sm text-zinc-500">
                {[p.confidence ? CONFIDENCE_SAVED[p.confidence] : null, p.cards.some((c) => c.answer) ? `knew ${pct(profile.hitRates[n])} of its songs` : "no songs dealt"].filter(Boolean).join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="min-h-11 text-sm font-semibold text-zinc-500 hover:text-red-700 hover:underline" onClick={onClear}>{confirmClear ? "Tap again to clear every play" : "Start over"}</button>
      </div>
    </section>
  );
}
