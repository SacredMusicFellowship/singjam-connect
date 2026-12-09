import { Ionicons } from '@expo/vector-icons';
import { Alert, Image, Linking, Text, TouchableOpacity } from 'react-native';
import { noteUgTrip } from '@/lib/ugTrip';

// A song's chart at the end of a row of song actions: the Ultimate Guitar icon
// (or, for kind "score", a sheet-music icon) in an outlined pill, as on mobile
// web's ChordsLink. In a row of song actions it shares the width equally with My key
// and Add to set; with `label` it says "Chords" or "Score" beside the icon, as in My
// Repertoire on mobile web.
export default function ChordsChip({ url, kind = 'chords', label = false }: { url: string; kind?: 'chords' | 'score'; label?: boolean }) {
  return (
    <TouchableOpacity
      onPress={() => { noteUgTrip(url); Linking.openURL(url).catch(() => Alert.alert('Could not open link')); }}
      className={`flex-row items-center justify-center rounded-full border border-zinc-200 bg-white px-2 ${label ? 'py-1' : 'py-1.5'}`}
      style={{ flex: 1 }}
      accessibilityLabel={kind === 'score' ? 'Score' : 'Chord chart'}
    >
      {kind === 'score'
        ? <Ionicons name="musical-notes-outline" size={20} color="#3f3f46" />
        : <Image source={require('../assets/ultimate-guitar.png')} style={{ width: 20, height: 20 }} />}
      {label && <Text numberOfLines={1} className="ml-1.5 text-xs font-medium text-zinc-600">{kind === 'score' ? 'Score' : 'Chords'}</Text>}
    </TouchableOpacity>
  );
}
