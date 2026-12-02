import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreateEmailOptions } from "resend";
import {
  NOTIFICATION_CATEGORY_LABELS,
  NOTIFICATION_PREFERENCE_COLUMNS,
  notificationCategory,
  shouldDeliver,
  type NotificationKind,
  type NotificationPreferences,
} from "@singjam/core";
import { signUnsubscribeToken } from "@/lib/unsubscribeToken";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://singjam.org";

// Every email a member can switch off goes through here: it drops the ones
// their settings turn off and adds the unsubscribe footer and one-click
// headers. Receipts, tickets, sign-in, welcome and staff emails don't.
export type MemberEmail = { userId: string; kind: NotificationKind; email: CreateEmailOptions };

const PREF_COLUMNS = `user_id, ${NOTIFICATION_PREFERENCE_COLUMNS}`;

export async function loadNotificationPreferences(
  admin: SupabaseClient,
  userIds: string[],
): Promise<Map<string, Partial<NotificationPreferences>>> {
  const ids = [...new Set(userIds)];
  const prefs = new Map<string, Partial<NotificationPreferences>>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await admin.from("notification_preferences").select(PREF_COLUMNS).in("user_id", ids.slice(i, i + 200));
    if (error) throw new Error(`notification preferences: ${error.message}`);
    for (const row of data ?? []) prefs.set(row.user_id, row);
  }
  return prefs;
}

function withFooter(email: CreateEmailOptions, kind: NotificationKind, userId: string): CreateEmailOptions {
  const category = notificationCategory(kind);
  if (category === "always") return email;
  const token = signUnsubscribeToken(userId, category);
  const unsubscribeUrl = `${SITE_URL}/unsubscribe?token=${token}`;
  const oneClickUrl = `${SITE_URL}/api/unsubscribe?token=${token}`;
  const settingsUrl = `${SITE_URL}/account#notifications`;
  const label = NOTIFICATION_CATEGORY_LABELS[category].title;
  const footer = `<p style="margin-top:24px;font-size:12px;line-height:1.5;color:#a1a1aa">You get this email because email for “${label}” is on in your SingJam settings. <a href="${settingsUrl}" style="color:#a1a1aa">Notification settings</a> · <a href="${unsubscribeUrl}" style="color:#a1a1aa">Unsubscribe</a></p>`;
  const html = email.html
    ? email.html.includes("</body>") ? email.html.replace("</body>", `${footer}\n</body>`) : `${email.html}${footer}`
    : undefined;
  const text = email.text ? `${email.text}\n\nNotification settings: ${settingsUrl}\nUnsubscribe: ${unsubscribeUrl}` : undefined;
  return {
    ...email,
    ...(html ? { html } : {}),
    ...(text ? { text } : {}),
    headers: { ...email.headers, "List-Unsubscribe": `<${oneClickUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  } as CreateEmailOptions;
}

// The emails to send, in order, without the ones switched off. A failed
// preference read sends them all: every switch defaults to on.
export async function prepareMemberEmails(admin: SupabaseClient, emails: MemberEmail[]): Promise<CreateEmailOptions[]> {
  const prefs = await loadNotificationPreferences(admin, emails.map((e) => e.userId)).catch((e) => {
    console.error("[member-email]", e instanceof Error ? e.message : e);
    return new Map<string, Partial<NotificationPreferences>>();
  });
  return emails
    .filter((e) => shouldDeliver(prefs.get(e.userId), e.kind, "email"))
    .map((e) => withFooter(e.email, e.kind, e.userId));
}

export async function sendMemberEmail(admin: SupabaseClient, email: MemberEmail) {
  const [prepared] = await prepareMemberEmails(admin, [email]);
  if (!prepared) return { data: null, error: null, skipped: true as const };
  // Loaded here so the reminder job, which brings its own client, can use prepareMemberEmails.
  const { resend } = await import("@/lib/resend");
  return resend.emails.send(prepared);
}
