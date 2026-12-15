type NamedProfile = {
  display_name?: string | null;
  last_name?: string | null;
  username?: string | null;
} | null | undefined;

/**
 * A member's full name ("Sarah Lin"), else their username, else null. Pass
 * orUsername: false where the username is shown on its own line anyway.
 */
export function memberFullName(profile: NamedProfile, { orUsername = true }: { orUsername?: boolean } = {}): string | null {
  const name = [profile?.display_name, profile?.last_name].filter(Boolean).join(" ");
  return name || (orUsername ? profile?.username || null : null);
}
