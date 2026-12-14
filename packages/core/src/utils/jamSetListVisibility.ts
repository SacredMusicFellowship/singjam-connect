export type SetSharing = "private" | "link" | "public";

export const OPEN_JOIN_MINUTES_BEFORE_JAM = 30;

export function isPublicJam(visibility: string | null | undefined): boolean {
  return visibility === "official" || visibility === "community";
}

/**
 * Whether a viewer sees a jam's linked set list on the jam page. A public jam
 * shows it to everyone (the set page itself asks visitors to sign in when it's
 * Open join). A private jam shows it to people going and those running it.
 */
export function showsJamSetList({
  visibility,
  isAttending,
  canManage,
}: {
  visibility: string;
  isAttending: boolean;
  canManage: boolean;
}): boolean {
  return isPublicJam(visibility) || isAttending || canManage;
}

/** A set on a public jam can't be private (migration 288 enforces it too). */
export function setSharingChoices(jamVisibility: string | null | undefined): SetSharing[] {
  return isPublicJam(jamVisibility) ? ["link", "public"] : ["private", "link", "public"];
}

/**
 * Whether the set is still due its one switch to Open join before the jam.
 * Mirrors open_join_jam_sets() (migration 288): times are instants, so the
 * viewer's time zone doesn't matter.
 */
export function switchesToOpenJoin({
  jamVisibility,
  jamStartsAt,
  jamEndsAt,
  openJoinAt,
  now = new Date(),
}: {
  jamVisibility: string | null | undefined;
  jamStartsAt: string | null | undefined;
  jamEndsAt?: string | null;
  openJoinAt: string | null | undefined;
  now?: Date;
}): boolean {
  if (!isPublicJam(jamVisibility) || openJoinAt || !jamStartsAt) return false;
  const start = new Date(jamStartsAt).getTime();
  const end = jamEndsAt ? new Date(jamEndsAt).getTime() : start + 4 * 60 * 60 * 1000;
  return end > now.getTime();
}
