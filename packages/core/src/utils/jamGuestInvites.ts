/**
 * Whether people going to a jam (not just its hosts) can invite others. A
 * community jam is public, so anyone going can always invite. A private jam
 * leaves it to the host. Official events don't use invites.
 */
export function attendeesCanInvite({
  visibility,
  guestsCanInvite,
}: {
  visibility: string | null | undefined;
  guestsCanInvite: boolean | null | undefined;
}): boolean {
  if (visibility === "community") return true;
  if (visibility === "private") return !!guestsCanInvite;
  return false;
}
