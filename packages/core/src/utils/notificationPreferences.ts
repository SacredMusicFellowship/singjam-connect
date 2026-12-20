// Which switch covers each message a member can get, and whether it goes.
// The in-app notifications list always records everything; the switches stop
// only push and email. Every switch starts on (no saved row = all on).

export const NOTIFICATION_CATEGORIES = ["jams", "hosting", "sets", "contributions"] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];
export type NotificationChannel = "push" | "email";
export type NotificationPreferenceKey = `${NotificationCategory}_${NotificationChannel}`;
export type NotificationPreferences = Record<NotificationPreferenceKey, boolean>;

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, { title: string; detail: string }> = {
  jams: { title: "Invites and jams you're going to", detail: "Invites, host messages, reminders, added as a leader or co-host" },
  hosting: { title: "Jams you host", detail: "RSVPs and cancelled RSVPs, invites accepted or declined, a leader stepping back" },
  sets: { title: "Sets", detail: "Access requests, access granted, added to a set" },
  contributions: { title: "Your contributions", detail: "What happened to chord charts you added and problems you reported" },
};

// "always": changes to a jam you're going to, a seat opening up for you, and
// being taken off as a leader (which cancels your ticket).
// Receipts of a member's own action, tickets, sign-in and welcome emails never
// pass through here.
const KIND_CATEGORY = {
  jam_invite: "jams",
  jam_rsvp: "hosting",
  jam_rsvp_cancelled: "hosting",
  invite_accepted: "hosting",
  invite_declined: "hosting",
  jam_cohost_added: "jams",
  jam_leader_added: "jams",
  jam_leader_withdrew: "hosting",
  jam_message: "jams",
  jam_reminder: "jams",
  jam_updated: "always",
  jam_cancelled: "always",
  jam_waitlist_promoted: "always",
  jam_leader_removed: "always",
  set_access_request: "sets",
  set_access_granted: "sets",
  set_collaborator_added: "sets",
  chart_review: "contributions",
  chart_report: "contributions",
  song_report: "contributions",
  song_review: "contributions",
} as const satisfies Record<string, NotificationCategory | "always">;

export type NotificationKind = keyof typeof KIND_CATEGORY;

export const ALL_NOTIFICATIONS_ON: NotificationPreferences = {
  jams_push: true,
  jams_email: true,
  hosting_push: true,
  hosting_email: true,
  sets_push: true,
  sets_email: true,
  contributions_push: true,
  contributions_email: true,
};

// Every switch column, for selects. A test keeps it in step with the categories.
export const NOTIFICATION_PREFERENCE_COLUMNS =
  "jams_push, jams_email, hosting_push, hosting_email, sets_push, sets_email, contributions_push, contributions_email";

export function notificationCategory(kind: NotificationKind): NotificationCategory | "always" {
  return KIND_CATEGORY[kind];
}

export function shouldDeliver(
  prefs: Partial<NotificationPreferences> | null | undefined,
  kind: NotificationKind,
  channel: NotificationChannel,
): boolean {
  const category = notificationCategory(kind);
  if (category === "always") return true;
  return prefs?.[`${category}_${channel}`] !== false;
}

export function isNotificationCategory(value: unknown): value is NotificationCategory {
  return typeof value === "string" && (NOTIFICATION_CATEGORIES as readonly string[]).includes(value);
}
