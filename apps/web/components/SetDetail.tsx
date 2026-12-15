"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { canRemoveSetSong, createLatestWinsQueue, createRefetchGate, fetchAllRows, mergeOwnKnowledge, mergeRefetchedSetSongs, jamPath, reorderSongsForPlayed, setPath, formatComposersLong, setSongExportText, setSongTonality, SONG_SORT_LABEL, songTagNames, webUrl, setSharingChoices, switchesToOpenJoin, OPEN_JOIN_MINUTES_BEFORE_JAM } from "@singjam/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { matchesSearch } from "@/lib/normalizeSearch";
import SearchInput from "@/components/SearchInput";
import SetSongRow from "@/components/SetSongRow";
import {
  YoutubeIcon,
  SpotifyIcon,
  UltimateGuitarIcon,
  getPrimaryYoutubeId,
  getPrimarySpotifyUrl,
  getSpotifyTrackId,
  CSV_COLUMN_OPTIONS,
  type CsvColumnKey,
  type Song,
  type Participant,
  type Collaborator,
  type SongKnowledge,
  type PlaylistLink,
  type SetData,
} from "@/components/setDetailShared";

// Split out of the main bundle: dnd-kit only loads for editors, the invite
// panel on first open, and the add-songs panel only for signed-in viewers.
const SetSortableSongList = dynamic(() => import("@/components/SetSortableSongList"));
const SetInvitePanel = dynamic(() => import("@/components/SetInvitePanel"), {
  loading: () => <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />,
});
const SetSongPanel = dynamic(() => import("@/components/SetSongPanel"), {
  loading: () => <div className="h-12 animate-pulse rounded-xl bg-zinc-100" />,
});

const EMPTY_KEYS = new Map<string, string>();

// Server renders this tab has already shown. The back button replays a cached
// render, so a render seen before means the page may be out of date.
const seenRenders = new Set<string>();

const CSV_COLUMNS_KEY = "set-csv-columns";

