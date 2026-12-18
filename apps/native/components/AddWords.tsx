import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { parseRecordingLink } from '@singjam/core';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import YouTubePlayer from '@/components/YouTubePlayer';

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://singjam.org';

// Web's AddWords: other words sung to a tune, added from its page. The music
// is the tune's; the server checks who wrote the words before saving that.
export default function AddWords({ tuneId, tune }: { tuneId: string; tune: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [writer, setWriter] = useState('');
  const [link, setLink] = useState('');
  const [singer, setSinger] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; id?: string | null } | null>(null);
  const recording = parseRecordingLink(link);
  const badLink = !!link.trim() && !recording;
  const ready = !!title.trim() && !badLink && !busy;

  if (!session) {
    return (
      <View className="mx-4 mt-2 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 items-center">
        <Text className="text-sm text-zinc-500">Sing other words to this melody?</Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/sign-in' as any)} className="mt-1">
          <Text className="text-sm font-medium text-amber-700">Sign in to add them</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (!open) {
    return (
      <View className="mx-4 mt-2 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 items-center">
        <Text className="text-sm text-zinc-500">Sing other words to this melody?</Text>
        <TouchableOpacity onPress={() => setOpen(true)} className="mt-2 rounded-full bg-zinc-800 px-4 py-2">
          <Text className="text-sm font-semibold text-white">Add other words</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function add() {
    if (!ready) return;
    setBusy(true);
    setError(null);
    const { data: { session: fresh } } = await supabase.auth.getSession();
    const res = await fetch(`${WEB_URL}/api/songs/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(fresh ? { Authorization: `Bearer ${fresh.access_token}` } : {}) },
      body: JSON.stringify({
        title: title.trim(), tune_id: tuneId, confirmed: true,
        writers_hint: writer.trim() || null,
        recording_url: recording?.url ?? null,
        youtube_performer: recording?.kind === 'youtube' ? singer.trim() || null : null,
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
        <Text className="text-base font-semibold text-zinc-900">Add other words sung to {tune}</Text>
        <Text className="mt-0.5 text-xs text-zinc-500">Tell us what the words are called. We'll fill in the rest.</Text>
      </View>
      <View>
        <Text className="text-sm font-medium text-zinc-700">Title of the words <Text className="text-red-500">*</Text></Text>
        <TextInput className={input} value={title} onChangeText={setTitle} maxLength={200} placeholder="e.g. Lord of All Hopefulness" placeholderTextColor="#a1a1aa" accessibilityLabel="Title of the words" />
      </View>
      <View>
        <Text className="text-sm font-medium text-zinc-700">Who wrote the words? <Text className="font-normal text-zinc-400">Optional</Text></Text>
        <TextInput className={input} value={writer} onChangeText={setWriter} maxLength={160} placeholder="e.g. Jan Struther" placeholderTextColor="#a1a1aa" accessibilityLabel="Who wrote the words?" />
      </View>
      <View>
        <Text className="text-sm font-medium text-zinc-700">Link to a recording <Text className="font-normal text-zinc-400">Optional</Text></Text>
        <TextInput className={input} value={link} onChangeText={setLink} placeholder="A YouTube or Spotify link" placeholderTextColor="#a1a1aa" autoCapitalize="none" autoCorrect={false} keyboardType="url" accessibilityLabel="Link to a recording" />
        {badLink ? <Text className="mt-1 text-xs text-amber-700">Paste a link to one YouTube video or Spotify track.</Text> : null}
      </View>
      {recording?.kind === 'youtube' ? (
        <>
          <YouTubePlayer videoId={recording.id} />
          <View>
            <Text className="text-sm font-medium text-zinc-700">Who sings it? <Text className="font-normal text-zinc-400">Optional</Text></Text>
            <TextInput className={input} value={singer} onChangeText={setSinger} maxLength={80} accessibilityLabel="Who sings it?" />
          </View>
        </>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-sm text-red-600">
          {error.text}
          {error.id ? <Text className="font-medium text-amber-700" onPress={() => router.push(`/song/${error.id}` as any)}> Open it</Text> : null}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
        <TouchableOpacity onPress={add} disabled={!ready} className={`rounded-full bg-amber-500 px-5 py-2 ${!ready ? 'opacity-50' : ''}`}>
          <Text className="text-sm font-semibold text-white">{busy ? 'Adding them…' : 'Add these words'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { setOpen(false); setError(null); }} className="rounded-full border border-zinc-200 px-5 py-2">
          <Text className="text-sm text-zinc-600">Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
