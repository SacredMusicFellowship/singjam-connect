import { useEffect, useState } from 'react';
import { Linking, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://singjam.org';

// "Edit" beside a text's, tune's, prayer's or recording artist's name (or the list of them) for admins and song editors. The editor
// is web-only, so it opens in the browser, as on a song's page.
export default function EditCatalogButton({ path }: { path: string }) {
  const [canEdit, setCanEdit] = useState(false);
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (!cancelled) setCanEdit(data?.role === 'admin' || data?.role === 'song_editor');
    });
    return () => { cancelled = true; };
  }, []);
  if (!canEdit) return null;
  return (
    <TouchableOpacity onPress={() => Linking.openURL(`${WEB_URL}${path}`)} className="flex-row items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5">
      <Text className="text-slate-600 text-sm">Edit</Text>
      <Ionicons name="open-outline" size={13} color="#94a3b8" />
    </TouchableOpacity>
  );
}
