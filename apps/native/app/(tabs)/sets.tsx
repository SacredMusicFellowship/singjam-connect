import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, SectionList, TouchableOpacity, RefreshControl,
  Alert, ActivityIndicator, TextInput,
} from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { showOptionsSheet, anchorFrom } from '@/lib/actionSheet';
import { readCache, writeCache } from '@/lib/cache';
import BrandHeader from '@/components/BrandHeader';
import ContentContainer from '@/components/ContentContainer';
import PromptCard from '@/components/PromptCard';
import InlineDropdown from '@/components/InlineDropdown';
import LoadFailed from '@/components/LoadFailed';
import { filterAndSortSets, SET_LIST_ORDER_OPTIONS, type SetListOrder } from '@singjam/core';

const SET_SORT_OPTIONS = SET_LIST_ORDER_OPTIONS.map(({ value, label }) => ({ key: value, label }));

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://singjam.org';

type ApiSet = {
  id: string;
  name: string;
  description: string | null;
  owner_user_id: string;
  link_sharing: 'private' | 'link' | 'public' | null;
  jam_name?: string | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerUsername?: string | null;
};

type ApiPublicSet = {
  id: string;
  name: string;
  description: string | null;
  ownerUserId: string | null;
  ownerName: string | null;
  ownerUsername: string | null;
};

// Shape of `GET /api/sets` — the same payload web's SetsContent renders, so the
// owned/collaborating/public split and its dedupe live in one place.
type SetsData = {
  owned: ApiSet[];
  collaborating: ApiSet[];
  public: ApiPublicSet[];
  publicHasMore?: boolean;
  publicNextCursor?: string | null;
  authenticated: boolean;
};

type CachedSets = { data: SetsData; hasRepertoire: boolean };

type SetItem = {
  id: string;
  name: string;
  description: string | null;
  link_sharing: 'private' | 'link' | 'public' | null;
  isOwner: boolean;
  canCopy: boolean;
  jam_name: string | null;
  ownerUserId: string | null;
  ownerName: string | null;
  ownerUsername: string | null;
};

type SectionKind = 'owned' | 'collaborating' | 'public';
type Section = { title: string; kind: SectionKind; data: SetItem[] };

const SHARING_BADGE: Record<string, { label: string; bg: string; text: string }> = {
  private: { label: 'Private',   bg: 'bg-zinc-100', text: 'text-zinc-500' },
  link:    { label: 'Open join', bg: 'bg-amber-100', text: 'text-amber-700' },
  public:  { label: 'Public',    bg: 'bg-sky-100',   text: 'text-sky-700' },
};

function publicItem(s: ApiPublicSet, authenticated: boolean): SetItem {
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    link_sharing: 'public',
    isOwner: false,
    // Copying a set into your own requires an account, as on web.
    canCopy: authenticated,
    jam_name: null,
    ownerUserId: s.ownerUserId ?? null,
    ownerName: s.ownerName ?? null,
    ownerUsername: s.ownerUsername ?? null,
  };
}

// Pure so cached payloads render through exactly the same path as live ones.
function buildSections(data: SetsData): Section[] {
  const owned: SetItem[] = data.owned.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    link_sharing: s.link_sharing ?? null,
    isOwner: true,
    canCopy: false,
    jam_name: s.jam_name ?? null,
    ownerUserId: null,
    ownerName: null,
    ownerUsername: null,
  }));

  const collaborating: SetItem[] = data.collaborating.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    link_sharing: s.link_sharing ?? null,
    isOwner: false,
    canCopy: true,
    jam_name: s.jam_name ?? null,
    ownerUserId: s.ownerUserId ?? s.owner_user_id ?? null,
    ownerName: s.ownerName ?? null,
    ownerUsername: s.ownerUsername ?? null,
  }));

  const publicSets = data.public.map((s) => publicItem(s, data.authenticated));

  const built: Section[] = [];
  // Signed-out visitors browse public sets only — there is no "your sets" for them.
  if (data.authenticated) built.push({ title: 'Your sets', kind: 'owned', data: owned });
  if (collaborating.length > 0) built.push({ title: 'Collaborating on', kind: 'collaborating', data: collaborating });
  if (publicSets.length > 0 || data.publicHasMore) built.push({ title: 'Public sets', kind: 'public', data: publicSets });
  return built;
}

function SkeletonCard() {
  return (
    <View className="mx-4 mb-3 rounded-2xl border border-zinc-200 bg-white p-4">
      <View className="h-4 w-1/3 bg-zinc-200 rounded mb-2" />
      <View className="h-3 w-1/2 bg-zinc-100 rounded" />
    </View>
  );
}

