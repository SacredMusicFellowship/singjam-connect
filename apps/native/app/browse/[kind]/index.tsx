import { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { BROWSE_INDEX, loadBrowseIndex, type BrowseChip, type BrowseIndexKind } from '@singjam/core';
import { supabase } from '@/lib/supabase';
import ContentContainer from '@/components/ContentContainer';
import EditCatalogButton from '@/components/EditCatalogButton';
import LoadFailed from '@/components/LoadFailed';
import { nativeBrowseHref } from '@/lib/browseLinks';

const KINDS: Record<string, BrowseIndexKind> = { people: 'person', artists: 'artist', texts: 'text', tunes: 'tune' };

// Every songwriter, recording artist, text or tune with songs, A–Z — web's
// /people, /artists, /texts and /tunes. A search box stands in for web's jump-to-letter row.
export default function BrowseIndexScreen() {
  const { kind: segment } = useLocalSearchParams<{ kind: string }>();
  const router = useRouter();
  const kind = KINDS[segment ?? ''] ?? null;
  const [chips, setChips] = useState<BrowseChip[] | null>(null);
  const [query, setQuery] = useState('');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!kind) return;
    let live = true;
    setFailed(false);
    loadBrowseIndex(supabase, kind).then(c => { if (live) setChips(c); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [kind, attempt]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? (chips ?? []).filter(c => c.label.toLowerCase().includes(q)) : chips ?? [];
  }, [chips, query]);

  if (!kind) {
    return (<><Stack.Screen options={{ title: 'Not found', headerTintColor: '#d97706' }} /><Text className="text-sm text-slate-500 mt-16 text-center">This page doesn't exist.</Text></>);
  }
  const { title, one, about } = BROWSE_INDEX[kind];
  return (
    <>
      <Stack.Screen options={{
        title, headerTintColor: '#d97706',
        headerRight: kind === 'text' || kind === 'tune' ? () => <EditCatalogButton path={`/song-editor/${kind}s`} /> : undefined,
      }} />
      <ContentContainer>
        <View className="flex-1 bg-slate-50">
          {about && <Text className="mx-4 mt-3 text-sm text-slate-500">{about}</Text>}
          <TextInput
            className="mx-4 mt-3 mb-2 border border-zinc-200 rounded-xl px-3 py-2 text-zinc-900 bg-white"
            placeholder={`Find a ${one}`}
            placeholderTextColor="#a1a1aa"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {failed ? (
            <LoadFailed onRetry={() => setAttempt(a => a + 1)} />
          ) : chips === null ? (
            <ActivityIndicator className="mt-10" color="#d97706" />
          ) : (
            <FlatList
              data={shown}
              keyExtractor={c => c.href}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => router.push(nativeBrowseHref(item.href) as any)} className="px-4 py-3 border-b border-zinc-100 bg-white flex-row justify-between">
                  <Text className="text-zinc-900">{item.label}</Text>
                  <Text className="text-zinc-400">{item.count}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text className="text-sm text-zinc-500 text-center mt-10">No matches.</Text>}
            />
          )}
        </View>
      </ContentContainer>
    </>
  );
}
