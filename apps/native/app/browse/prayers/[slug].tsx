import { useLocalSearchParams } from 'expo-router';
import { BrowseScreen } from '../[kind]/[slug]';

// A prayer or part of a service (/browse/prayers/kaddish), as web's /prayers pages.
export default function PrayerRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <BrowseScreen kind="prayer" slug={slug} />;
}
