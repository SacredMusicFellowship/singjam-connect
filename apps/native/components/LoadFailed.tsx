import { View, Text, TouchableOpacity } from 'react-native';

// In place of a page that couldn't load.
export default function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="mt-16 items-center px-6">
      <Text className="text-sm text-slate-500 text-center">Couldn't load this page.</Text>
      <TouchableOpacity accessibilityRole="button" onPress={onRetry} className="mt-3 px-4 py-2 rounded-full bg-amber-500">
        <Text className="text-sm font-semibold text-white">Try again</Text>
      </TouchableOpacity>
    </View>
  );
}
