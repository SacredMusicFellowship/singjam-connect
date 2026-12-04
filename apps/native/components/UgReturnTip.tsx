import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { AppState, View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { markUgTripLeft, takeDueUgTrip } from '@/lib/ugTrip';

const DISMISSED_KEY = 'sj-ug-back-tip-dismissed';

// Mirrors web's UgReturnTip: shown when they come back from a UG chart, since
// the UG app reopens the last chart unless you tap its own back arrow first.
export default function UgReturnTip() {
  const insets = useSafeAreaInsets();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        markUgTripLeft();
        return;
      }
      if (state !== 'active' || !takeDueUgTrip()) return;
      AsyncStorage.getItem(DISMISSED_KEY)
        .then((v) => { if (!v) setShow(true); })
        .catch(() => setShow(true));
    });
    return () => sub.remove();
  }, []);

  if (!show) return null;

  function dontShowAgain() {
    setShow(false);
    AsyncStorage.setItem(DISMISSED_KEY, '1').catch(() => {});
  }

  return (
    <View
      className="absolute left-4 right-4 flex-row items-start rounded-xl border border-zinc-200 bg-white py-2.5 pl-3 pr-2 shadow-lg"
      style={{ bottom: insets.bottom + 64 }}
    >
      <View className="flex-1 mr-2">
        <Text className="text-xs text-zinc-600">
          Opening another chart? First tap the back arrow <Ionicons name="chevron-back" size={13} color="#27272a" /> inside the Ultimate Guitar app, or it will open the same song again.
        </Text>
        <TouchableOpacity onPress={dontShowAgain} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} className="mt-1.5 self-start">
          <Text className="text-xs font-medium text-amber-600">{"Don't show this again"}</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => setShow(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Close">
        <Ionicons name="close" size={18} color="#a1a1aa" />
      </TouchableOpacity>
    </View>
  );
}
