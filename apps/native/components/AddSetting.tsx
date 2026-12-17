import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { parseRecordingLink } from '@singjam/core';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import YouTubePlayer from '@/components/YouTubePlayer';

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://singjam.org';

// Web's AddSetting: another melody for a text's words, added from its page
// with a recording of it. The server checks who wrote it before saving that.
export default function AddSetting({ textId, title, tuneNames }: { textId: string; title: string; tuneNames: boolean }) {
  const router = useRouter();
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState('');
  const [composer, setComposer] = useState('');
  const [tune, setTune] = useState('');
  const [singer, setSinger] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; id?: string | null } | null>(null);
  const recording = parseRecordingLink(link);

  if (!session) {
    return (
      <View className="mx-4 mt-2 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 items-center">
        <Text className="text-sm text-zinc-500">Sing it to another melody?</Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/sign-in' as any)} className="mt-1">
          <Text className="text-sm font-medium text-amber-700">Sign in to add it</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (!open) {
    return (
      <View className="mx-4 mt-2 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 items-center">
        <Text className="text-sm text-zinc-500">Sing it to another melody?</Text>
        <TouchableOpacity onPress={() => setOpen(true)} className="mt-2 rounded-full bg-zinc-800 px-4 py-2">
          <Text className="text-sm font-semibold text-white">Add another setting</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function add() {
    if (!recording) return;
    setBusy(true);
    setError(null);
    const { data: { session: fresh } } = await supabase.auth.getSession();
    const res = await fetch(`${WEB_URL}/api/songs/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(fresh ? { Authorization: `Bearer ${fresh.access_token}` } : {}) },
      body: JSON.stringify({
        title, text_id: textId, confirmed: true,
        new_tune: { recording_url: recording.url, name: tuneNames ? tune.trim() : '' },
        writers_hint: composer.trim() || null,
        youtube_performer: singer.trim() || null,
      }),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (res?.ok) return router.push(`/song/${json.id}` as any);
    setError({ text: json.error ?? 'Something went wrong. Please try again.', id: res?.status === 409 ? json.id : null });
  }

  const input = 'mt-1 border border-zinc-200 rounded-xl px-3 py-2 text-zinc-900 bg-white';
  return (
    <View className="mx-4 mt-2 rounded-2xl border border-zinc-200 bg-white p-4" style={{ gap: 12 }}>
      <View>
        <Text className="text-base font-semibold text-zinc-900">Add another setting of {title}</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">A link to a recording tells us which melody it is. We'll fill in the rest.</Text>
      </View>
      <View>
        <Text className="text-sm font-medium text-zinc-700">Link to a recording <Text className="text-red-500">*</Text></Text>
        <TextInput className={input} value={link} onChangeText={setLink} placeholder="A YouTube or Spotify link" placeholderTextColor="#a1a1aa" autoCapitalize="none" autoCorrect={false} keyboardType="url" accessibilityLabel="Link to a recording" />
        {link.trim() && !recording ? <Text className="mt-1 text-xs text-amber-700">Paste a link to one YouTube video or Spotify track.</Text> : null}
      </View>
      {recording?.kind === 'youtube' ? <YouTubePlayer videoId={recording.id} /> : null}
      <View>
        <Text className="text-sm font-medium text-zinc-700">Who wrote the music? <Text className="font-normal text-zinc-400">Optional</Text></Text>
        <TextInput className={input} value={composer} onChangeText={setComposer} maxLength={160} placeholder="e.g. Debbie Friedman" placeholderTextColor="#a1a1aa" accessibilityLabel="Who wrote the music?" />
      </View>
      {tuneNames ? (
        <View>
          <Text className="text-sm font-medium text-zinc-700">Tune name <Text className="font-normal text-zinc-400">Optional</Text></Text>
          <TextInput className={input} value={tune} onChangeText={setTune} maxLength={80} placeholder="e.g. Hyfrydol" placeholderTextColor="#a1a1aa" accessibilityLabel="Tune name" />
        </View>
      ) : null}
      {recording?.kind === 'youtube' ? (
        <View>
          <Text className="text-sm font-medium text-zinc-700">Who sings it? <Text className="font-normal text-zinc-400">Optional</Text></Text>
          <TextInput className={input} value={singer} onChangeText={setSinger} maxLength={80} accessibilityLabel="Who sings it?" />
        </View>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-sm text-red-600">
          {error.text}
          {error.id ? <Text className="font-medium text-amber-700" onPress={() => router.push(`/song/${error.id}` as any)}> Open it</Text> : null}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
        <TouchableOpacity onPress={add} disabled={!recording || busy} className={`rounded-full bg-amber-500 px-5 py-2 ${!recording || busy ? 'opacity-50' : ''}`}>
          <Text className="text-sm font-semibold text-white">{busy ? 'Adding it…' : 'Add this setting'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { setOpen(false); setError(null); }} className="rounded-full border border-zinc-200 px-5 py-2">
          <Text className="text-sm text-zinc-600">Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
