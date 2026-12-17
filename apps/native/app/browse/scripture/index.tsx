import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { loadScriptureIndex, type ScriptureIndexGroup } from '@singjam/core';
import { supabase } from '@/lib/supabase';
import ContentContainer from '@/components/ContentContainer';
import { nativeBrowseHref } from '@/lib/browseLinks';

// Every book of scripture songs set, with its chapters — web's /scripture.
export default function ScriptureIndexScreen() {
  const router = useRouter();
  const [groups, setGroups] = useState<ScriptureIndexGroup[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { loadScriptureIndex(supabase).then(setGroups, () => setError(true)); }, []);
  const open = (href: string) => router.push(nativeBrowseHref(href) as any);

  return (
    <>
      <Stack.Screen options={{ title: 'Scripture', headerTintColor: '#d97706' }} />
      <ScrollView className="flex-1 bg-slate-50">
        <ContentContainer>
          <View className="px-4 pb-12">
            <Text className="text-sm text-slate-500 mt-4">Books and chapters whose words songs on SingJam set or draw on. Grey numbers are songs.</Text>
            {!groups && !error && <ActivityIndicator className="mt-10" color="#d97706" />}
            {error && <Text className="text-sm text-slate-500 mt-10 text-center">Couldn't load scripture. Go back and try again.</Text>}
            {groups?.map(g => (
              <View key={g.title}>
                <Text className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 mt-6">{g.title}</Text>
                {g.books.map(({ chip, chapters }) => (
                  <View key={chip.href} className="mb-2">
                    <TouchableOpacity onPress={() => open(chip.href)} className="py-1.5">
                      <Text className="text-sm font-medium text-slate-900">{chip.label}<Text className="font-normal text-slate-500">{`  ${chip.count}`}</Text></Text>
                    </TouchableOpacity>
                    <View className="flex-row flex-wrap">
                      {chapters.map(c => (
                        <TouchableOpacity key={c.href} onPress={() => open(c.href)} accessibilityLabel={`${chip.label}, chapter ${c.label}`} className="px-3 py-1.5 rounded-full border border-slate-200 bg-white mr-2 mb-2">
                          <Text className="text-sm text-slate-700">{c.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ContentContainer>
      </ScrollView>
    </>
  );
}
