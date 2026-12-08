// What an assistant connected to a member's account (ChatGPT, Claude) can and can't do.
// Shown on the consent page, in Account settings on web and native, and on the help page.
export const CONNECTED_APP_CAN = [
  "see your repertoire, notes and sets, and search the SingJam song library",
  "see the jams you're hosting or going to, and which songs the people going know",
  "see the musicians who share the most songs with you, as on Find jammers",
  "add songs already on SingJam to your repertoire and sets, or remove them; rename your sets; and change your keys, notes, set order and which set songs were played",
  "RSVP to free jams and answer your jam invites",
] as const;

export const CONNECTED_APP_CANNOT = [
  "add new songs to SingJam",
  "buy tickets, send invites or messages, or change a jam",
  "change your profile or delete your account",
] as const;
