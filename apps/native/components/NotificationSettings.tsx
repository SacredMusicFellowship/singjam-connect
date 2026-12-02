import { useCallback, useState } from 'react';
import { View, Text, Switch, TouchableOpacity, Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Notifications from 'expo-notifications';
import {
  ALL_NOTIFICATIONS_ON,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_LABELS,
  type NotificationChannel,
  type NotificationPreferenceKey,
  type NotificationPreferences,
} from '@singjam/core';
import { supabase } from '@/lib/supabase';

const CHANNELS: { channel: NotificationChannel; label: string }[] = [
  { channel: 'push', label: 'Push' },
  { channel: 'email', label: 'Email' },
];

function SkeletonRows() {
  return (
    <>
      {NOTIFICATION_CATEGORIES.map((c, i) => (
        <View key={c} className={`px-4 py-4 flex-row items-center gap-3 ${i ? 'border-t border-zinc-100' : ''}`}>
          <View className="flex-1">
            <View className="h-4 w-32 bg-zinc-200 rounded mb-2" />
            <View className="h-3 w-44 bg-zinc-100 rounded" />
          </View>
          <View className="h-7 w-12 bg-zinc-100 rounded-full" />
          <View className="h-7 w-12 bg-zinc-100 rounded-full" />
        </View>
      ))}
    </>
  );
}

// Same switches as the web Account page. The in-app list always gets every
// message; these stop only push and email.
export default function NotificationSettings({ userId }: { userId: string }) {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pushBlocked, setPushBlocked] = useState(false);

  useFocusEffect(
    useCallback(() => {
      supabase
        .from('notification_preferences')
        .select('jams_push, jams_email, sets_push, sets_email, contributions_push, contributions_email')
        .eq('user_id', userId)
        .maybeSingle()
        .then(({ data, error }) => {
          if (error) setError("Couldn't load your notification settings.");
          setPrefs({ ...ALL_NOTIFICATIONS_ON, ...(data ?? {}) });
        });
      Notifications.getPermissionsAsync()
        .then(({ status }) => setPushBlocked(status === 'denied'))
        .catch(() => {});
    }, [userId]),
  );

  async function toggle(key: NotificationPreferenceKey) {
    if (!prefs) return;
    const value = !prefs[key];
    setPrefs((p) => (p ? { ...p, [key]: value } : p));
    setError(null);
    const { error } = await supabase
      .from('notification_preferences')
      .upsert({ user_id: userId, [key]: value, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) {
      setPrefs((p) => (p ? { ...p, [key]: !value } : p));
      setError("Couldn't save that change. Please try again.");
    }
  }

  return (
    <View className="mx-4 mt-6">
      <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2 px-1">Notifications</Text>
      <View className="rounded-xl border border-zinc-100 overflow-hidden bg-white">
        {!prefs ? (
          <SkeletonRows />
        ) : (
          NOTIFICATION_CATEGORIES.map((category, i) => {
            const { title, detail } = NOTIFICATION_CATEGORY_LABELS[category];
            return (
              <View key={category} className={`px-4 py-3 flex-row items-center gap-3 ${i ? 'border-t border-zinc-100' : ''}`}>
                <View className="flex-1">
                  <Text className="text-zinc-900 font-medium">{title}</Text>
                  <Text className="text-zinc-500 text-xs mt-0.5">{detail}</Text>
                </View>
                {CHANNELS.map(({ channel, label }) => {
                  const key: NotificationPreferenceKey = `${category}_${channel}`;
                  return (
                    <View key={channel} className="items-center">
                      <Switch
                        value={prefs[key]}
                        onValueChange={() => toggle(key)}
                        trackColor={{ true: '#f59e0b', false: '#d4d4d8' }}
                        accessibilityLabel={`${title} ${label.toLowerCase()}`}
                      />
                      <Text className="text-zinc-500 text-[11px] mt-1">{label}</Text>
                    </View>
                  );
                })}
              </View>
            );
          })
        )}
      </View>
      {pushBlocked ? (
        <TouchableOpacity onPress={() => Linking.openSettings()} className="mt-2 px-1">
          <Text className="text-amber-700 text-xs">
            Push is off for SingJam in your phone&apos;s settings. Open Settings to turn it on.
          </Text>
        </TouchableOpacity>
      ) : null}
      <Text className="text-zinc-500 text-xs mt-2 px-1">
        Every message still shows in Notifications. Changes to jams you&apos;re going to, your tickets and receipts always come.
      </Text>
      {error ? <Text className="text-red-500 text-sm mt-2 px-1">{error}</Text> : null}
    </View>
  );
}
