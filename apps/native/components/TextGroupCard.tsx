import { Pressable, Text, View } from 'react-native';
import { browsePath, settingMelody, songCardPills, type BrowseSongRow, type TextGroup } from '@singjam/core';

// One text on a songwriter's page who wrote its words, with each melody it's
// sung to (as on web). You know a setting rather than the words alone, so adding
// is on each setting's screen.
export default function TextGroupCard({ text, onOpenBrowse, onView }: {
  text: TextGroup<BrowseSongRow>;
  onOpenBrowse: (webPath: string) => void;
  onView: (song: { song_id: string }) => void;
}) {
  const first = text.rows[0];
  const pills = songCardPills({ forms: first.forms, occasions: first.occasions, genres: first.genres, communities: first.communities, languages: first.languages });
  return (
    <Pressable onPress={() => onOpenBrowse(browsePath('text', text.slug))} className="mx-4 mb-2 rounded-2xl border border-zinc-200 bg-white p-4">
      <Text className="font-medium text-zinc-900">{text.title}</Text>
      <Text className="text-sm text-zinc-500">
        Words · sung to{' '}
        {text.rows.map((r, i) => (
          <Text key={r.song_id}>
            {i > 0 ? ', ' : null}
            <Text className="text-zinc-700" onPress={() => onView(r)}>{settingMelody(r)}</Text>
          </Text>
        ))}
      </Text>
      {pills.length > 0 ? (
        <View className="mt-2 flex-row flex-wrap" style={{ gap: 6 }}>
          {pills.map((p) => (
            <Text key={`${p.type}:${p.name}`} onPress={() => onOpenBrowse(browsePath(p.type, p.slug))} className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-500">
              {p.name}
            </Text>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}
