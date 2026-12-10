"use client";

import { useEffect, useRef, useState } from "react";
import {
  inferPlayer,
  nextQuestion,
  STUCK_FEELINGS,
  STUCK_SOURCES,
  STUCK_STAGES,
  whatChanged,
  type StuckAnswer,
  type StuckCard,
  type StuckFeeling,
  type StuckPlay,
  type StuckProfile,
  type StuckReason,
  type StuckSource,
  type StuckStage,
} from "@singjam/core";
import { StuckReveal, StuckSearch, type StuckSongResult } from "./StuckSong";

const KEY = "singjam.stuck.v1";
type Mark = { at: string; plays: number; kind: "age" | "genres"; guess: string; right: boolean };
type Saved = { plays: StuckPlay[]; marks: Mark[] };
type Step = "search" | "reveal" | "feeling" | "ask" | "cards" | "learned";

const REASON: Record<StuckReason, string> = {
  artist: "Same artist",
  genre: "Same kind of music",
  feeling: "Same feeling",
  years: "From the same years",
  folk: "A folk song that does the same thing",
};

const chip = "min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 aria-pressed:border-amber-400 aria-pressed:bg-amber-400 aria-pressed:text-slate-900";
const h = "text-2xl font-bold leading-tight text-white outline-none sm:text-3xl";
const hint = "text-sm text-slate-300";
const go = "inline-flex min-h-11 items-center rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-400";
const ghost = "inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10";

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && Array.isArray(raw.plays)) return { plays: raw.plays, marks: Array.isArray(raw.marks) ? raw.marks : [] };
  } catch {}
  return { plays: [], marks: [] };
}

const born = (p: StuckProfile) => (p.birth ? (p.birth.from === p.birth.to ? `${p.birth.from}` : `${p.birth.from}–${p.birth.to}`) : null);
const pct = (n: number) => `${Math.round(n * 100)}%`;