export default function SetDetail({
  set,
  initialSongs,
  collaborators: initialCollaborators,
  accessRequests: initialAccessRequests = [],
  currentUserId,
  currentUserSingingVoice = null,
  canEdit,
  isOwner,
  canManage = false,
  isAdmin,
  canEditLinks,
  isPublicViewer = false,
  songKnowledge: initialSongKnowledge = [],
  canAccessJam = false,
  jamShortCode = null,
  linkedJam = null,
  renderId,
}: {
  set: SetData;
  initialSongs: Song[];
  collaborators: Collaborator[];
  accessRequests?: Collaborator[];
  currentUserId: string | null;
  currentUserSingingVoice?: string | null;
  canEdit: boolean;
  isOwner: boolean;
  canManage?: boolean;
  isAdmin: boolean;
  canEditLinks: boolean;
  isPublicViewer?: boolean;
  songKnowledge?: SongKnowledge[];
  canAccessJam?: boolean;
  jamShortCode?: string | null;
  linkedJam?: { visibility: string; starts_at: string | null; ends_at: string | null } | null;
  renderId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = supabaseBrowser();
  // Order, key, played and leader saves go out one at a time per song (the order
  // per set), latest tap winning. While one is settling, live updates for that
  // field are ignored: they describe an earlier tap and used to flip it back.
  const syncRef = useRef(createLatestWinsQueue());

  const [songs, setSongs] = useState(initialSongs);
  const [songKnowledge, setSongKnowledge] = useState(initialSongKnowledge);
  const [userSingingVoice, setUserSingingVoice] = useState(currentUserSingingVoice ?? null);
  const [collaborators, setCollaborators] = useState(initialCollaborators);
  const myRole = collaborators.find((c: any) => c.user_id === currentUserId && c.status === "accepted")?.role;
  const [accessRequests, setAccessRequests] = useState(initialAccessRequests);
  const [editingName, setEditingName] = useState(false);
  const editingNameRef = useRef(editingName);
  const [nameValue, setNameValue] = useState(set.name);
  const [descValue, setDescValue] = useState(set.description ?? "");
  const [songListFilter, setSongListFilter] = useState("");
  const [songSort, setSongSort] = useState<"custom" | "az" | "za" | "popularity">("custom");
  const [globalSongPopularity, setGlobalSongPopularity] = useState<Map<string, number>>(new Map());
  const [userRepertoire, setUserRepertoire] = useState(new Map<string, string>());
  const [showInvitePanel, setShowInvitePanel] = useState(false);
  const [showAllCollaborators, setShowAllCollaborators] = useState(false);
  const [linkSharing, setLinkSharing] = useState<"private" | "link" | "public">(set.link_sharing ?? "private");
  const [openJoinAt, setOpenJoinAt] = useState(set.open_join_at ?? null);
  const [savingName, setSavingName] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [setMenuOpen, setSetMenuOpen] = useState(false);
  const setMenuRef = useRef<HTMLDivElement>(null);
  const participantIdsRef = useRef<Set<string>>(
    new Set([set.owner_user_id, ...initialCollaborators.map((c) => c.user_id).filter((id): id is string => Boolean(id))])
  );
  const songIdsRef = useRef<Set<string>>(new Set(initialSongs.map((s) => s.song_id)));
  const pendingSongRefreshRef = useRef<Set<string>>(new Set());
  const songRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [creatingPlaylist, setCreatingPlaylist] = useState<"youtube" | "spotify" | null>(null);
  const [lastSyncedYoutubeFingerprint, setLastSyncedYoutubeFingerprint] = useState<string | null>(set.youtube_playlist_fingerprint ?? null);
  const [lastSyncedSpotifyFingerprint, setLastSyncedSpotifyFingerprint] = useState<string | null>(set.spotify_playlist_fingerprint ?? null);
  const [playlistLinks, setPlaylistLinks] = useState<{ youtube?: PlaylistLink; spotify?: PlaylistLink }>({
    youtube: set.youtube_playlist_id ? { url: `https://www.youtube.com/playlist?list=${set.youtube_playlist_id}` } : undefined,
    spotify: set.spotify_playlist_id ? { url: `https://open.spotify.com/playlist/${set.spotify_playlist_id}` } : undefined,
  });
  const [playlistError, setPlaylistError] = useState<"youtube" | "spotify" | "spotify_auth_expired" | null>(null);
  const [ugPlaylistUrl, setUgPlaylistUrl] = useState<string | null>(set.ultimate_guitar_playlist_url ?? null);
  // Typed in by the set's owner and shown to everyone, so only a web address becomes a link.
  const safeUgPlaylistUrl = webUrl(ugPlaylistUrl);
  const [editingUgPlaylist, setEditingUgPlaylist] = useState(false);
  const [ugPlaylistInput, setUgPlaylistInput] = useState("");
  const [showCsvOptions, setShowCsvOptions] = useState(false);
  const [csvColumns, setCsvColumns] = useState<Record<CsvColumnKey, boolean>>(() => {
    const defaults = Object.fromEntries(CSV_COLUMN_OPTIONS.map(({ key }) => [key, false])) as Record<CsvColumnKey, boolean>;
    return { ...defaults, subtitle: true, key: true, leader: true };
  });
  // The columns last chosen in this browser, as the PDF builder keeps its choices.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CSV_COLUMNS_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        setCsvColumns((prev) => Object.fromEntries(Object.keys(prev).map((k) => [k, typeof saved[k] === "boolean" ? saved[k] : prev[k as CsvColumnKey]])) as Record<CsvColumnKey, boolean>);
      }
    } catch {}
  }, []);
  function toggleCsvColumn(key: CsvColumnKey, on: boolean) {
    setCsvColumns((prev) => {
      const next = { ...prev, [key]: on };
      try { localStorage.setItem(CSV_COLUMNS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  useEffect(() => {
    const token = searchParams.get("invite");
    if (!token || !currentUserId) return;
    fetch(`/api/sets/${set.id}/invite/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).then(() => router.replace(setPath(set)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The viewer's songs, paged (a full repertoire passes 1,000 rows). Their own
  // part and key on this set come from the same read, so a key set on a song
  // page shows as soon as you're back, before the full refresh lands.
  async function loadUserRepertoire() {
    if (!currentUserId) return;
    const userId = currentUserId;
    const mine = await fetchAllRows<{ song_id: string; confidence: string; key_note: string | null }>((from, to) =>
      supabase.from("user_songs").select("song_id, confidence, key_note").eq("user_id", userId).order("song_id").range(from, to)
    ).catch(() => null);
    if (!mine) return;
    setUserRepertoire(new Map(mine.map((r) => [r.song_id, r.confidence])));
    setSongKnowledge((prev) => mergeOwnKnowledge(prev, userId, mine, songIdsRef.current, participantIdsRef.current.has(userId)) as SongKnowledge[]);
  }

  useEffect(() => {
    loadUserRepertoire();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

  // Changes made while this page wasn't showing (another tab, the song page,
  // a dropped connection) don't arrive live, so coming back asks the server
  // again. The current list stays on screen until the new one arrives.
  const refetchGateRef = useRef(createRefetchGate());
  function refreshFromServer() {
    if (!refetchGateRef.current()) return;
    router.refresh();
    loadUserRepertoire();
  }

  useEffect(() => {
    if (renderId) {
      if (seenRenders.has(renderId)) refreshFromServer();
      seenRenders.add(renderId);
    }
    const onVisible = () => { if (document.visibilityState === "visible") refreshFromServer(); };
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) refreshFromServer(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A refresh brings new server props: take them, keeping any field whose save
  // is still settling.
  const propsSongsRef = useRef(initialSongs);
  useEffect(() => {
    if (propsSongsRef.current === initialSongs) return;
    propsSongsRef.current = initialSongs;
    setSongs((prev) => mergeRefetchedSetSongs(prev, initialSongs, syncRef.current.isPending));
    setSongKnowledge(initialSongKnowledge);
    setCollaborators(initialCollaborators);
    setAccessRequests(initialAccessRequests);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSongs]);

  useEffect(() => {
    if (!setMenuOpen) return;
    function onClickOutside(e: MouseEvent) {
      if (setMenuRef.current && !setMenuRef.current.contains(e.target as Node)) {
        setSetMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [setMenuOpen]);

  useEffect(() => {
    participantIdsRef.current = new Set([
      set.owner_user_id,
      ...collaborators.map((c) => c.user_id).filter((id): id is string => Boolean(id)),
    ]);
  }, [collaborators, set.owner_user_id]);

  useEffect(() => {
    songIdsRef.current = new Set(songs.map((s) => s.song_id));
  }, [songs]);

  useEffect(() => {
    editingNameRef.current = editingName;
  }, [editingName]);

  useEffect(() => {
    function scheduleSongRefresh(songId: string) {
      if (!songIdsRef.current.has(songId)) return;
      pendingSongRefreshRef.current.add(songId);
      if (songRefreshTimerRef.current) return;
      songRefreshTimerRef.current = setTimeout(async () => {
        const ids = Array.from(pendingSongRefreshRef.current);
        pendingSongRefreshRef.current.clear();
        songRefreshTimerRef.current = null;
        const { data } = await supabase
          .from("songs")
          .select(
            "id, title, display_artist, byline, card, song_productions(productions(name)), slug, chord_chart_url, score_url, tonality, year, meter, song_composers(people(name)), song_lyricists(people(name)), song_tags(context, tags(name, type)), song_recording_artists(position, youtube_url, spotify_url)"
          )
          .in("id", ids);
        if (!data) return;
        const bySongId = new Map(data.map((d: any) => [d.id, d]));
        setSongs((prev) =>
          prev.map((s) => {
            const fresh = bySongId.get(s.song_id);
            return fresh ? { ...s, songs: fresh } : s;
          })
        );
      }, 400);
    }

    const channel = supabase
      .channel(`set-detail-${set.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "set_collaborators", filter: `set_id=eq.${set.id}` },
        async (payload) => {
          const row = payload.new as any;
          if (row.status !== "accepted") return;
          const currentSongIds = Array.from(songIdsRef.current);
          const [profileRes, knowledgeRes] = await Promise.all([
            supabase.from("profiles").select("display_name, last_name, username, avatar_url").eq("id", row.user_id).single(),
            currentSongIds.length > 0
              ? supabase.from("user_songs").select("user_id, song_id, confidence, key_note").eq("user_id", row.user_id).in("song_id", currentSongIds).in("confidence", ["lead", "support", "learn"])
              : Promise.resolve({ data: [] as any[] }),
          ]);
          const newCollab: Collaborator = {
            id: row.id,
            user_id: row.user_id,
            status: "accepted",
            role: row.role,
            profiles: (profileRes.data as any) ?? null,
          };
          setCollaborators((prev) => {
            if (prev.some((c) => c.id === row.id)) return prev;
            return [...prev, newCollab].sort((a, b) => {
              const nameA = (a.profiles?.display_name ?? a.profiles?.username ?? "").toLowerCase();
              const nameB = (b.profiles?.display_name ?? b.profiles?.username ?? "").toLowerCase();
              return nameA.localeCompare(nameB);
            });
          });
          if (knowledgeRes.data?.length) {
            setSongKnowledge((prev) => [
              ...prev.filter((k) => k.user_id !== row.user_id),
              ...(knowledgeRes.data as SongKnowledge[]),
            ]);
          }
          participantIdsRef.current.add(row.user_id);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "set_collaborators", filter: `set_id=eq.${set.id}` },
        async (payload) => {
          const row = payload.new as any;
          const old = payload.old as any;
          if (row.status === "accepted" && old.status !== "accepted") {
            // Request approved — fetch profile and knowledge, add as collaborator
            const currentSongIds = Array.from(songIdsRef.current);
            const [profileRes, knowledgeRes] = await Promise.all([
              supabase.from("profiles").select("display_name, last_name, username, avatar_url").eq("id", row.user_id).single(),
              currentSongIds.length > 0
                ? supabase.from("user_songs").select("user_id, song_id, confidence, key_note").eq("user_id", row.user_id).in("song_id", currentSongIds).in("confidence", ["lead", "support", "learn"])
                : Promise.resolve({ data: [] as any[] }),
            ]);
            const newCollab: Collaborator = {
              id: row.id,
              user_id: row.user_id,
              status: "accepted",
              role: row.role,
              profiles: (profileRes.data as any) ?? null,
            };
            setCollaborators((prev) => {
              if (prev.some((c) => c.id === row.id)) return prev;
              return [...prev, newCollab].sort((a, b) => {
                const nameA = (a.profiles?.display_name ?? a.profiles?.username ?? "").toLowerCase();
                const nameB = (b.profiles?.display_name ?? b.profiles?.username ?? "").toLowerCase();
                return nameA.localeCompare(nameB);
              });
            });
            if (knowledgeRes.data?.length) {
              setSongKnowledge((prev) => [
                ...prev.filter((k) => k.user_id !== row.user_id),
                ...(knowledgeRes.data as SongKnowledge[]),
              ]);
            }
            participantIdsRef.current.add(row.user_id);
          } else if (row.status === "accepted") {
            // Role changed for existing collaborator
            setCollaborators((prev) => prev.map((c) => c.id === row.id ? { ...c, role: row.role } : c));
          }
        }
      )
      .on(
        // Supabase doesn't support filtering DELETE events, and set_collaborators
        // has RLS enabled, so the old row in the payload is primary-key-only even
        // with full replica identity — look up the removed user_id from local
        // state instead of trusting payload.old.user_id.
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "set_collaborators" },
        (payload) => {
          const row = payload.old as any;
          setCollaborators((prev) => {
            const removed = prev.find((c) => c.id === row.id);
            if (removed?.user_id) {
              participantIdsRef.current.delete(removed.user_id);
              setSongKnowledge((prevK) => prevK.filter((k) => k.user_id !== removed.user_id));
            }
            return prev.filter((c) => c.id !== row.id);
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_songs" },
        (payload) => {
          const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as any;
          if (!participantIdsRef.current.has(row.user_id) || !songIdsRef.current.has(row.song_id)) return;
          if (payload.eventType === "DELETE") {
            setSongKnowledge((prev) =>
              prev.filter((k) => !(k.user_id === row.user_id && k.song_id === row.song_id))
            );
          } else {
            if (!["lead", "support", "learn"].includes(row.confidence)) return;
            setSongKnowledge((prev) => [
              ...prev.filter((k) => !(k.user_id === row.user_id && k.song_id === row.song_id)),
              { user_id: row.user_id, song_id: row.song_id, confidence: row.confidence, key_note: row.key_note ?? null },
            ]);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "set_songs", filter: `set_id=eq.${set.id}` },
        async (payload) => {
          const row = payload.new as any;
          const participantIds = Array.from(participantIdsRef.current);
          const [songRes, knowledgeRes] = await Promise.all([
            supabase
              .from("set_songs")
              .select(
                "id, song_id, position, key_note, notes, played, leader_user_ids, added_by_user_id, songs(title, display_artist, byline, card, song_productions(productions(name)), slug, chord_chart_url, score_url, tonality, year, meter, song_composers(people(name)), song_lyricists(people(name)), song_tags(context, tags(name, type)), song_recording_artists(position, youtube_url, spotify_url))"
              )
              .eq("id", row.id)
              .single(),
            participantIds.length > 0
              ? supabase
                  .from("user_songs")
                  .select("user_id, song_id, confidence, key_note")
                  .eq("song_id", row.song_id)
                  .in("user_id", participantIds)
                  .in("confidence", ["lead", "support", "learn"])
              : Promise.resolve({ data: [] as any[] }),
          ]);
          const { data } = songRes;
          if (!data) return;
          setSongs((prev) => {
            if (prev.some((s) => s.id === row.id)) return prev;
            const withoutOptimistic = prev.filter((s) => s.song_id !== row.song_id);
            return [...withoutOptimistic, data as unknown as Song].sort((a, b) => a.position - b.position);
          });
          if (knowledgeRes.data?.length) {
            setSongKnowledge((prev) => [
              ...prev.filter((k) => k.song_id !== row.song_id),
              ...(knowledgeRes.data as SongKnowledge[]),
            ]);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "set_songs", filter: `set_id=eq.${set.id}` },
        (payload) => {
          const row = payload.new as any;
          setSongs((prev) =>
            prev
              .map((s) =>
                s.id === row.id
                  ? {
                      ...s,
                      ...settledFields(s, row),
                      notes: row.notes,
                    }
                  : s
              )
              .sort((a, b) => a.position - b.position)
          );
        }
      )
      .on(
        // Supabase doesn't support filtering DELETE events, so this subscribes to
        // every set_songs deletion and relies on the id match below to no-op for
        // rows that don't belong to this set.
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "set_songs" },
        (payload) => {
          const row = payload.old as any;
          setSongs((prev) => prev.filter((s) => s.id !== row.id));
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "sets", filter: `id=eq.${set.id}` },
        (payload) => {
          const row = payload.new as any;
          if (!editingNameRef.current) {
            setNameValue(row.name);
            setDescValue(row.description ?? "");
          }
          setLinkSharing(row.link_sharing);
          setOpenJoinAt(row.open_join_at ?? null);
          setUgPlaylistUrl(row.ultimate_guitar_playlist_url ?? null);
          setLastSyncedYoutubeFingerprint(row.youtube_playlist_fingerprint ?? null);
          setLastSyncedSpotifyFingerprint(row.spotify_playlist_fingerprint ?? null);
          setPlaylistLinks((prev) => ({
            youtube: row.youtube_playlist_id
              ? { ...prev.youtube, url: `https://www.youtube.com/playlist?list=${row.youtube_playlist_id}` }
              : undefined,
            spotify: row.spotify_playlist_id
              ? { ...prev.spotify, url: `https://open.spotify.com/playlist/${row.spotify_playlist_id}` }
              : undefined,
          }));
        }
      )
      .on(
        // Unfiltered: this covers every song in the catalog, not just this
        // set's songs, since postgres_changes filters can't scope to a
        // dynamic "song is in this set" list. scheduleSongRefresh no-ops for
        // songs outside songIdsRef.
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "songs" },
        (payload) => {
          const row = payload.new as any;
          scheduleSongRefresh(row.id);
        }
      );

    for (const joinTable of [
      "song_composers",
      "song_lyricists",
      "song_tags",
      "song_recording_artists",
    ]) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: joinTable },
        (payload) => {
          const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as any;
          scheduleSongRefresh(row.song_id);
        }
      );
    }

    // Rejoining after a dropped connection: anything sent meanwhile was missed.
    let joined = false;
    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      if (joined) refreshFromServer();
      joined = true;
    });

    return () => { supabase.removeChannel(channel); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set.id]);

  const isSolo = collaborators.length === 0;

  const songIdsKey = useMemo(() => songs.map((s) => s.song_id).sort().join(","), [songs]);

  useEffect(() => {
    if (!isSolo || songs.length === 0) { setGlobalSongPopularity(new Map()); return; }
    supabase.rpc("song_popularity_for", { p_song_ids: songs.map((s) => s.song_id) }).then(({ data }) => {
      const map = new Map<string, number>();
      for (const row of (data ?? []) as any[]) {
        map.set(row.song_id, Number(row.user_count));
      }
      setGlobalSongPopularity(map);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSolo, songIdsKey]);

  async function handleAddToRepertoire(songId: string, confidence: string) {
    await supabase
      .from("user_songs")
      .upsert({ user_id: currentUserId!, song_id: songId, confidence }, { onConflict: "user_id,song_id" });
    setUserRepertoire((prev) => new Map(prev).set(songId, confidence));
    setSongKnowledge((prev) => [
      ...prev.filter((k) => !(k.user_id === currentUserId! && k.song_id === songId)),
      { user_id: currentUserId!, song_id: songId, confidence, key_note: prev.find((k) => k.user_id === currentUserId && k.song_id === songId)?.key_note ?? null },
    ]);
  }


  async function handleRemoveSong(songId: string) {
    const removed = songs.find((s) => s.song_id === songId);
    setSongs((prev) => prev.filter((s) => s.song_id !== songId));
    const res = await fetch(`/api/sets/${set.id}/songs/${songId}`, { method: "DELETE" });
    if (!res.ok && removed) {
      setSongs((prev) => {
        const idx = prev.findIndex((s) => s.position >= removed.position);
        const next = [...prev];
        next.splice(idx === -1 ? next.length : idx, 0, removed);
        return next;
      });
    }
  }

  function handleMediaAdded(songId: string, field: "youtube_url" | "spotify_url" | "chord_chart_url", url: string, target: "song" | "recording") {
    setSongs((prev) =>
      prev.map((s) => {
        if (s.song_id !== songId) return s;
        if (target === "song") return { ...s, songs: { ...s.songs, [field]: url } };
        const recordings = [...s.songs.song_recording_artists].sort((a, b) => a.position - b.position);
        recordings[0] = { ...(recordings[0] ?? { position: 0, youtube_url: null, spotify_url: null }), [field]: url };
        return { ...s, songs: { ...s.songs, song_recording_artists: recordings } };
      })
    );
  }

  function settledFields(local: Song, server: { position: number; key_note: string | null; played: boolean; leader_user_ids: string[] | null }) {
    const q = syncRef.current;
    return {
      position: q.isPending("order") ? local.position : server.position,
      key_note: q.isPending(`key:${local.id}`) ? local.key_note : server.key_note,
      played: q.isPending(`played:${local.id}`) ? local.played : server.played,
      leader_user_ids: q.isPending(`leaders:${local.id}`) ? local.leader_user_ids : server.leader_user_ids ?? [],
    };
  }

  // After a failed save, show what the server actually has.
  async function resyncSongs() {
    const rows = await fetchAllRows<any>((from, to) =>
      supabase
        .from("set_songs")
        .select("id, position, key_note, played, leader_user_ids")
        .eq("set_id", set.id)
        .order("id")
        .range(from, to)
    ).catch(() => null);
    if (!rows) return;
    const byId = new Map(rows.map((r) => [r.id, r]));
    setSongs((prev) =>
      prev
        .map((s) => (byId.has(s.id) ? { ...s, ...settledFields(s, byId.get(s.id)) } : s))
        .sort((a, b) => a.position - b.position)
    );
  }

  function patchSong(songId: string, body: Record<string, unknown>) {
    return fetch(`/api/sets/${set.id}/songs/${songId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then((res) => (res.ok ? res.json() : null));
  }

  function saveOrder(list: Song[]) {
    const order = list.map((s) => ({ id: s.id, position: s.position }));
    syncRef.current.run(
      "order",
      () =>
        fetch(`/api/sets/${set.id}/songs/reorder`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order }),
        }).then((res) => res.ok),
      (ok) => { if (!ok) resyncSongs(); }
    );
  }

  function handleKeyChanged(id: string, key: string | null) {
    const entry = songs.find((s) => s.id === id);
    if (!entry) return;
    setSongs((prev) => prev.map((s) => s.id === id ? { ...s, key_note: key } : s));
    syncRef.current.run(`key:${id}`, () => patchSong(entry.song_id, { key_note: key }), (json) => {
      if (!json) resyncSongs();
    });
  }

  async function handleNotesChanged(id: string, notes: string | null) {
    const entry = songs.find((s) => s.id === id);
    if (!entry) return;
    setSongs((prev) => prev.map((s) => s.id === id ? { ...s, notes } : s));
    const res = await fetch(`/api/sets/${set.id}/songs/${entry.song_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) setSongs((prev) => prev.map((s) => s.id === id ? { ...s, notes: entry.notes } : s));
  }

  function handleTogglePlayed(id: string, played: boolean) {
    const entry = songs.find((s) => s.id === id);
    if (!entry) return;
    const reordered = reorderSongsForPlayed(songs, id, played).map((s, i) => ({ ...s, position: i }));
    setSongs(reordered);
    syncRef.current.run(`played:${id}`, () => patchSong(entry.song_id, { played }), (json) => {
      if (!json) resyncSongs();
    });
    saveOrder(reordered);
  }

  function handleLeadersChanged(id: string, leaderUserIds: string[]) {
    const entry = songs.find((s) => s.id === id);
    if (!entry) return;
    setSongs((prev) => prev.map((s) => s.id === id ? { ...s, leader_user_ids: leaderUserIds } : s));
    if (currentUserId && leaderUserIds.includes(currentUserId) && !userRepertoire.has(entry.song_id)) {
      setUserRepertoire((prev) => new Map(prev).set(entry.song_id, "lead"));
    }
    // Guests can only add or remove themselves; the server merges that into the
    // current leaders so it can't undo a change someone else just made.
    const body = canManage
      ? { leader_user_ids: leaderUserIds }
      : { self_leader: !!currentUserId && leaderUserIds.includes(currentUserId) };
    syncRef.current.run(`leaders:${id}`, () => patchSong(entry.song_id, body), (json) => {
      if (!json || !Array.isArray(json.leader_user_ids)) { resyncSongs(); return; }
      const keepKey = syncRef.current.isPending(`key:${id}`);
      setSongs((prev) => prev.map((s) => s.id === id ? {
        ...s,
        leader_user_ids: json.leader_user_ids,
        ...(!keepKey && "key_note" in json ? { key_note: json.key_note } : {}),
      } : s));
    });
  }

  const participants: Participant[] = [
    ...(set.profiles ? [{ user_id: set.owner_user_id, display_name: set.profiles.display_name, last_name: set.profiles.last_name ?? null, username: set.profiles.username, avatar_url: set.profiles.avatar_url ?? null }] : []),
    ...collaborators.filter((c) => c.user_id).map((c) => ({
      user_id: c.user_id!,
      display_name: c.profiles?.display_name ?? null,
      last_name: c.profiles?.last_name ?? null,
      username: c.profiles?.username ?? null,
      avatar_url: c.profiles?.avatar_url ?? null,
    })),
  ];

  function renderSongRow(song: Song, index: number) {
    const knowledgeForSong = songKnowledgeMap.get(song.song_id) ?? new Map<string, string>();
    const hasEligible = [...knowledgeForSong.values()].some((c) => c === "lead");
    const rowParticipants = isPublicViewer
      ? []
      : participants.filter((p) => knowledgeForSong.has(p.user_id) || (song.leader_user_ids ?? []).includes(p.user_id));
    return (
      <SetSongRow
        song={song}
        index={index}
        canManage={canManage}
        canRemove={canRemoveSetSong(isOwner, myRole, song.added_by_user_id, currentUserId)}
        canEditLinks={canEditLinks}
        isPublicViewer={isPublicViewer}
        participants={rowParticipants}
        hasEligible={hasEligible}
        participantKnowledge={knowledgeForSong}
        participantKeys={songKeyMap.get(song.song_id) ?? EMPTY_KEYS}
        currentUserId={currentUserId}
        currentUserSingingVoice={userSingingVoice}
        myConfidence={userRepertoire.get(song.song_id) ?? null}
        onMediaAdded={handleMediaAdded}
        onKeyChanged={handleKeyChanged}
        onNotesChanged={handleNotesChanged}
        onLeadersChanged={handleLeadersChanged}
        onAddToRepertoire={handleAddToRepertoire}
        onVoiceUpdated={setUserSingingVoice}
        onTogglePlayed={handleTogglePlayed}
        onRemove={handleRemoveSong}
        signInUrl={currentUserId ? undefined : `/auth?next=${setPath(set)}`}
      />
    );
  }

  const sortedSongs = useMemo(() => {
    if (songSort === "custom") return songs;
    const copy = [...songs];
    if (songSort === "az") return copy.sort((a, b) => a.songs.title.localeCompare(b.songs.title));
    if (songSort === "za") return copy.sort((a, b) => b.songs.title.localeCompare(a.songs.title));
    if (isSolo) {
      return copy.sort(
        (a, b) => (globalSongPopularity.get(b.song_id) ?? 0) - (globalSongPopularity.get(a.song_id) ?? 0)
      );
    }
    const scores = new Map<string, number>();
    for (const k of songKnowledge) {
      if (k.confidence === "lead" || k.confidence === "support") {
        scores.set(k.song_id, (scores.get(k.song_id) ?? 0) + 1);
      }
    }
    return copy.sort((a, b) => (scores.get(b.song_id) ?? 0) - (scores.get(a.song_id) ?? 0));
  }, [songs, songSort, isSolo, globalSongPopularity, songKnowledge]);

  const visibleSongs = songListFilter
    ? sortedSongs.filter((s) =>
        matchesSearch(`${s.songs.title} ${s.songs.byline ?? ""} ${s.songs.display_artist ?? ""}`, songListFilter)
      )
    : sortedSongs;

  // Build a per-song lookup: songId → Map<userId, confidence>
  const songKnowledgeMap = new Map<string, Map<string, string>>();
  const songKeyMap = new Map<string, Map<string, string>>();
  for (const k of songKnowledge) {
    if (!songKnowledgeMap.has(k.song_id)) songKnowledgeMap.set(k.song_id, new Map());
    songKnowledgeMap.get(k.song_id)!.set(k.user_id, k.confidence);
    if (k.key_note) {
      if (!songKeyMap.has(k.song_id)) songKeyMap.set(k.song_id, new Map());
      songKeyMap.get(k.song_id)!.set(k.user_id, k.key_note);
    }
  }

  function handleMoveSong(oldIndex: number, newIndex: number) {
    const next = [...songs];
    const [moved] = next.splice(oldIndex, 1);
    next.splice(newIndex, 0, moved);
    const reordered = next.map((s, i) => ({ ...s, position: i }));

    setSongs(reordered);
    saveOrder(reordered);
  }

  async function handleSaveName() {
    if (!nameValue.trim()) return;
    setSavingName(true);
    await fetch(`/api/sets/${set.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nameValue.trim(), description: descValue.trim() || null }),
    });
    setSavingName(false);
    setEditingName(false);
  }

  async function handleChangeCollaboratorRole(collaboratorId: string, role: "editor" | "viewer" | "co-owner") {
    const prev = collaborators;
    setCollaborators((cs) => cs.map((c) => c.id === collaboratorId ? { ...c, role } : c));
    const res = await fetch(`/api/sets/${set.id}/collaborators`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collaboratorId, role }),
    });
    if (!res.ok) setCollaborators(prev);
  }

  async function handleRemoveCollaborator(collaboratorId: string) {
    const removed = collaborators.find((c) => c.id === collaboratorId);
    setCollaborators((prev) => prev.filter((c) => c.id !== collaboratorId));
    const res = await fetch(`/api/sets/${set.id}/invite/link`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteId: collaboratorId }),
    });
    if (!res.ok && removed) setCollaborators((prev) => [...prev, removed].sort((a, b) => {
      const nameA = (a.profiles?.display_name ?? a.profiles?.username ?? "").toLowerCase();
      const nameB = (b.profiles?.display_name ?? b.profiles?.username ?? "").toLowerCase();
      return nameA.localeCompare(nameB);
    }));
  }

  async function handleApproveRequest(requestId: string, role: "editor" | "viewer") {
    const request = accessRequests.find((r) => r.id === requestId);
    if (!request) return;
    setAccessRequests((prev) => prev.filter((r) => r.id !== requestId));
    setCollaborators((prev) => [...prev, { ...request, status: "accepted", role }].sort((a, b) => {
      const nameA = (a.profiles?.display_name ?? a.profiles?.username ?? "").toLowerCase();
      const nameB = (b.profiles?.display_name ?? b.profiles?.username ?? "").toLowerCase();
      return nameA.localeCompare(nameB);
    }));
    const res = await fetch(`/api/sets/${set.id}/collaborators`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collaboratorId: requestId, role }),
    });
    if (!res.ok) {
      setAccessRequests((prev) => [...prev, request]);
      setCollaborators((prev) => prev.filter((c) => c.id !== requestId));
    }
  }

  async function handleDenyRequest(requestId: string) {
    setAccessRequests((prev) => prev.filter((r) => r.id !== requestId));
    await fetch(`/api/sets/${set.id}/invite/link`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteId: requestId }),
    });
  }

  async function handleSetLinkSharing(value: "private" | "link" | "public") {
    const prev = linkSharing;
    setLinkSharing(value);
    const res = await fetch(`/api/sets/${set.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ link_sharing: value }),
    });
    if (!res.ok) setLinkSharing(prev);
  }

  function handleCSVDownload() {
    // Leaders and notes are collaborator-only, so never export them for non-collaborator viewers.
    const columns = CSV_COLUMN_OPTIONS.filter(({ key, collaboratorsOnly }) => csvColumns[key] && (!collaboratorsOnly || !isPublicViewer));
    const cell = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    // Songwriters is two spreadsheet columns, with full names: who wrote the words and who wrote the music.
    const headers = ["#", "Title", ...columns.flatMap(({ key, label }) => (key === "songwriters" ? ["Words", "Music"] : [label]))];

    const rows = sortedSongs.map((s, i) => {
      const { subtitle } = setSongExportText(s.songs);
      const names = (rows: { people?: { name?: string | null } | null }[] | null | undefined) => (rows ?? []).map((r) => r.people?.name).filter(Boolean) as string[];
      const words = formatComposersLong(names(s.songs.song_lyricists), songTagNames(s.songs.song_tags, "culture", "lyrics"));
      const music = formatComposersLong(names(s.songs.song_composers), songTagNames(s.songs.song_tags, "culture", "music"));
      const leaderNames = (s.leader_user_ids ?? [])
        .map((uid) => {
          const p = participants.find((pt) => pt.user_id === uid);
          return p?.display_name ?? p?.username ?? "";
        })
        .filter(Boolean)
        .join(", ");
      const videoId = getPrimaryYoutubeId(s.songs);
      const values: Record<Exclude<CsvColumnKey, "songwriters">, string | number | null | undefined> = {
        subtitle,
        key: s.key_note,
        tonality: setSongTonality(s.songs),
        leader: leaderNames,
        notes: s.notes,
        artist: s.songs.display_artist,
        year: s.songs.year,
        meter: s.songs.meter,
        genres: songTagNames(s.songs.song_tags, "genre").join("; "),
        themes: songTagNames(s.songs.song_tags, "theme").join("; "),
        singjam: s.songs.slug ? `https://singjam.org/songs/${s.songs.slug}` : "",
        youtube: videoId ? `https://www.youtube.com/watch?v=${videoId}` : "",
        spotify: getPrimarySpotifyUrl(s.songs),
        chords: s.songs.chord_chart_url,
      };
      return [i + 1, cell(s.songs.title), ...columns.flatMap(({ key }) => (key === "songwriters" ? [cell(words), cell(music)] : [cell(values[key])]))].join(",");
    });

    // The byte-order mark tells Excel the file is UTF-8, so "·" and accented letters survive.
    const csv = "\uFEFF" + [headers.map(cell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${set.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setShowCsvOptions(false);
  }

  async function handleCreatePlaylist(platform: "youtube" | "spotify") {
    setCreatingPlaylist(platform);
    setPlaylistError(null);
    const res = await fetch(`/api/sets/${set.id}/playlists/${platform}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ songOrder: sortedSongs.map((s) => s.song_id) }),
    });
    if (res.ok) {
      const data = await res.json();
      setPlaylistLinks(prev => ({ ...prev, [platform]: { url: data.url, added: data.added, total: data.total } }));
      if (platform === "youtube") setLastSyncedYoutubeFingerprint(data.fingerprint ?? null);
      else setLastSyncedSpotifyFingerprint(data.fingerprint ?? null);
    } else {
      const data = await res.json().catch(() => ({}));
      setPlaylistError(platform === "spotify" && data.error === "spotify_auth_expired" ? "spotify_auth_expired" : platform);
    }
    setCreatingPlaylist(null);
  }

  // Shows the link the server checked and saved, not the text box's contents.
  async function handleSaveUgPlaylist() {
    setEditingUgPlaylist(false);
    const res = await fetch(`/api/sets/${set.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ultimate_guitar_playlist_url: ugPlaylistInput }),
    }).catch(() => null);
    const json = res?.ok ? await res.json() : null;
    if (json && "ultimate_guitar_playlist_url" in json) setUgPlaylistUrl(json.ultimate_guitar_playlist_url);
    setUgPlaylistInput("");
  }

  async function handleDeleteSet() {
    setDeleting(true);
    await fetch(`/api/sets/${set.id}`, { method: "DELETE" });
    router.push("/sets");
  }

  async function handleCopySet() {
    setCopying(true);
    setSetMenuOpen(false);
    const res = await fetch(`/api/sets/${set.id}/copy`, { method: "POST" });
    if (res.ok) {
      router.push(setPath(await res.json()));
    } else {
      setCopying(false);
    }
  }

  const sortIds = (fp: string | null) => (fp ?? "").split(",").filter(Boolean).sort().join(",");
  const youtubeFingerprint = useMemo(
    () => sortIds(songs.map(s => getPrimaryYoutubeId(s.songs)).filter(Boolean).join(",")),
    [songs]
  );
  const spotifyFingerprint = useMemo(
    () => sortIds(songs.map(s => getSpotifyTrackId(getPrimarySpotifyUrl(s.songs))).filter(Boolean).join(",")),
    [songs]
  );
  const youtubeOutdated = !!playlistLinks.youtube && sortIds(lastSyncedYoutubeFingerprint) !== youtubeFingerprint;
  const spotifyOutdated = !!playlistLinks.spotify && sortIds(lastSyncedSpotifyFingerprint) !== spotifyFingerprint;

  const ownerFullName = [set.profiles?.display_name, set.profiles?.last_name].filter(Boolean).join(" ") || set.profiles?.username || "Unknown";

  return (
    <div className="space-y-6">
      {(playlistLinks.youtube?.added !== undefined || playlistLinks.spotify?.added !== undefined || playlistError) && (
        <div className={`rounded-xl border px-4 py-3 space-y-1.5 ${playlistError ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}`}>
          {playlistLinks.youtube?.added !== undefined && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-green-700">
                {playlistLinks.youtube.added < (playlistLinks.youtube.total ?? 0)
                  ? `YouTube playlist synced — ${playlistLinks.youtube.added} of ${playlistLinks.youtube.total} songs added (${(playlistLinks.youtube.total ?? 0) - playlistLinks.youtube.added} have no YouTube link).`
                  : `YouTube playlist synced — all ${playlistLinks.youtube.total} songs added.`}
              </p>
              <a href={playlistLinks.youtube.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-medium text-green-700 underline">Open</a>
            </div>
          )}
          {playlistLinks.spotify?.added !== undefined && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-green-700">
                {playlistLinks.spotify.added < (playlistLinks.spotify.total ?? 0)
                  ? `Spotify playlist synced — ${playlistLinks.spotify.added} of ${playlistLinks.spotify.total} songs added (${(playlistLinks.spotify.total ?? 0) - playlistLinks.spotify.added} have no Spotify link).`
                  : `Spotify playlist synced — all ${playlistLinks.spotify.total} songs added.`}
              </p>
              <a href={playlistLinks.spotify.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-medium text-green-700 underline">Open</a>
            </div>
          )}
          {playlistError && (
            <p className="text-sm text-red-700">
              {playlistError === "spotify_auth_expired"
                ? "Spotify connection has expired — the site admin has been notified. Please try again later."
                : `Couldn’t sync ${playlistError === "youtube" ? "YouTube" : "Spotify"} playlist. Please try again.`}
            </p>
          )}
        </div>
      )}

      {set.jam_id && canAccessJam && (
        <a
          href={jamPath({ id: set.jam_id, short_code: jamShortCode })}
          className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to jam
        </a>
      )}

      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {editingName ? (
            <div className="space-y-2">
              <input
                type="text"
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                className="w-full text-xl font-semibold rounded-xl border border-zinc-300 px-2 py-1 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                autoFocus
              />
              <textarea
                value={descValue}
                onChange={(e) => setDescValue(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="w-full text-sm rounded-xl border border-zinc-300 px-2 py-1 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 resize-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSaveName}
                  disabled={savingName || !nameValue.trim()}
                  className="rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
                >
                  {savingName ? "Saving…" : "Save"}
                </button>
                <button
                  onClick={() => { setEditingName(false); setNameValue(set.name); setDescValue(set.description ?? ""); }}
                  className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-semibold text-zinc-900">{nameValue}</h1>
              {descValue && <p className="text-sm text-zinc-500 mt-0.5">{descValue}</p>}
              <p className="text-xs text-zinc-400 mt-1">
                by{" "}
                {set.profiles?.username ? (
                  <Link href={`/u/${set.profiles.username}`} className="font-medium text-zinc-500 hover:underline">
                    {ownerFullName}
                    {(set.profiles.display_name || set.profiles.last_name) && (
                      <span className="ml-1 font-normal text-zinc-400">@{set.profiles.username}</span>
                    )}
                  </Link>
                ) : (
                  <span className="font-medium text-zinc-500">{ownerFullName}</span>
                )}
              </p>
            </>
          )}
        </div>

        {/* Signed-out visitors get no copy button: SetGuestPrompt at the foot of the page makes that pitch. */}
        {(canManage ? !editingName : !!currentUserId) && (
          <div className="flex items-center gap-1 shrink-0">
            {canManage && (
              <button
                onClick={() => setEditingName(true)}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Edit set name"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                </svg>
              </button>
            )}
            <div className="relative" ref={setMenuRef}>
              <button
                onClick={() => setSetMenuOpen((o) => !o)}
                disabled={copying}
                className="text-zinc-400 hover:text-zinc-600 transition-colors disabled:opacity-50"
                aria-label="More options"
              >
                {copying ? (
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                    <path d="M12 2a10 10 0 0 1 0 20" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                    <circle cx="4" cy="10" r="1.5" />
                    <circle cx="10" cy="10" r="1.5" />
                    <circle cx="16" cy="10" r="1.5" />
                  </svg>
                )}
              </button>
              {setMenuOpen && (
                <div className="absolute right-0 top-full mt-1 w-40 rounded-xl border border-zinc-200 bg-white shadow-lg z-10 overflow-hidden py-1">
                  <button
                    onClick={handleCopySet}
                    className="w-full text-left flex items-center px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    {canManage ? "Copy set" : "Copy to my sets"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Visibility selector — owner and co-owners */}
      {canManage && (
        <div className="rounded-xl border border-zinc-100 bg-white px-3 py-2.5 space-y-2">
          <p className="text-xs font-medium text-zinc-500">Visibility</p>
          <div className="flex gap-0.5 rounded-lg bg-zinc-100 p-0.5">
            {([
              { value: "private", label: "Private" },
              { value: "link",    label: "Open join" },
              { value: "public",  label: "Public" },
            ] as const).filter(({ value }) => setSharingChoices(linkedJam?.visibility).includes(value)).map(({ value, label }) => (
              <button
                key={value}
                onClick={() => handleSetLinkSharing(value)}
                className={`flex-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  linkSharing === value
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-zinc-400">
            {linkSharing === "private" && "Only invited collaborators can access this set."}
            {linkSharing === "link"    && "Logged-in users who visit are automatically joined as viewers."}
            {linkSharing === "public"  && "Anyone with the link can view without signing in."}
          </p>
          {linkSharing === "public" && switchesToOpenJoin({ jamVisibility: linkedJam?.visibility, jamStartsAt: linkedJam?.starts_at, jamEndsAt: linkedJam?.ends_at, openJoinAt: openJoinAt }) && (
            <p className="text-xs text-zinc-400">Switches to Open join {OPEN_JOIN_MINUTES_BEFORE_JAM} minutes before the jam starts, so people sign in to see it.</p>
          )}
        </div>
      )}

      {/* Collaborators — owner first, then accepted collaborators */}
      {!isPublicViewer && <ul className="space-y-2">
        {/* Owner card */}
        <li className="flex items-center gap-2 rounded-xl border border-zinc-100 bg-white px-3 py-2">
          <span className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-xs font-medium text-zinc-600">
            {set.profiles?.avatar_url
              ? <Image src={set.profiles.avatar_url} alt="" fill sizes="28px" className="object-cover" />
              : (set.profiles?.display_name ?? set.profiles?.username ?? "?")[0].toUpperCase()
            }
          </span>
          {set.profiles?.username ? (
            <Link href={`/u/${set.profiles.username}`} className="flex-1 min-w-0 text-sm text-zinc-700 truncate hover:underline">
              {[set.profiles.display_name, set.profiles.last_name].filter(Boolean).join(" ") || set.profiles.username}
            </Link>
          ) : (
            <span className="flex-1 min-w-0 text-sm text-zinc-700 truncate">
              {ownerFullName}
            </span>
          )}
          <span className="shrink-0 rounded-md px-2 py-0.5 text-xs font-medium bg-amber-50 text-amber-700">Owner</span>
        </li>

        {/* Access request cards */}
        {canManage && accessRequests.map((r) => (
          <li key={r.id} className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
            <span className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-100 text-xs font-medium text-amber-700">
              {r.profiles?.avatar_url
                ? <Image src={r.profiles.avatar_url} alt="" fill sizes="28px" className="object-cover" />
                : (r.profiles?.display_name ?? r.profiles?.username ?? "?")[0].toUpperCase()
              }
            </span>
            {r.profiles?.username ? (
              <Link href={`/u/${r.profiles.username}`} className="flex-1 min-w-0 text-sm text-zinc-700 truncate hover:underline">
                {[r.profiles?.display_name, r.profiles?.last_name].filter(Boolean).join(" ") || r.profiles.username}
              </Link>
            ) : (
              <span className="flex-1 min-w-0 text-sm text-zinc-700 truncate">
                {[r.profiles?.display_name, r.profiles?.last_name].filter(Boolean).join(" ") || "Unknown"}
              </span>
            )}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs text-amber-600 mr-1">Requested</span>
              <div className="flex rounded-lg border border-zinc-200 overflow-hidden bg-white">
                {(["editor", "viewer"] as const).map((role) => (
                  <button
                    key={role}
                    onClick={() => handleApproveRequest(r.id, role)}
                    className="px-2.5 py-1 text-xs font-medium capitalize text-zinc-500 hover:bg-zinc-50 hover:text-zinc-700 transition-colors"
                  >
                    {role}
                  </button>
                ))}
              </div>
              <button
                onClick={() => handleDenyRequest(r.id)}
                className="text-xs text-zinc-400 hover:text-red-400 transition-colors"
              >
                Deny
              </button>
            </div>
          </li>
        ))}

        {/* Collaborator cards */}
        {(showAllCollaborators ? collaborators : collaborators.slice(0, 3)).map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-zinc-100 bg-white px-3 py-2">
            <span className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-xs font-medium text-zinc-600">
              {c.profiles?.avatar_url
                ? <Image src={c.profiles.avatar_url} alt="" fill sizes="28px" className="object-cover" />
                : (c.profiles?.display_name ?? c.profiles?.username ?? "?")[0].toUpperCase()
              }
            </span>
            {c.profiles?.username ? (
              <Link href={`/u/${c.profiles.username}`} className="flex-1 min-w-0 text-sm text-zinc-700 truncate hover:underline">
                {[c.profiles?.display_name, c.profiles?.last_name].filter(Boolean).join(" ") || c.profiles.username}
              </Link>
            ) : (
              <span className="flex-1 min-w-0 text-sm text-zinc-700 truncate">
                {[c.profiles?.display_name, c.profiles?.last_name].filter(Boolean).join(" ") || "Unknown"}
              </span>
            )}
            {canManage && (isOwner || c.role !== "co-owner") ? (
              // On a phone the role switcher takes its own line under the name,
              // so the name isn't squeezed down to a couple of letters.
              <div className="flex w-full shrink-0 items-center justify-between gap-2 pl-9 sm:w-auto sm:justify-start sm:pl-0">
                <div className="flex rounded-lg border border-zinc-200 overflow-hidden">
                  {(isOwner ? (["editor", "viewer", "co-owner"] as const) : (["editor", "viewer"] as const)).map((r) => (
                    <button
                      key={r}
                      onClick={() => handleChangeCollaboratorRole(c.id, r)}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                        c.role === r
                          ? "bg-zinc-100 text-zinc-700"
                          : "text-zinc-400 hover:text-zinc-600"
                      }`}
                    >
                      {r === "co-owner" ? "Co-owner" : r.charAt(0).toUpperCase() + r.slice(1)}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => handleRemoveCollaborator(c.id)}
                  className="text-xs text-zinc-400 hover:text-red-400 transition-colors"
                >
                  Remove
                </button>
              </div>
            ) : canManage || canEdit ? (
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                c.role === "co-owner" ? "bg-amber-50 text-amber-700"
                  : c.role === "editor" ? "bg-zinc-100 text-zinc-600"
                  : "bg-zinc-50 text-zinc-400"
              }`}>
                {c.role === "co-owner" ? "Co-owner" : c.role.charAt(0).toUpperCase() + c.role.slice(1)}
              </span>
            ) : null}
          </li>
        ))}

        {collaborators.length > 3 && (
          <li>
            <button
              onClick={() => setShowAllCollaborators((v) => !v)}
              className="text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
            >
              {showAllCollaborators ? "Show less" : `+${collaborators.length - 3} more`}
            </button>
          </li>
        )}
      </ul>}

      {/* Invite belongs with the collaborators above, not the song tools below. */}
      {canEdit && (
        <div className="space-y-2">
            <button
              onClick={() => setShowInvitePanel((v) => !v)}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${showInvitePanel ? "border-zinc-400 bg-zinc-50 text-zinc-900" : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"}`}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
              </svg>
              Invite collaborators
            </button>
            {showInvitePanel && (
              <div>
                <SetInvitePanel
                  setId={set.id}
                  canAssignCoOwner={isOwner}
                  alreadyCollaboratorIds={collaborators.filter((c) => c.user_id).map((c) => c.user_id!)}
                  onCollaboratorAdded={(c) => setCollaborators((prev) => {
                    if (prev.some((existing) => existing.id === c.id)) return prev;
                    return [...prev, c].sort((a, b) => {
                      const nameA = (a.profiles?.display_name ?? a.profiles?.username ?? "").toLowerCase();
                      const nameB = (b.profiles?.display_name ?? b.profiles?.username ?? "").toLowerCase();
                      return nameA.localeCompare(nameB);
                    });
                  })}
                />
              </div>
            )}
        </div>
      )}

      {/* Song tools: playlists, chords, export */}
      <div className="flex flex-wrap gap-2">
        {isAdmin ? (
          !playlistLinks.youtube ? (
            <button
              onClick={() => handleCreatePlaylist("youtube")}
              disabled={!!creatingPlaylist}
              className="flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
            >
              <span className="flex text-red-600"><YoutubeIcon /></span>
              {creatingPlaylist === "youtube" ? "Creating…" : "YouTube playlist"}
            </button>
          ) : youtubeOutdated ? (
            <div className="flex items-center rounded-full border border-zinc-300 overflow-hidden">
              <button
                onClick={() => handleCreatePlaylist("youtube")}
                disabled={!!creatingPlaylist}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
              >
                <span className="flex text-red-600"><YoutubeIcon /></span>
                <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
                {creatingPlaylist === "youtube" ? "Updating…" : "Update"}
              </button>
              <a href={playlistLinks.youtube.url} target="_blank" rel="noopener noreferrer" className="px-3 py-2 text-sm font-medium text-zinc-500 hover:bg-zinc-50 hover:text-zinc-700 transition-colors border-l border-zinc-300">
                Open
              </a>
            </div>
          ) : (
            <div className="flex items-center rounded-full border border-zinc-300 overflow-hidden">
              <a href={playlistLinks.youtube.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
                <span className="flex text-red-600"><YoutubeIcon /></span>
                Open playlist
              </a>
              <button
                onClick={() => handleCreatePlaylist("youtube")}
                disabled={!!creatingPlaylist}
                className="px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 disabled:opacity-50 transition-colors border-l border-zinc-300"
                title="Re-sync playlist"
              >
                {creatingPlaylist === "youtube" ? "…" : "↺"}
              </button>
            </div>
          )
        ) : playlistLinks.youtube ? (
          <a href={playlistLinks.youtube.url} target="_blank" rel="noopener noreferrer" aria-label="YouTube playlist" className="flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
            <span className="flex text-red-600"><YoutubeIcon /></span>
            YouTube
          </a>
        ) : null}

        {canEdit ? (
          !playlistLinks.spotify ? (
            <button
              onClick={() => handleCreatePlaylist("spotify")}
              disabled={!!creatingPlaylist}
              className="flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
            >
              <span className="flex text-green-600"><SpotifyIcon /></span>
              {creatingPlaylist === "spotify" ? "Creating…" : "Spotify playlist"}
            </button>
          ) : spotifyOutdated ? (
            <div className="flex items-center rounded-full border border-zinc-300 overflow-hidden">
              <button
                onClick={() => handleCreatePlaylist("spotify")}
                disabled={!!creatingPlaylist}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
              >
                <span className="flex text-green-600"><SpotifyIcon /></span>
                <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
                {creatingPlaylist === "spotify" ? "Updating…" : "Update"}
              </button>
              <a href={playlistLinks.spotify.url} target="_blank" rel="noopener noreferrer" className="px-3 py-2 text-sm font-medium text-zinc-500 hover:bg-zinc-50 hover:text-zinc-700 transition-colors border-l border-zinc-300">
                Open
              </a>
            </div>
          ) : (
            <div className="flex items-center rounded-full border border-zinc-300 overflow-hidden">
              <a href={playlistLinks.spotify.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
                <span className="flex text-green-600"><SpotifyIcon /></span>
                Open playlist
              </a>
              <button
                onClick={() => handleCreatePlaylist("spotify")}
                disabled={!!creatingPlaylist}
                className="px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 disabled:opacity-50 transition-colors border-l border-zinc-300"
                title="Re-sync playlist"
              >
                {creatingPlaylist === "spotify" ? "…" : "↺"}
              </button>
            </div>
          )
        ) : playlistLinks.spotify ? (
          <a href={playlistLinks.spotify.url} target="_blank" rel="noopener noreferrer" aria-label="Spotify playlist" className="flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
            <span className="flex text-green-600"><SpotifyIcon /></span>
            Spotify
          </a>
        ) : null}

        {canManage ? (
          safeUgPlaylistUrl ? (
            <>
              <div className="flex items-center rounded-full border border-zinc-300 overflow-hidden">
                <a href={safeUgPlaylistUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
                  <UltimateGuitarIcon />
                  UG playlist
                </a>
                <button
                  onClick={() => { setUgPlaylistInput(safeUgPlaylistUrl); setEditingUgPlaylist(true); }}
                  className="px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 transition-colors border-l border-zinc-300"
                  title="Edit URL"
                >
                  ✎
                </button>
              </div>
              {editingUgPlaylist && (
                <div className="basis-full flex items-center gap-2">
                  <input
                    autoFocus
                    value={ugPlaylistInput}
                    onChange={(e) => setUgPlaylistInput(e.target.value)}
                    placeholder="https://www.ultimate-guitar.com/…"
                    className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-100"
                  />
                  <button
                    onClick={handleSaveUgPlaylist}
                    disabled={!ugPlaylistInput.trim()}
                    className="shrink-0 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => { setEditingUgPlaylist(false); setUgPlaylistInput(""); }}
                    className="shrink-0 rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </>
          ) : editingUgPlaylist ? (
            <div className="basis-full flex items-center gap-2">
              <input
                autoFocus
                value={ugPlaylistInput}
                onChange={(e) => setUgPlaylistInput(e.target.value)}
                placeholder="https://www.ultimate-guitar.com/…"
                className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-100"
              />
              <button
                onClick={handleSaveUgPlaylist}
                disabled={!webUrl(ugPlaylistInput)}
                className="shrink-0 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 transition-colors"
              >
                Save
              </button>
              <button
                onClick={() => { setEditingUgPlaylist(false); setUgPlaylistInput(""); }}
                className="shrink-0 rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setEditingUgPlaylist(true)}
              className="flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              <UltimateGuitarIcon />
              UG playlist
            </button>
          )
        ) : safeUgPlaylistUrl ? (
          <a href={safeUgPlaylistUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
            <UltimateGuitarIcon />
            UG playlist
          </a>
        ) : null}

        <button
          onClick={() => setShowCsvOptions((v) => !v)}
          className={`hidden md:flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${showCsvOptions ? "border-zinc-400 bg-zinc-50 text-zinc-900" : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"}`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Export CSV
        </button>
        {showCsvOptions && (
          <div className="hidden md:block basis-full rounded-xl border border-zinc-200 bg-white px-4 py-3 space-y-3">
            <p className="text-xs font-medium text-zinc-500">Columns to include</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {CSV_COLUMN_OPTIONS.filter(({ collaboratorsOnly }) => !collaboratorsOnly || !isPublicViewer).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-1.5 text-sm text-zinc-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={csvColumns[key]}
                    onChange={(e) => toggleCsvColumn(key, e.target.checked)}
                    className="rounded border-zinc-300 accent-amber-500"
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCSVDownload}
                className="rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 transition-colors"
              >
                Download
              </button>
              <button
                onClick={() => setShowCsvOptions(false)}
                className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        <a
          href={`/set/${set.id}/pdf${songSort !== "custom" ? `?order=${sortedSongs.map((s) => s.song_id).join(",")}` : ""}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          Create PDF
        </a>
      </div>

      {/* Song list */}
      <div className="space-y-2">
        {songs.length === 0 && !canEdit && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center">
            <p className="text-sm text-zinc-500">This set has no songs yet.</p>
          </div>
        )}

        {songs.length > 0 && (
          <>
          <SearchInput
            value={songListFilter}
            onChange={(e) => setSongListFilter(e.target.value)}
            onClear={() => setSongListFilter("")}
            placeholder="Filter songs…"
          />
          <div className="flex gap-0.5 rounded-lg bg-zinc-100 p-0.5">
            {([
              { value: "custom", label: "Custom" },
              { value: "az",     label: "A–Z" },
              { value: "za",     label: "Z–A" },
              { value: "popularity", label: SONG_SORT_LABEL.popularity },
            ] as const).map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setSongSort(value)}
                className={`flex-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  songSort === value
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {visibleSongs.length === 0 && (
            <p className="py-4 text-center text-sm text-zinc-400">No songs match &ldquo;{songListFilter}&rdquo;</p>
          )}
          </>
        )}

        {songs.length > 0 && (
          canManage && !songListFilter && songSort === "custom" ? (
            <SetSortableSongList
              contextId={set.id}
              items={songs}
              onMove={handleMoveSong}
              renderRow={(i) => renderSongRow(songs[i], i)}
            />
          ) : (
            visibleSongs.map((song, i) => {
              const originalIndex = songs.indexOf(song);
              const displayNumber = songSort === "custom" ? originalIndex + 1 : i + 1;
              return (
                <div key={song.id} className={`flex items-start gap-2 sm:gap-3 rounded-xl border border-zinc-200 px-2 sm:px-4 py-2.5 sm:py-3 ${song.played ? "bg-zinc-50" : "bg-white"}`}>
                  <span className="shrink-0 mt-0.5 w-6 sm:w-8 text-center text-[10px] sm:text-xs font-semibold text-zinc-300">{displayNumber}</span>
                  {renderSongRow(song, originalIndex)}
                </div>
              );
            })
          )
        )}

        {currentUserId && (
          <SetSongPanel
            setId={set.id}
            jamId={set.jam_id ?? null}
            canEdit={canEdit}
            isSolo={isSolo}
            currentSongIds={songs.map((s) => s.song_id)}
            userRepertoire={userRepertoire}
            userSingingVoice={userSingingVoice}
            onSongAdding={(optimistic) => setSongs((prev) => [...prev, optimistic])}
            onSongAdded={(optimisticId, song, knowledge) => {
              setSongs((prev) => [...prev.filter((s) => s.id !== optimisticId && s.id !== song.id), song]);
              if (knowledge.length) setSongKnowledge((prev) => [...prev, ...knowledge]);
            }}
            onSongAddFailed={(optimisticId) => setSongs((prev) => prev.filter((s) => s.id !== optimisticId))}
            onRepertoireUpdated={(songId, confidence) => setUserRepertoire((prev) => new Map(prev).set(songId, confidence))}
            onVoiceUpdated={setUserSingingVoice}
          />
        )}
      </div>

      {/* Danger zone */}
      {isOwner && (
        <section className="pt-4 border-t border-zinc-100 space-y-2">
          {confirmDelete ? (
            <div className="space-y-2">
              <p className="text-sm text-zinc-600">Delete this set? This cannot be undone.</p>
              <div className="flex gap-2">
                <button
                  onClick={handleDeleteSet}
                  disabled={deleting}
                  className="rounded-full bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-400 disabled:opacity-50 transition-colors"
                >
                  {deleting ? "Deleting…" : "Yes, delete"}
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-xs text-zinc-400 hover:text-red-400 transition-colors"
            >
              Delete set
            </button>
          )}
        </section>
      )}

    </div>
  );
}

