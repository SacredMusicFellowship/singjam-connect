import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { supabase } from '@/lib/supabase';

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://singjam.org';

export async function postToWeb(path: string, body: unknown) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { ok: false, json: { error: 'Sign in first.' } };
  const res = await fetch(`${WEB_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, json: await res.json().catch(() => ({})) };
}

// Mirrors web's ChordChartSlot: anyone signed in can add an Ultimate Guitar chart
// to a song without one. Reporting a problem with it is in ReportSongControls.
export default function ChordChartControls({
  songId,
  url,
  signedIn,
  onChanged,
}: {
  songId: string;
  url: string | null;
  signedIn: boolean;
  onChanged: (url: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    const { ok, json } = await postToWeb(`/api/songs/${songId}/charts`, { url: input.trim() });
    setBusy(false);
    if (!ok) { setError(json.error ?? 'Something went wrong. Please try again.'); return; }
    onChanged(input.trim());
    close();
  }

  function close() {
    setAdding(false);
    setInput('');
    setError(null);
  }

  if (url || !signedIn) return null;

  return (
    <View className="mt-2">
      {!adding ? (
        <TouchableOpacity onPress={() => setAdding(true)} className="mt-1 self-start">
          <View className="rounded-full border border-dashed border-zinc-400 px-4 py-2">
            <Text className="text-sm font-medium text-zinc-600">Add chord chart</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View className="mt-2">
          <TextInput
            className="border border-zinc-300 rounded-xl px-3 py-2 text-zinc-900 text-sm"
            placeholder="Paste an Ultimate Guitar link…"
            placeholderTextColor="#a1a1aa"
            value={input}
            onChangeText={setInput}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={500}
            autoFocus
          />
          {error ? <Text className="text-red-500 text-xs mt-1">{error}</Text> : null}
          <View className="flex-row gap-2 mt-2">
            <TouchableOpacity onPress={submit} disabled={busy || !input.trim()} className="rounded-full bg-amber-500 px-4 py-2">
              {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text className="text-white text-sm font-semibold">Save</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={close} className="rounded-full border border-zinc-200 px-4 py-2">
              <Text className="text-zinc-500 text-sm">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}
