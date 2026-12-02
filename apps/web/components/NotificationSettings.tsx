"use client";

import { useEffect, useState } from "react";
import {
  ALL_NOTIFICATIONS_ON,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_LABELS,
  type NotificationChannel,
  type NotificationPreferenceKey,
  type NotificationPreferences,
} from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";

const CHANNELS: { channel: NotificationChannel; label: string }[] = [
  { channel: "push", label: "Push" },
  { channel: "email", label: "Email" },
];

export function NotificationSettingsSkeleton() {
  return (
    <div className="rounded-2xl border border-zinc-200 p-5 shadow-sm space-y-3">
      <div className="h-4 w-28 animate-pulse rounded bg-zinc-200" />
      <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-100">
        {NOTIFICATION_CATEGORIES.map((c) => (
          <div key={c} className="flex items-center gap-3 p-3">
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-32 animate-pulse rounded bg-zinc-200" />
              <div className="h-3 w-48 animate-pulse rounded bg-zinc-100" />
            </div>
            <div className="h-6 w-11 animate-pulse rounded-full bg-zinc-100" />
            <div className="h-6 w-11 animate-pulse rounded-full bg-zinc-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Push and email switches per category, saved as they change. The in-app list
// always gets every message, so nothing here can hide one for good.
export default function NotificationSettings({ userId }: { userId: string }) {
  const supabase = supabaseBrowser();
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("notification_preferences")
      .select("jams_push, jams_email, sets_push, sets_email, contributions_push, contributions_email")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError("Couldn't load your notification settings.");
        setPrefs({ ...ALL_NOTIFICATIONS_ON, ...(data ?? {}) });
      });
  }, [supabase, userId]);

  // The section renders after the page's data loads, too late for the
  // browser's own jump to #notifications.
  const loaded = prefs !== null;
  useEffect(() => {
    if (loaded && window.location.hash === "#notifications") {
      document.getElementById("notifications")?.scrollIntoView({ block: "start" });
    }
  }, [loaded]);

  async function toggle(key: NotificationPreferenceKey) {
    if (!prefs) return;
    const value = !prefs[key];
    setPrefs((p) => (p ? { ...p, [key]: value } : p));
    setError(null);
    const { error } = await supabase
      .from("notification_preferences")
      .upsert({ user_id: userId, [key]: value, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) {
      setPrefs((p) => (p ? { ...p, [key]: !value } : p));
      setError("Couldn't save that change. Please try again.");
    }
  }

  if (!prefs) return <NotificationSettingsSkeleton />;

  return (
    <section id="notifications" className="scroll-mt-20 rounded-2xl border border-zinc-200 p-5 shadow-sm space-y-3">
      <h2 className="text-sm font-medium text-zinc-900">Notifications</h2>
      <ul className="rounded-xl border border-zinc-200 divide-y divide-zinc-100">
        {NOTIFICATION_CATEGORIES.map((category) => {
          const { title, detail } = NOTIFICATION_CATEGORY_LABELS[category];
          return (
            <li key={category} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-zinc-900">{title}</div>
                <div className="text-xs text-zinc-500">{detail}</div>
              </div>
              {CHANNELS.map(({ channel, label }) => {
                const key: NotificationPreferenceKey = `${category}_${channel}`;
                const on = prefs[key];
                return (
                  <label key={channel} className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-zinc-500">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={`${title} ${label.toLowerCase()}`}
                      onClick={() => toggle(key)}
                      className={`relative h-6 w-11 rounded-full transition-colors ${on ? "bg-amber-500" : "bg-zinc-300"}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
                    </button>
                    {label}
                  </label>
                );
              })}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-zinc-500">
        Every message still shows in Notifications. Changes to jams you&apos;re going to, your tickets and receipts always come.
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
