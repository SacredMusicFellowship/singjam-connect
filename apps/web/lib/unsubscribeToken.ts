import { createHmac, timingSafeEqual } from "node:crypto";
import { isNotificationCategory, type NotificationCategory } from "@singjam/core";

// The token in an email's unsubscribe link: member + category, signed so it
// works without signing in. It never expires (it can only turn email off).
// The key is derived from the service-role key, so there's no extra secret to
// keep; rotating that key retires every old link.
function key() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createHmac("sha256", secret).update("singjam-unsubscribe-v1").digest();
}

const sign = (payload: string) => createHmac("sha256", key()).update(payload).digest("base64url");

export function signUnsubscribeToken(userId: string, category: NotificationCategory): string {
  const payload = `${userId}.${category}`;
  return `${payload}.${sign(payload)}`;
}

export function readUnsubscribeToken(token: string | null | undefined): { userId: string; category: NotificationCategory } | null {
  const [userId, category, sig, ...rest] = (token ?? "").split(".");
  if (!userId || !sig || rest.length || !isNotificationCategory(category)) return null;
  const expected = Buffer.from(sign(`${userId}.${category}`));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return { userId, category };
}