function NewSetCard({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="mx-4 mb-3 flex-row items-center justify-center rounded-2xl border-2 border-dashed border-zinc-200 py-4"
      style={{ gap: 8 }}
      accessibilityLabel="New set"
    >
      <Ionicons name="add" size={16} color="#a1a1aa" />
      <Text className="text-sm font-medium text-zinc-400">New set</Text>
    </TouchableOpacity>
  );
}

function SetCard({ set, onPress, onMenu, onCopy, onOwnerPress, busy }: {
  set: SetItem;
  onPress: () => void;
  onMenu?: (event: GestureResponderEvent) => void;
  onCopy?: () => void;
  onOwnerPress?: () => void;
  busy?: boolean;
}) {
  // Mirrors web SetCard: the visibility badge is for sets you control, so it is
  // suppressed wherever a Copy action takes its place.
  const badge = !set.canCopy && set.link_sharing ? SHARING_BADGE[set.link_sharing] : null;
  const showChevron = !set.isOwner && !set.canCopy;

  return (
    <View className="mx-4 mb-3 relative">
      <TouchableOpacity
        onPress={onPress}
        className="flex-row items-center rounded-2xl border border-zinc-200 bg-white active:bg-zinc-50"
      >
        <View className="flex-1 min-w-0 p-4">
          <View className="flex-row items-center mb-0.5" style={{ gap: 8 }}>
            {set.isOwner ? (
              <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Owner</Text>
            ) : set.ownerName ? (
              // Nested TouchableOpacity (not Text onPress) so the owner tap wins the
              // touch responder over the card itself, as web's nested button does.
              <View className="flex-row items-center flex-1 min-w-0">
                <Text className="text-xs text-zinc-400">by </Text>
                <TouchableOpacity
                  onPress={onOwnerPress}
                  disabled={!onOwnerPress}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  className="flex-1 min-w-0"
                >
                  <Text className="text-xs font-medium text-zinc-500" numberOfLines={1}>
                    {set.ownerName}
                    {set.ownerUsername && set.ownerName !== set.ownerUsername
                      ? <Text className="font-normal text-zinc-400"> @{set.ownerUsername}</Text>
                      : null}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text className="text-xs font-semibold uppercase tracking-wide text-sky-600">Collaborator</Text>
            )}
            {badge ? (
              <View className={`rounded-full px-2 py-0.5 ${badge.bg}`}>
                <Text className={`text-[10px] font-medium ${badge.text}`}>{badge.label}</Text>
              </View>
            ) : null}
          </View>
          <Text className="font-semibold text-zinc-900" numberOfLines={1}>{set.name}</Text>
          {set.description ? (
            <Text className="text-sm text-zinc-500 mt-0.5" numberOfLines={1}>{set.description}</Text>
          ) : null}
        </View>

        {onCopy ? (
          <View className="pr-3">
            {busy ? (
              <ActivityIndicator size="small" color="#a1a1aa" />
            ) : (
              <TouchableOpacity
                onPress={onCopy}
                className="rounded-full border border-zinc-200 px-3 py-1.5"
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Text className="text-xs font-medium text-zinc-600">Copy</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : showChevron ? (
          <View className="pr-4">
            <Ionicons name="chevron-forward" size={18} color="#d4d4d8" />
          </View>
        ) : null}
      </TouchableOpacity>

      {/* Overlaid on the card's top-right corner rather than laid out in the row,
          mirroring web SetCard — there the menu must sit outside the wrapping
          <Link> so its dropdown can anchor to the card. */}
      {onMenu ? (
        <View className="absolute top-2 right-2">
          {busy ? (
            <View className="rounded-lg bg-white p-1">
              <ActivityIndicator size="small" color="#a1a1aa" />
            </View>
          ) : (
            <TouchableOpacity
              onPress={onMenu}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              className="rounded-lg bg-white p-1"
              accessibilityLabel="More options"
            >
              <Ionicons name="ellipsis-horizontal" size={16} color="#a1a1aa" />
            </TouchableOpacity>
          )}
        </View>
      ) : null}
    </View>
  );
}

export default function SetsScreen() {
  const [sections, setSections] = useState<Section[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [hasRepertoire, setHasRepertoire] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<SetListOrder>('newest');
  const [publicPage, setPublicPage] = useState<{ hasMore: boolean; nextCursor: string | null }>({ hasMore: false, nextCursor: null });
  const publicCursor = useRef<string | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [publicFailed, setPublicFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // A search or a name sort covers every public set, not only the pages loaded so far, as on web.
  const needsAllPublic = publicPage.hasMore && (query.trim() !== '' || order !== 'newest');
  const canLoadMore = publicPage.hasMore && publicPage.nextCursor !== null && !needsAllPublic;
  const router = useRouter();

  const hasAnySets = sections.some((s) => s.data.length > 0);
  const visibleSections = useMemo(
    () => sections
      .map((s) => ({ ...s, data: filterAndSortSets(s.data, query, order) }))
      .filter((s) => s.kind === 'owned' || s.data.length > 0 || (s.kind === 'public' && canLoadMore)),
    [sections, query, order, canLoadMore],
  );
  const noMatches = query.trim() !== '' && !needsAllPublic && visibleSections.every((s) => s.data.length === 0);

  function movePublicPage(page: Pick<SetsData, 'publicHasMore' | 'publicNextCursor'>) {
    publicCursor.current = page.publicNextCursor ?? null;
    setPublicPage({ hasMore: !!page.publicHasMore, nextCursor: publicCursor.current });
  }

  function apply(data: SetsData, repertoire: boolean) {
    setSections(buildSections(data));
    movePublicPage(data);
    setAuthenticated(data.authenticated);
    setHasRepertoire(repertoire);
  }

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    const { data: { session } } = await supabase.auth.getSession();
    const uid = session?.user.id ?? null;

    const res = await fetch(`${WEB_URL}/api/sets`, {
      headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
    }).catch(() => null);

    const data: SetsData | null = res?.ok ? await res.json().catch(() => null) : null;
    setLoadFailed(!data);
    if (!data) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    // Same nudge condition as web: signed in with an empty repertoire.
    let repertoire = true;
    if (data.authenticated && uid) {
      const { count } = await supabase
        .from('user_songs')
        .select('song_id', { count: 'exact', head: true })
        .eq('user_id', uid);
      repertoire = (count ?? 0) > 0;
    }

    writeCache<CachedSets>('/sets', uid, { data, hasRepertoire: repertoire });
    apply(data, repertoire);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    // Paint cached sets immediately on launch; the focus-effect load() below
    // still runs and silently replaces them (web's sessionStorage hydrate).
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const cached = await readCache<CachedSets>('/sets', session?.user.id ?? null);
      if (cached) {
        apply(cached.data, cached.hasRepertoire);
        setLoading(false);
      }
    })();
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    if (needsAllPublic && !loadingPublic && !publicFailed) loadPublic('all');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAllPublic, loadingPublic, publicFailed]);
  useEffect(() => setPublicFailed(false), [needsAllPublic]);

  async function loadPublic(mode: 'more' | 'all') {
    const after = publicCursor.current;
    setLoadingPublic(true);
    setPublicFailed(false);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const path = mode === 'all' ? '/api/sets?public=all' : `/api/sets?public=more&after=${encodeURIComponent(after ?? '')}`;
      const res = await fetch(`${WEB_URL}${path}`, {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
      }).catch(() => null);
      const page: Pick<SetsData, 'public' | 'publicHasMore' | 'publicNextCursor'> | null =
        res?.ok ? await res.json().catch(() => null) : null;
      if (!page) { setPublicFailed(true); return; }
      // The list was refreshed while this page loaded, so the page no longer follows on from it.
      if (mode === 'more' && publicCursor.current !== after) return;
      setSections((prev) => {
        const existing = prev.find((s) => s.kind === 'public');
        const base = mode === 'all' || !existing ? [] : existing.data;
        const seen = new Set(base.map((s) => s.id));
        const data = [...base, ...page.public.filter((s) => !seen.has(s.id)).map((s) => publicItem(s, authenticated))];
        return existing
          ? prev.map((s) => (s.kind === 'public' ? { ...s, data } : s))
          : [...prev, { title: 'Public sets', kind: 'public', data }];
      });
      movePublicPage(page);
    } finally {
      setLoadingPublic(false);
    }
  }

  async function apiFetch(path: string, method: 'POST' | 'DELETE') {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    return fetch(`${WEB_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
  }

  async function copySet(set: SetItem) {
    setBusyId(set.id);
    try {
      const res = await apiFetch(`/api/sets/${set.id}/copy`, 'POST');
      if (res?.ok) {
        const { id } = await res.json();
        router.push({ pathname: '/set/[id]' as any, params: { id } });
      } else {
        Alert.alert('Copy failed', 'Something went wrong copying this set.');
      }
    } finally {
      setBusyId(null);
    }
  }

  function confirmDelete(set: SetItem) {
    Alert.alert('Delete this set?', "This can't be undone.", [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Yes, delete',
        style: 'destructive',
        onPress: async () => {
          // Drop the row now and restore it if the call fails, rather than
          // leaving it on screen for a round-trip plus a full list refetch.
          const previous = sections;
          setBusyId(set.id);
          setSections(prev => prev
            .map(s => ({ ...s, data: s.data.filter(x => x.id !== set.id) }))
            .filter(s => s.data.length > 0));
          try {
            const res = await apiFetch(`/api/sets/${set.id}`, 'DELETE');
            if (res?.ok) load();
            else {
              setSections(previous);
              Alert.alert('Delete failed', 'Something went wrong deleting this set.');
            }
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }

  function openSetMenu(set: SetItem, event: GestureResponderEvent) {
    showOptionsSheet({
      title: set.name,
      anchor: anchorFrom(event),
      options: [
        { label: 'Copy set', onPress: () => copySet(set) },
        { label: 'Delete set', destructive: true, onPress: () => confirmDelete(set) },
      ],
    });
  }

  return (
    <View className="flex-1 bg-slate-50">
      <BrandHeader />
      <ContentContainer>
      <View className="px-4 pt-4 pb-3 bg-white border-b border-zinc-100">
        <Text className="text-2xl font-bold text-zinc-900">Sets</Text>
        <Text className="text-sm text-zinc-500 mt-0.5">Build song lists for your jams and gigs.</Text>
        {!loading && hasAnySets ? (
          <View className="mt-3" style={{ gap: 12 }}>
            <View className="flex-row items-center rounded-xl border border-zinc-200 px-3 py-2">
              <Ionicons name="search" size={16} color="#a1a1aa" />
              <TextInput
                className="flex-1 text-zinc-900 ml-2"
                placeholder="Search sets by name, jam, or owner"
                placeholderTextColor="#a1a1aa"
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Search sets"
              />
              {query.length > 0 ? (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Clear search">
                  <Ionicons name="close" size={16} color="#a1a1aa" />
                </TouchableOpacity>
              ) : null}
            </View>
            <View className="flex-row px-1">
              <InlineDropdown value={order} options={SET_SORT_OPTIONS} onChange={setOrder} accessibilityLabel="Sort" />
            </View>
          </View>
        ) : null}
      </View>

      {loading ? (
        <View className="pt-4">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
        </View>
      ) : loadFailed && sections.length === 0 ? (
        <LoadFailed onRetry={() => { setLoading(true); load(); }} />
      ) : (
        <SectionList
          sections={visibleSections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <SetCard
              set={item}
              onPress={() => router.push({ pathname: '/set/[id]' as any, params: { id: item.id } })}
              onMenu={item.isOwner ? (e) => openSetMenu(item, e) : undefined}
              onCopy={item.canCopy ? () => copySet(item) : undefined}
              onOwnerPress={
                item.ownerUserId
                  ? () => router.push({ pathname: '/profile/[id]' as any, params: { id: item.ownerUserId } })
                  : undefined
              }
              busy={busyId === item.id}
            />
          )}
          renderSectionHeader={({ section }) => (
            <View>
              <View className="px-4 pt-5 pb-2">
                <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  {section.title}
                </Text>
              </View>
              {/* Sets are ordered newest-first, so the create affordance sits at
                  the top of your own sets — where the new one will appear. It is
                  the only entry point, and doubles as the empty state. */}
              {section.kind === 'owned' ? (
                <NewSetCard onPress={() => router.push('/set/new' as any)} />
              ) : null}
            </View>
          )}
          SectionSeparatorComponent={() => null}
          renderSectionFooter={({ section }) =>
            section.kind === 'public' && canLoadMore ? (
              <TouchableOpacity
                onPress={() => loadPublic('more')}
                disabled={loadingPublic}
                className={`mx-4 mb-3 items-center rounded-full border border-zinc-200 bg-white py-2.5 ${loadingPublic ? 'opacity-60' : ''}`}
              >
                <Text className="text-sm font-medium text-zinc-600">
                  {loadingPublic ? 'Loading…' : 'Load more'}
                </Text>
              </TouchableOpacity>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor="#d97706"
            />
          }
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={
            <>
              {noMatches ? (
                <Text className="px-4 pt-4 text-sm text-zinc-500">No sets match “{query.trim()}”.</Text>
              ) : null}
              {authenticated && !hasRepertoire ? (
                <View className="mt-4">
                  <PromptCard
                    variant="nudge"
                    title="Your repertoire is empty"
                    body="Add songs you know to build sets for your jams and performances."
                    actionLabel="Browse songs →"
                    onAction={() => router.push('/songs' as any)}
                  />
                </View>
              ) : null}
            </>
          }
          ListFooterComponent={
            <>
              {publicFailed ? (
                <View className="flex-row px-5" style={{ gap: 4 }}>
                  <Text className="text-sm text-red-600">Couldn't load more sets.</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => loadPublic(needsAllPublic ? 'all' : 'more')}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Text className="text-sm font-medium text-red-600 underline">Try again</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {!authenticated ? (
                <View className="mt-4">
                  <PromptCard
                    variant="guest"
                    title="Build sets for your jams and gigs"
                    body="Sign up to build your own sets, track your repertoire, and find jam partners who know the same songs."
                    actionLabel="Sign up →"
                    onAction={() => router.push('/(auth)/sign-in?mode=signup' as any)}
                  />
                </View>
              ) : null}
            </>
          }
          stickySectionHeadersEnabled={false}
        />
      )}
      </ContentContainer>
    </View>
  );
}
