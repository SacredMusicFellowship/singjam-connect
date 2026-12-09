import { ScoreIcon, UltimateGuitarIcon } from "@/components/setDetailShared";

// A song's chart: its Ultimate Guitar chords, or (kind "score") its sheet music.
// The icon alone on phones, an icon + "Chords" or "Score" pill from sm up. Same
// link on the set list and My Repertoire.
export default function ChordsLink({
  href,
  kind = "chords",
  size = "sm",
  pill = false,
  fullLabel = false,
}: {
  href: string;
  kind?: "chords" | "score";
  size?: "sm" | "md";
  /** On phones, an outlined pill just wide enough for the icon. */
  pill?: boolean;
  /** The icon + label pill on phones too, where the row has room for it. */
  fullLabel?: boolean;
}) {
  // Chart links are typed in by members, so only an http(s) address becomes a link.
  if (!/^https?:\/\//i.test(href)) return null;
  const label = kind === "score" ? "Score" : "Chord chart";
  const icon = kind === "score" ? <ScoreIcon /> : <UltimateGuitarIcon />;
  return (
    <>
      {!fullLabel && <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`sm:hidden shrink-0 transition-opacity hover:opacity-80 ${pill ? "inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 max-sm:col-start-4" : "rounded-lg p-1.5"}`}
        title={label}
        aria-label={label}
      >
        {icon}
      </a>}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${fullLabel ? "inline-flex justify-center max-sm:col-start-4" : "hidden sm:inline-flex"} shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white pl-1.5 pr-3 transition-colors hover:border-zinc-300 hover:bg-zinc-50 ${size === "md" ? (fullLabel ? "py-0.5 sm:py-1.5" : "py-1.5") : "py-1"}`}
        title={label}
      >
        {icon}
        {/* "Chords" hidden under "Score" so both pills are the same width */}
        <span className={`grid justify-items-center font-medium text-zinc-600 ${size === "md" ? (fullLabel ? "text-xs sm:text-sm" : "text-sm") : "text-xs"}`}>
          <span className="col-start-1 row-start-1">{kind === "score" ? "Score" : "Chords"}</span>
          {kind === "score" && <span aria-hidden="true" className="invisible col-start-1 row-start-1">Chords</span>}
        </span>
      </a>
    </>
  );
}
