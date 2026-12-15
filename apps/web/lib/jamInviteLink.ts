export type JamInviteLink = { inviteId: string; url: string; message: string };

/** Mints a tracked invite link for the jam, credited to whoever asks. */
export async function createJamInviteLink(jamId: string): Promise<{ link: JamInviteLink } | { error: string }> {
  const res = await fetch(`/api/jam/${jamId}/invite/link`, { method: "POST" });
  const body = await res.json().catch(() => ({}));
  return res.ok ? { link: body as JamInviteLink } : { error: body.error ?? "Failed to generate link" };
}

/** Removes a link nobody was sent, e.g. when the share sheet is closed without sharing. */
export function cancelJamInviteLink(jamId: string, inviteId: string) {
  fetch(`/api/jam/${jamId}/invite/link`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inviteId }),
  }).catch(() => {});
}
