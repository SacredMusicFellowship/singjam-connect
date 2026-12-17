import { useState, type ReactNode } from 'react';
import { View, Text, TouchableOpacity, Linking } from 'react-native';
import { stanzasShown, type WordsTab } from '@singjam/core';

// Web's TextWords: a text's words, a tab for each version, the first verses
// until "Show all", and where they come from. On a text's page
// (`headingOutside`) the words need no heading, and the tabs sit above the box.
export default function TextWords({ tabs, note, headingOutside = false }: { tabs: WordsTab[]; note?: ReactNode; headingOutside?: boolean }) {
  const [active, setActive] = useState(0);
  const [all, setAll] = useState(false);
  if (!tabs.length) return null;
  const tab = tabs[Math.min(active, tabs.length - 1)];
  const shown = all ? tab.stanzas.length : stanzasShown(tab.stanzas);
  return (
    <View className={headingOutside ? '' : 'rounded-xl border border-slate-200 bg-white p-4'}>
      <View className={`flex-row flex-wrap items-center ${headingOutside ? (tabs.length > 1 ? 'mb-2' : 'hidden') : 'justify-between mb-3'}`} style={{ gap: 8 }}>
        {headingOutside ? null : <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Words</Text>}
        {tabs.length > 1 ? (
          <View accessibilityRole="tablist" className="flex-row flex-wrap" style={{ gap: 4 }}>
            {tabs.map((t, i) => (
              <TouchableOpacity
                key={`${t.kind}:${t.language}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: i === active }}
                onPress={() => setActive(i)}
                className={`rounded-full px-3 py-1 ${i === active ? 'bg-slate-800' : ''}`}
              >
                <Text className={`text-xs font-medium ${i === active ? 'text-white' : 'text-slate-600'}`}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>
      <View className={headingOutside ? 'rounded-xl border border-slate-200 bg-white p-4' : ''}>
      <View style={{ gap: 14 }}>
        {tab.stanzas.slice(0, shown).map((stanza, i) => (
          <Text key={i} className={`text-slate-800 ${tab.rtl ? 'text-base leading-7' : 'text-sm leading-6'}`} style={{ writingDirection: tab.rtl ? 'rtl' : 'ltr', textAlign: tab.rtl ? 'right' : 'left' }}>
            {stanza.join('\n')}
          </Text>
        ))}
      </View>
      {stanzasShown(tab.stanzas) < tab.stanzas.length ? (
        <TouchableOpacity onPress={() => setAll(!all)} className="mt-3" accessibilityState={{ expanded: all }}>
          <Text className="text-sm font-medium text-amber-700">{all ? 'Show fewer verses' : `Show all ${tab.stanzas.length} verses`}</Text>
        </TouchableOpacity>
      ) : null}
      <Text className="mt-3 text-xs text-slate-400" onPress={tab.source_url ? () => Linking.openURL(tab.source_url!) : undefined}>{tab.credit}</Text>
      {note ? <Text className="mt-1 text-xs text-slate-500">{note}</Text> : null}
      </View>
    </View>
  );
}