export default function StuckGame() {
  const [saved, setSaved] = useState<Saved>({ plays: [], marks: [] });
  const [step, setStep] = useState<Step>("search");
  const [song, setSong] = useState<StuckSongResult | null>(null);
  const [feeling, setFeeling] = useState<StuckFeeling | null>(null);
  const [question, setQuestion] = useState<"stage" | "source">("stage");
  const [cards, setCards] = useState<StuckCard[] | null>(null);
  const [genres, setGenres] = useState<string[]>([]);
  const [i, setI] = useState(0);
  const [learned, setLearned] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const draft = useRef<Partial<StuckPlay>>({});

  useEffect(() => setSaved(load()), []);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [step, i]);

  const year = new Date().getFullYear();
  const profile = inferPlayer(saved.plays, year);

  const persist = (next: Saved) => {
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  };

  const pick = (s: StuckSongResult) => {
    setSong(s);
    setFeeling(null);
    setCards(null);
    setI(0);
    draft.current = {};
    setQuestion(nextQuestion(profile, s.year));
    setStep("reveal");
  };

  const chooseFeeling = (f: StuckFeeling) => {
    setFeeling(f);
    draft.current.feeling = f;
    const seen = saved.plays.flatMap((p) => [...p.cards.map((c) => c.id), ...(p.song.id ? [p.song.id] : [])]);
    fetch("/api/play/anchor", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: song!.id, artist: song!.artist, year: song!.year, feeling: f, liked: profile.genres.slice(0, 3).map((g) => g.name), exclude: seen }),
    })
      .then((r) => r.json())
      .then((d) => { setCards(d.cards ?? []); setGenres(d.genres ?? []); })
      .catch(() => setCards([]));
    setStep("ask");
  };

  const finish = (dealt: StuckCard[]) => {
    const play: StuckPlay = {
      at: new Date().toISOString(),
      song: { id: song!.id, title: song!.title, artist: song!.artist, year: song!.year, genres },
      feeling: draft.current.feeling,
      stage: draft.current.stage,
      source: draft.current.source,
      cards: dealt,
    };
    const plays = [...saved.plays, play];
    setLearned(whatChanged(profile, inferPlayer(plays, year)));
    persist({ ...saved, plays });
    setStep("learned");
  };

  const answer = (a: StuckAnswer) => {
    const next = cards!.map((c, n) => (n === i ? { ...c, answer: a } : c));
    setCards(next);
    if (i + 1 < next.length) setI(i + 1);
    else finish(next);
  };

  const mark = (kind: Mark["kind"], guess: string, right: boolean) =>
    persist({ ...saved, marks: [...saved.marks, { at: new Date().toISOString(), plays: saved.plays.length, kind, guess, right }] });

  let body: React.ReactNode;
  if (step === "search") {
    body = <StuckSearch fallback={[]} onPick={pick} heading={heading} />;
  } else if (step === "reveal" && song) {
    body = <StuckReveal song={song} heading={heading} onNext={() => setStep("feeling")} note={saved.plays.length ? "Let's see where this one takes you." : undefined} />;
  } else if (step === "feeling") {
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>What does “{song!.title}” do for you?</h2>
        <div className="flex flex-wrap gap-2">
          {STUCK_FEELINGS.map((f) => (
            <button key={f.id} type="button" aria-pressed={feeling === f.id} className={chip} onClick={() => chooseFeeling(f.id)}>{f.label}</button>
          ))}
        </div>
      </>
    );
  } else if (step === "ask") {
    const done = (patch: Partial<StuckPlay>) => { Object.assign(draft.current, patch); setStep("cards"); };
    body = question === "stage" ? (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>Where were you when this one was everywhere{song!.year ? `, around ${song!.year}` : ""}?</h2>
        <div className="flex flex-wrap gap-2">
          {STUCK_STAGES.map((s) => (
            <button key={s.id} type="button" className={chip} onClick={() => done({ stage: s.id as StuckStage })}>{s.label}</button>
          ))}
        </div>
        <div><button type="button" className="min-h-11 text-sm font-semibold text-amber-400 hover:underline" onClick={() => done({})}>Not sure</button></div>
      </>
    ) : (
      <>
        <h2 ref={heading} tabIndex={-1} className={h}>Where did this one come from for you?</h2>
        <div className="flex flex-wrap gap-2">
          {STUCK_SOURCES.map((s) => (
            <button key={s.id} type="button" className={chip} onClick={() => done({ source: s.id as StuckSource })}>{s.label}</button>
          ))}
        </div>
        <div><button type="button" className="min-h-11 text-sm font-semibold text-amber-400 hover:underline" onClick={() => done({})}>Not sure</button></div>
      </>
    );
  } else if (step === "cards") {
    if (!cards) {
      body = <p className={hint} role="status">Finding songs like it…</p>;
    } else if (cards.length === 0) {
      body = (
        <>
          <h2 ref={heading} tabIndex={-1} className={h}>Nothing close to this one in the library yet.</h2>
          <div><button type="button" className={go} onClick={() => finish([])}>See what I picked up</button></div>
        </>
      );
    } else {
      const c = cards[i];
      body = (
        <>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{i + 1} of {cards.length}</span>
          <h2 ref={heading} tabIndex={-1} className={h}>Know it?</h2>
          <div key={c.id} className="grid min-h-36 content-center gap-1 rounded-2xl bg-white p-5 text-zinc-900">
            <span className="text-xs font-semibold text-amber-700">{REASON[c.reason]}</span>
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
      <span className="text-lg font-semibold text-zinc-900">{guess ?? "No guess yet"}</span>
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
        <Guess kind="age" label="Born around" guess={age} detail={[profile.birth ? `${profile.birth.clues} “where were you” answer${profile.birth.clues === 1 ? "" : "s"}` : null, tallyMarks("age")].filter(Boolean).join(" · ") || undefined} />
        <Guess kind="genres" label="Your kinds of music" guess={top || null} detail={tallyMarks("genres") ?? undefined} />
        <div className="grid gap-1 border-b border-zinc-100 py-4">
          <span className="text-sm text-zinc-500">What your songs do for you</span>
          <span className="text-zinc-900">{profile.feelings.map((f) => `${STUCK_FEELINGS.find((x) => x.id === f.id)!.label} · ${f.count}`).join(", ") || "Nothing yet"}</span>
        </div>
        <div className="grid gap-1 py-4">
          <span className="text-sm text-zinc-500">Where your songs come from</span>
          <span className="text-zinc-900">{profile.sources.map((s) => `${STUCK_SOURCES.find((x) => x.id === s.id)!.label} · ${s.count}`).join(", ") || "Nothing yet"}</span>
        </div>
      </div>
      <div className="grid gap-2">
        <h3 className="text-sm font-semibold text-zinc-900">Every song so far</h3>
        <ul className="grid gap-2">
          {saved.plays.map((p, n) => (
            <li key={p.at} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl bg-zinc-50 px-4 py-3">
              <span className="min-w-0 font-medium text-zinc-900">{p.song.title}{p.song.artist ? <span className="font-normal text-zinc-500"> · {p.song.artist}</span> : null}</span>
              <span className="whitespace-nowrap text-sm text-zinc-500">{p.cards.some((c) => c.answer) ? `knew ${pct(profile.hitRates[n])} of its songs` : "no songs dealt"}</span>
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
