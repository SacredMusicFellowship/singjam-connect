import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CHART_REPORT_REASONS,
  SONG_REPORT_AREAS,
  songReportAreas,
  songReportPrompt,
  songReportProblem,
  type ChartReportReason,
  type SongReportArea,
} from '@singjam/core';
import { postToWeb } from '@/components/ChordChartControls';

function Pill({ label, checked, role, onPress }: { label: string; checked: boolean; role: 'checkbox' | 'radio'; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked }}
      className={`rounded-full border px-3 py-1.5 ${checked ? 'border-zinc-800 bg-zinc-800' : 'border-zinc-300 bg-white'}`}
    >
      <Text className={`text-sm font-medium ${checked ? 'text-white' : 'text-zinc-600'}`}>{label}</Text>
    </TouchableOpacity>
  );
}

async function send(path: string, body: unknown): Promise<string | null> {
  const { ok, json } = await postToWeb(path, body).catch(() => ({ ok: false, json: {} as { error?: string } }));
  return ok ? null : json.error ?? 'Something went wrong. Please try again.';
}

const INPUT = 'border border-zinc-300 rounded-xl px-3 py-2 text-zinc-900 text-sm bg-white';

// Mirrors web's ReportSongButton: anyone signed in can report problems with any
// parts of a song at once. The chord chart goes to its own review; signed-out
// visitors are sent to sign in.
export default function ReportSongControls({ songId, hasChart, signedIn }: { songId: string; hasChart: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<SongReportArea[]>([]);
  const [reason, setReason] = useState<ChartReportReason | null>(null);
  const [chartNote, setChartNote] = useState('');
  const [chartLink, setChartLink] = useState('');
  const [note, setNote] = useState('');
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chart = picked.includes('chart');
  const areas = songReportAreas(picked);
  const ready = picked.length > 0 && (!chart || !!reason) && (!areas.length || !songReportProblem({ areas, note, sourceUrl: source }));

  function toggle(key: SongReportArea) {
    setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    setError(null);
  }

  function close() {
    setOpen(false);
    setPicked([]);
    setReason(null);
    setChartNote('');
    setChartLink('');
    setNote('');
    setSource('');
    setError(null);
  }

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setError(null);
    // Each part is sent on its own; one that goes through comes off the form.
    if (chart) {
      const failed = await send(`/api/songs/${songId}/charts/report`, { reason, note: chartNote.trim(), suggestedUrl: chartLink.trim() });
      if (failed) { setBusy(false); setError(failed); return; }
      setPicked((prev) => prev.filter((k) => k !== 'chart'));
    }
    if (areas.length) {
      const failed = await send(`/api/songs/${songId}/report`, { areas, note: note.trim(), sourceUrl: source.trim() });
      if (failed) { setBusy(false); setError(failed); return; }
    }
    setBusy(false);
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

  const choices = SONG_REPORT_AREAS.filter((a) => a.key !== 'chart' || hasChart);

  return (
    <View className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
      <Text className="text-sm font-medium text-zinc-700 mb-2">What's wrong? Choose all that apply.</Text>
      <View className="flex-row flex-wrap gap-2 mb-3">
        {choices.map((a) => (
          <Pill key={a.key} label={a.label} role="checkbox" checked={picked.includes(a.key)} onPress={() => toggle(a.key)} />
        ))}
      </View>
      {chart ? (
        <View className="mb-3">
          <Text className="text-sm font-medium text-zinc-700 mb-2">What's wrong with the chord chart?</Text>
          <View className="flex-row flex-wrap gap-2 mb-2" accessibilityRole="radiogroup">
            {CHART_REPORT_REASONS.map((r) => (
              <Pill key={r.key} label={r.label} role="radio" checked={reason === r.key} onPress={() => setReason(r.key)} />
            ))}
          </View>
          <TextInput className={INPUT} placeholder="Details about the chart (optional)" placeholderTextColor="#a1a1aa" value={chartNote} onChangeText={setChartNote} maxLength={300} />
          <TextInput
            className={`${INPUT} mt-2`}
            placeholder="A better Ultimate Guitar link (optional)"
            placeholderTextColor="#a1a1aa"
            value={chartLink}
            onChangeText={setChartLink}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={500}
          />
        </View>
      ) : null}
      {areas.length ? (
        <View>
          <TextInput className={INPUT} placeholder={songReportPrompt(areas)} placeholderTextColor="#a1a1aa" value={note} onChangeText={setNote} multiline maxLength={1000} />
          <TextInput
            className={`${INPUT} mt-2`}
            placeholder="Where you found it (optional link)"
            placeholderTextColor="#a1a1aa"
            value={source}
            onChangeText={setSource}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={500}
          />
        </View>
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
