import { isUltimateGuitarChartUrl, ugReturnTipDue, type UgTrip } from '@singjam/core';

// Kept in memory: if the OS kills the app while they're in UG, there's no
// stale chart waiting for them anyway.
let trip: UgTrip | null = null;

export function noteUgTrip(url: string) {
  if (isUltimateGuitarChartUrl(url)) trip = { openedAt: Date.now(), left: false };
}

export function markUgTripLeft() {
  if (trip) trip = { ...trip, left: true };
}

// True once per trip, when they're back from UG in time for the tip to help.
export function takeDueUgTrip(): boolean {
  if (!ugReturnTipDue(trip, Date.now())) return false;
  trip = null;
  return true;
}
