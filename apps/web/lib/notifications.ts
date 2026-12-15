import { NOTIFICATION_PREFERENCE_COLUMNS, shouldDeliver, type NotificationKind } from "@singjam/core";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sideEffectsBlocked } from "@/lib/devSafety";
import { sendMemberEmail } from "@/lib/memberEmail";
import { notificationEmailHtml } from "@/emails/notification";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

type ExpoPushTicket = {
  status: "ok" | "error";
  message?: string;
  details?: { error?: string };
};

export async function createNotification({
  userId,
  type,
  title,
  body,
  link,
  email = false,
  push = true,
}: {
  userId: string;
  type: NotificationKind;
  title: string;
  body?: string;
  link?: string;
  // Also email it, for kinds with no email of their own.
  email?: boolean;
  // False keeps it to the in-app list.
  push?: boolean;
}) {
  // Every part reaches real people: the row shows in their inbox in the app,
  // the push lands on their phone, the email in their inbox. The member's
  // settings can stop the push and the email, never the row.
  if (sideEffectsBlocked(`notification to ${userId}`)) return;
  const admin = supabaseAdmin();
  await admin.from("notifications").insert({ user_id: userId, type, title, body, link });
  if (push) await sendPush(admin, { userId, type, title, body, link });
  if (email) await sendEmail(admin, { userId, type, title, body, link });
}

// Best-effort like the push: the row is already saved.
async function sendEmail(
  admin: ReturnType<typeof supabaseAdmin>,
  { userId, type, title, body, link }: { userId: string; type: NotificationKind; title: string; body?: string; link?: string }
) {
  try {
    const { data } = await admin.auth.admin.getUserById(userId);
    const to = data.user?.email;
    if (!to) return;
    const { FROM_ADDRESS } = await import("@/lib/resend");
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://singjam.org";
    const { error } = await sendMemberEmail(admin, {
      userId,
      kind: type,
      email: { from: FROM_ADDRESS, to, subject: title, html: notificationEmailHtml({ title, body, url: `${siteUrl}${link ?? "/notifications"}` }) },
    });
    if (error) console.error("[notification-email]", type, error.message);
  } catch (e) {
    console.error("[notification-email]", type, e instanceof Error ? e.message : e);
  }
}

// Push delivery is best-effort — the notifications row is the source of truth,
// so failures here must never surface to createNotification's callers.
async function sendPush(
  admin: ReturnType<typeof supabaseAdmin>,
  { userId, type, title, body, link }: { userId: string; type: NotificationKind; title: string; body?: string; link?: string }
) {
  try {
    const { data: prefs } = await admin
      .from("notification_preferences")
      .select(NOTIFICATION_PREFERENCE_COLUMNS)
      .eq("user_id", userId)
      .maybeSingle();
    if (!shouldDeliver(prefs, type, "push")) return;

    const { data: tokens } = await admin
      .from("push_tokens")
      .select("token")
      .eq("user_id", userId);
    if (!tokens || tokens.length === 0) return;

    const messages = tokens.map((t) => ({
      to: t.token,
      title,
      ...(body ? { body } : {}),
      ...(link ? { data: { link } } : {}),
      sound: "default",
    }));

    const res = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    });
    if (!res.ok) return;

    const { data: tickets } = (await res.json()) as { data?: ExpoPushTicket[] };
    const deadTokens = tokens
      .filter((_, i) => tickets?.[i]?.details?.error === "DeviceNotRegistered")
      .map((t) => t.token);
    if (deadTokens.length > 0) {
      await admin.from("push_tokens").delete().in("token", deadTokens);
    }
  } catch {
    // swallow — see note above
  }
}
