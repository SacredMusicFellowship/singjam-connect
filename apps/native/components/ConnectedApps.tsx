import { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { OAuthGrant } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

function connectedOn(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// Same list as the web Account page: apps such as ChatGPT or Claude that the
// member allowed, each with a Disconnect that revokes the grant.
export default function ConnectedApps() {
  const [grants, setGrants] = useState<OAuthGrant[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      supabase.auth.oauth.listGrants().then(({ data, error }) => {
        if (error) setError("Couldn't load your connected apps.");
        setGrants(data ?? []);
      });
    }, []),
  );

  async function disconnect(clientId: string) {
    setError(null);
    const { error } = await supabase.auth.oauth.revokeGrant({ clientId });
    if (error) {
      setError("Couldn't disconnect that app. Please try again.");
      return;
    }
    setGrants((g) => (g ?? []).filter((grant) => grant.client.id !== clientId));
  }

  function confirmDisconnect(clientId: string, name: string) {
    Alert.alert(`Disconnect ${name}?`, `${name} loses access to your SingJam account straight away.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: () => disconnect(clientId) },
    ]);
  }

  return (
    <View className="mx-4 mt-6">
      <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2 px-1">Connected apps</Text>
      <View className="rounded-xl border border-zinc-100 overflow-hidden bg-white">
        {!grants ? (
          <View className="px-4 py-4">
            <View className="h-4 w-32 bg-zinc-200 rounded mb-2" />
            <View className="h-3 w-24 bg-zinc-100 rounded" />
          </View>
        ) : grants.length === 0 ? (
          <Text className="px-4 py-4 text-zinc-600">
            No apps are connected. You can connect ChatGPT or Claude to plan set lists and keep your songs up to date.{' '}
            <Text className="text-amber-600 underline" onPress={() => Linking.openURL('https://singjam.org/assistants')}>
              How it works
            </Text>
          </Text>
        ) : (
          grants.map((grant, i) => {
            const name = grant.client.name?.trim() || 'An app';
            return (
              <View key={grant.client.id} className={`px-4 py-3 flex-row items-center gap-3 ${i ? 'border-t border-zinc-100' : ''}`}>
                <View className="flex-1">
                  <Text className="text-zinc-900 font-medium">{name}</Text>
                  <Text className="text-zinc-500 text-xs mt-0.5">Connected {connectedOn(grant.granted_at)}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => confirmDisconnect(grant.client.id, name)}
                  accessibilityLabel={`Disconnect ${name}`}
                  className="rounded-full border border-zinc-200 px-3 py-1.5"
                >
                  <Text className="text-zinc-700 text-sm">Disconnect</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>
      {grants && grants.length > 0 ? (
        <Text className="text-zinc-500 text-xs mt-2 px-1">
          A disconnected app loses access straight away. To use it again, connect it again from the app.
        </Text>
      ) : null}
      {error ? <Text className="text-red-500 text-sm mt-2 px-1">{error}</Text> : null}
    </View>
  );
}
