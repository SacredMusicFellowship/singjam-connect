import { memo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatJammers, songRowText, type CardIdentity, type RecordingArtistCredit } from '@singjam/core';
import { showOptionsSheet, anchorFrom } from '@/lib/actionSheet';
import RolePill from '@/components/RolePill';
import MyKeyChip from '@/components/MyKeyChip';
import ChordsChip from '@/components/ChordsChip';
import { SongRowLine } from '@/components/SongRowTitle';

export type RepertoireCardSong = {
  song_id: string;
  title: string;
  confidence: string;
  key_note: string | null;
  tonality?: string | null;
  display_artist: string | null;
  byline?: string | null;
  card_identity?: CardIdentity;
  recording_artists?: RecordingArtistCredit[] | null;
  composers: string[];
  cultures: string[];
  communities?: string[];
  productions: string[];
  popularity: number;
  chord_chart_url?: string | null;
  score_url?: string | null;
};

// Every callback takes the song back rather than being bound to it, so a list
// can hand each row the same functions and let memo skip the untouched ones.
type Props = {
  song: RepertoireCardSong;
  // A card of its own (search results), rather than a joined row of the list.
  card?: boolean;
  selected: boolean;
  isLast: boolean;
  onToggleSelect: (song: RepertoireCardSong) => void;
  onConfidenceChange: (song: RepertoireCardSong, confidence: string) => void;
  onKeyTap: (song: RepertoireCardSong) => void;
  onAddToSet: (song: RepertoireCardSong) => void;
  onView: (song: RepertoireCardSong) => void;
};

// Mirrors the repertoire row in web's repertoire/page.tsx at phone width: checkbox,
// title + (songwriters) with the role beside it, production/artist line, jammer
// count, then the member's own key, Add to set and the chart in equal columns,
// lined up with the title.
function RepertoireCard({
  song, card = false, selected, isLast,
  onToggleSelect, onConfidenceChange, onKeyTap, onAddToSet, onView,
}: Props) {
  const [buttonWidth, setButtonWidth] = useState<number | null>(null);

  function handleConfidenceTap(event: GestureResponderEvent) {
    showOptionsSheet({
      title: song.title,
      anchor: anchorFrom(event),
      options: [
        { label: 'Lead', onPress: () => onConfidenceChange(song, 'lead') },
        { label: 'Support', onPress: () => onConfidenceChange(song, 'support') },
        { label: 'Learn', onPress: () => onConfidenceChange(song, 'learn') },
      ],
    });
  }

  const row = songRowText({
    title: song.title,
    byline: song.byline,
    displayArtist: song.display_artist,
    composers: song.composers,
    cultures: song.cultures,
    recordingArtists: song.recording_artists,
    identity: song.card_identity,
    productions: song.productions,
  });

  return (
    <View
      className={`mx-4 border-zinc-200 p-4 ${card ? 'mb-2 rounded-md border' : `border-x border-b ${isLast ? 'rounded-b-md' : ''}`} ${
        selected ? 'bg-amber-50' : 'bg-white'
      }`}
    >
      <View className="flex-row items-start">
        <TouchableOpacity
          onPress={() => onToggleSelect(song)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="mt-0.5 mr-3"
        >
          <Ionicons
            name={selected ? 'checkbox' : 'square-outline'}
            size={20}
            color={selected ? '#d97706' : '#d4d4d8'}
          />
        </TouchableOpacity>

        <View className="flex-1 min-w-0">
          <TouchableOpacity onPress={() => onView(song)}>
            <Text numberOfLines={1}>
              <Text className="font-medium text-zinc-900">{song.title}</Text>
              {row.writers ? <Text className="text-zinc-400"> ({row.writers})</Text> : null}
            </Text>
          </TouchableOpacity>
          <SongRowLine shows={row.shows} credits={row.credits} className="text-sm text-zinc-500 mt-0.5" empty="—" />
          {song.popularity > 0 && (
            <Text className="text-xs text-zinc-400 mt-0.5">
              {formatJammers(song.popularity)}
            </Text>
          )}
        </View>

        {/* As wide as the chart button below it, so the two line up. */}
        <View className="ml-2" style={buttonWidth ? { width: buttonWidth } : undefined}>
          <RolePill level={song.confidence} onPress={handleConfidenceTap} size="md" />
        </View>
      </View>

      <View
        className="flex-row items-center mt-3 ml-8"
        style={{ gap: 8 }}
        onLayout={(e) => setButtonWidth((e.nativeEvent.layout.width - 2 * 8) / 3)}
      >
        <MyKeyChip value={song.key_note} tonality={song.tonality} onPress={() => onKeyTap(song)} size="md" fullLabel />
        <TouchableOpacity
          onPress={() => onAddToSet(song)}
          className="items-center justify-center rounded-full border border-zinc-200 bg-white px-2 py-1.5"
          style={{ flex: 1 }}
          accessibilityLabel="Add to set"
        >
          <Text numberOfLines={1} className="text-xs text-zinc-600">Add to set</Text>
        </TouchableOpacity>
        {/* With no chart its column stays empty, so the buttons line up from song to song. */}
        {song.chord_chart_url ? <ChordsChip url={song.chord_chart_url} label /> : song.score_url ? <ChordsChip url={song.score_url} kind="score" label /> : <View style={{ flex: 1 }} />}
      </View>
    </View>
  );
}

export default memo(RepertoireCard);
