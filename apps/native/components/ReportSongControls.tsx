import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CHART_REPORT_REASONS,
  SONG_REPORT_AREAS,
  songReportArea,
  songReportProblem,
  type ChartReportReason,
  type SongReportArea,
} from '@singjam/core';
import { postToWeb } from '@/components/ChordChartControls';

function Pill({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      className={`rounded-full border px-3 py-1.5 ${checked ? 'border-zinc-800 bg-zinc-800' : 'border-zinc-300 bg-white'}`}
    >
      <Text className={`text-sm font-medium ${checked ? 'text-white' : 'text-zinc-600'}`}>{label}</Text>
    </TouchableOpacity>
  );
}

// Mirrors web's ReportSongButton: anyone signed in can report a problem with any
// part of a song. The chord chart goes to its own review; signed-out visitors are
// sent to sign in.
export default function ReportSongControls({ songId, hasChart, signedIn }: { songId: string; hasChart: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<SongReportArea | null>(null);
  const [reason, setReason] = useState<ChartReportReason | null>(null);
  const [note, setNote] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chart = area === 'chart';
  const ready = chart ? !!reason : !!area && !songReportProblem({ area, note, sourceUrl: link });

  function close() {
    setOpen(false);
    setArea(null);
    setReason(null);
    setNote('');
    setLink('');
    setError(null);
  }

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setError(null);
    const { ok, json } = await (chart
      ? postToWeb(`/api/songs/${songId}/charts/report`, { reason, note: note.trim(), suggestedUrl: link.trim() })
      : postToWeb(`/api/songs/${songId}/report`, { area, note: note.trim(), sourceUrl: link.trim() })
    ).catch(() => ({ ok: false, json: {} as { error?: string } }));
    setBusy(false);
    if (!ok) { setError(json.error ?? 'Something went wrong. Please try again.'); return; }
    close();
    setSent(true);
  }

  if (sent) return <Text className="text-xs text-zinc-500 mt-2">Thanks — a song editor will take a look.</Text>;

  if (!open) {
    return (
      <TouchableOpacity
        onPress={() => (signedIn ? setOpen(true) : router.push('/(auth)/sign-in' as any))}
        className="mt-2 self-start"
      >
        <Text className="text-xs text-zinc-400 underline">Report a problem with this song</Text>
      </TouchableOpacity>
    );
  }

  const areas = SONG_REPORT_AREAS.filter((a) => a.key !== 'chart' || hasChart);

  return (
    <View className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
      <Text className="text-sm font-medium text-zinc-700 mb-2">What's wrong?</Text>
      <View className="flex-row flex-wrap gap-2 mb-3" accessibilityRole="radiogroup">
        {areas.map((a) => (
          <Pill key={a.key} label={a.label} checked={area === a.key} onPress={() => { setArea(a.key); setError(null); }} />
        ))}
      </View>
      {chart ? (
        <>
          <Text className="text-sm font-medium text-zinc-700 mb-2">What's wrong with the chart?</Text>
          <View className="flex-row flex-wrap gap-2 mb-3" accessibilityRole="radiogroup">
            {CHART_REPORT_REASONS.map((r) => (
              <Pill key={r.key} label={r.label} checked={reason === r.key} onPress={() => setReason(r.key)} />
            ))}
          </View>
        </>
      ) : null}
      {area ? (
        <>
          <TextInput
            className="border border-zinc-300 rounded-xl px-3 py-2 text-zinc-900 text-sm bg-white"
            placeholder={chart ? 'Details (optional)' : songReportArea(area)!.prompt}
            placeholderTextColor="#a1a1aa"
            value={note}
            onChangeText={setNote}
            multiline={!chart}
            maxLength={chart ? 300 : 1000}
          />
          <TextInput
            className="border border-zinc-300 rounded-xl px-3 py-2 text-zinc-900 text-sm mt-2 bg-white"
            placeholder={chart ? 'A better Ultimate Guitar link (optional)' : 'Where you found it (optional link)'}
            placeholderTextColor="#a1a1aa"
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={500}
          />
        </>
      ) : null}
      {error ? <Text className="text-red-500 text-xs mt-1">{error}</Text> : null}
      <View className="flex-row gap-2 mt-3">
        <TouchableOpacity onPress={submit} disabled={busy || !ready} className={`rounded-full bg-amber-500 px-4 py-2 ${ready ? '' : 'opacity-50'}`}>
          {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text className="text-white text-sm font-semibold">Report</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={close} className="rounded-full border border-zinc-200 px-4 py-2">
          <Text className="text-zinc-500 text-sm">Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
