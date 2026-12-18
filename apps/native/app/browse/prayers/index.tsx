import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { loadPrayerIndex, type PrayerIndexGroup } from '@singjam/core';
import { supabase } from '@/lib/supabase';
import ContentContainer from '@/components/ContentContainer';
import EditCatalogButton from '@/components/EditCatalogButton';
import { nativeBrowseHref } from '@/lib/browseLinks';

// Every prayer songs sing, by tradition and part of the service — web's /prayers.
export default function PrayerIndexScreen() {
  const router = useRouter();
  const [traditions, setTraditions] = useState<PrayerIndexGroup[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { loadPrayerIndex(supabase).then(setTraditions, () => setError(true)); }, []);
  const open = (href: string) => router.push(nativeBrowseHref(href) as any);

  return (
    <>
      <Stack.Screen options={{ title: 'Prayers', headerTintColor: '#d97706', headerRight: () => <EditCatalogButton path="/song-editor/prayers" /> }} />
      <ScrollView className="flex-1 bg-slate-50">
        <ContentContainer>
          <View className="px-4 pb-12">
            <Text className="text-sm text-slate-500 mt-4">Prayers and parts of services whose words songs on SingJam sing, or follow. Grey numbers are songs.</Text>
            {!traditions && !error && <ActivityIndicator className="mt-10" color="#d97706" />}
            {error && <Text className="text-sm text-slate-500 mt-10 text-center">Couldn't load prayers. Go back and try again.</Text>}
            {traditions?.map(t => (
              <View key={t.title}>
                <Text className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 mt-6">{t.title}</Text>
                {t.groups.map(({ chip, prayers }) => (
                  <View key={chip.href} className="mb-2">
                    <TouchableOpacity onPress={() => open(chip.href)} className="py-1.5">
                      <Text className="text-sm font-medium text-slate-900">{chip.label}<Text className="font-normal text-slate-500">{`  ${chip.count}`}</Text></Text>
                    </TouchableOpacity>
                    <View className="flex-row flex-wrap">
                      {prayers.map(p => (
                        <TouchableOpacity key={p.href} onPress={() => open(p.href)} className="px-3 py-1.5 rounded-full border border-slate-200 bg-white mr-2 mb-2">
                          <Text className="text-sm text-slate-700">{p.label}<Text className="text-slate-500">{`  ${p.count}`}</Text></Text>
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
