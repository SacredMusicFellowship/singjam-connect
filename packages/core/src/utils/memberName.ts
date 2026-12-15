type NamedProfile = {
  display_name?: string | null;
  last_name?: string | null;
  username?: string | null;
} | null | undefined;

/** A member's full name ("Sarah Lin"), else their username, else null. For naming who did something. */
export function memberFullName(profile: NamedProfile): string | null {
  return [profile?.display_name, profile?.last_name].filter(Boolean).join(" ") || profile?.username || null;
}
