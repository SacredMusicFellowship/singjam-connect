"use client";

import { useEffect, useState } from "react";
import { isUltimateGuitarChartUrl, ugReturnTipDue, type UgTrip } from "@singjam/core";
import { UltimateGuitarIcon } from "@/components/setDetailShared";

const DISMISSED_KEY = "sj-ug-back-tip-dismissed";
const TRIP_KEY = "sj-ug-trip";

function readTrip(): UgTrip | null {
  try {
    return JSON.parse(sessionStorage.getItem(TRIP_KEY) ?? "null");
  } catch {
    return null;
  }
}

function dismissedForGood(): boolean {
  try {
    return !!localStorage.getItem(DISMISSED_KEY);
  } catch {
    return false;
  }
}

function writeTrip(trip: UgTrip | null) {
  try {
    if (trip) sessionStorage.setItem(TRIP_KEY, JSON.stringify(trip));
    else sessionStorage.removeItem(TRIP_KEY);
  } catch {}
}

// The trip is kept in sessionStorage because, without the UG app, the chart
// opens in this tab and the page reloads when they come back. Only phones and
// tablets open the UG app; "(pointer: coarse)" also catches iPads that report
// themselves as desktop Safari.
export default function UgReturnTip() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches || dismissedForGood()) return;

    const check = () => {
      if (!ugReturnTipDue(readTrip(), Date.now())) return;
      writeTrip(null);
      if (!dismissedForGood()) setShow(true);
    };
    const onLeave = () => {
      const trip = readTrip();
      if (trip && !trip.left) writeTrip({ ...trip, left: true });
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || !isUltimateGuitarChartUrl(link.href)) return;
      writeTrip({ openedAt: Date.now(), left: false });
      setShow(false);
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? onLeave() : check());

    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("pageshow", check);
    check();
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("pageshow", check);
    };
  }, []);

  if (!show) return null;

  function dontShowAgain() {
    setShow(false);
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {}
  }

  return (
    <div role="status" className="fixed inset-x-4 bottom-20 z-30 mx-auto max-w-md sm:bottom-6">
      <div className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-white py-2.5 pl-3 pr-2 shadow-lg">
        <span className="shrink-0 pt-0.5"><UltimateGuitarIcon /></span>
        <div className="flex-1">
          <p className="text-xs text-zinc-600">
            Opening another chart? First tap the back arrow{" "}
            <svg className="inline h-3.5 w-3.5 align-[-2px] text-zinc-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>{" "}
            inside the Ultimate Guitar app, or it will open the same song again.
          </p>
          <button onClick={dontShowAgain} className="mt-1.5 text-xs font-medium text-amber-600 hover:text-amber-500">
            Don&apos;t show this again
          </button>
        </div>
        <button onClick={() => setShow(false)} aria-label="Close" className="shrink-0 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
