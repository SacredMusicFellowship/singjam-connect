import { notFound } from "next/navigation";
import { Suspense, cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { attachSongCards, fetchAllRows } from "@singjam/core";
import { getServerSupabase, getServerUser } from "@/lib/supabase/cached";
import SetDetail from "@/components/SetDetail";
import type { SongKnowledge } from "@/components/setDetailShared";
import SetRequestAccess from "@/components/SetRequestAccess";
import SetJoinPrompt from "@/components/SetJoinPrompt";
import SetGuestPrompt from "@/components/SetGuestPrompt";
import ShortUrl from "@/components/ShortUrl";
import { resolveSetId } from "@/lib/shortRef";

function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

const getSet = cache(async (id: string) => {
  const supabase = await getServerSupabase();
  const { data } = await supabase
    .from("sets")
    .select("id, short_code, name, description, owner_user_id, jam_id, link_sharing, open_join_at, youtube_playlist_id, youtube_playlist_fingerprint, spotify_playlist_id, spotify_playlist_fingerprint, ultimate_guitar_playlist_url, profiles(display_name, last_name, username, avatar_url)")
    .eq("id", id)
    .single();
  return data as any;
});

const getSetSongs = cache(async (id: string) => {
  const supabase = await getServerSupabase();
  // Cards come alongside the rows, not after them (one round trip; migration 235).
  const [{ data }, { data: cards }] = await Promise.all([
    supabase
      .from("set_songs")
      .select("id, song_id, position, key_note, notes, played, leader_user_ids, added_by_user_id, songs(title, display_artist, byline, song_productions(productions(name)), slug, chord_chart_url, score_url, tonality, year, meter, song_composers(people(name)), song_lyricists(people(name)), song_tags(context, tags(name, type)), song_recording_artists(position, youtube_url, spotify_url))")
      .eq("set_id", id)
      .order("position", { ascending: true }),
    supabase.rpc("set_song_cards", { p_set_id: id }),
  ]);
  return attachSongCards((data ?? []) as any[], cards);
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = await resolveSetId((await params).id);
  if (!id) return { title: "Set" };
  const [set, songs] = await Promise.all([getSet(id), getSetSongs(id)]);
  if (!set) return { title: "Set" };
  const name = set.name ?? "Set";
  const owner = set.profiles?.display_name ?? set.profiles?.username ?? null;
  const songCount = songs.length;
  const description = [
    set.description || null,
    owner ? `Curated by ${owner}.` : null,
    songCount > 0 ? `${songCount} song${songCount === 1 ? "" : "s"} in this set.` : null,
  ].filter(Boolean).join(" ") || "A collaborative song set on SingJam.";
  return {
    title: name,
    description,
    alternates: { canonical: `/set/${set.short_code}` },
    openGraph: { title: name, description, url: `/set/${set.short_code}` },
  };
}

export default async function SetPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ invite?: string }>;
}) {
  const [id, user, { invite: inviteToken }] = await Promise.all([
    resolveSetId((await params).id),
    getServerUser(),
    searchParams,
  ]);
  if (!id) notFound();
  const supabase = await getServerSupabase();

  // RLS decides whether the viewer can see the linked jam; when they can, the
  // same read gives the short code for the "Back to jam" link. Started now so
  // it overlaps the reads below rather than following them.
  const linkedJamPromise = getSet(id).then(async (s) =>
    s?.jam_id ? (await supabase.from("jams").select("id, short_code, visibility, starts_at, ends_at").eq("id", s.jam_id).maybeSingle()).data : null
  );

  const [set, songs, collabRes, requestsRes, profileRes] = await Promise.all([
    getSet(id),
    getSetSongs(id),
    supabase
      .from("set_collaborators")
      .select("id, user_id, status, role, profiles!user_id(display_name, last_name, username, avatar_url)")
      .eq("set_id", id)
      .eq("status", "accepted"),
    supabase
      .from("set_collaborators")
      .select("id, user_id, status, role, profiles!user_id(display_name, last_name, username, avatar_url)")
      .eq("set_id", id)
      .eq("status", "requested"),
    user
      ? supabase.from("profiles").select("role, singing_voice").eq("id", user.id).single()
      : Promise.resolve({ data: null }),
  ]);

  if (!set) notFound();
  const accessRequests = (requestsRes.data ?? []) as any[];

  const sortCollaborators = (list: any[]) =>
    [...list].sort((a, b) => {
      const nameA = (a.profiles?.display_name ?? a.profiles?.username ?? "").toLowerCase();
      const nameB = (b.profiles?.display_name ?? b.profiles?.username ?? "").toLowerCase();
      return nameA.localeCompare(nameB);
    });

  let collaborators = sortCollaborators(collabRes.data ?? []);

  const isOwner = user?.id === set.owner_user_id;
  const isAdmin = (profileRes as any)?.data?.role === "admin";
  const isSongEditor = (profileRes as any)?.data?.role === "song_editor";
  const currentUserSingingVoice: string | null = (profileRes as any)?.data?.singing_voice ?? null;

  // Auto-join for 'link' mode — logged-in users are added as viewers on first visit
  if (set.link_sharing === "link" && user && !isOwner && !isAdmin) {
    const alreadyJoined = collaborators.some((c: any) => c.user_id === user.id);
    if (!alreadyJoined) {
      const admin = supabaseAdmin();
      const { data: existing } = await admin
        .from("set_collaborators")
        .select("id, status")
        .eq("set_id", id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!existing) {
        const { data: newCollab } = await admin
          .from("set_collaborators")
          .insert({ set_id: id, user_id: user.id, invited_by: user.id, status: "accepted", role: "viewer" })
          .select("id, user_id, status, role, profiles!user_id(display_name, last_name, username, avatar_url)")
          .single();

        if (newCollab) collaborators = sortCollaborators([...collaborators, newCollab as any]);
      } else if ((existing as any).status === "requested") {
        const { data: upgraded } = await admin
          .from("set_collaborators")
          .update({ status: "accepted", role: "viewer" })
          .eq("id", (existing as any).id)
          .select("id, user_id, status, role, profiles!user_id(display_name, last_name, username, avatar_url)")
          .single();

        if (upgraded) collaborators = sortCollaborators([...collaborators, upgraded as any]);
      }
    }
  }

  // Claim a set invite-link token before gating on visibility — otherwise a private
  // set's gate below redirects away before the client ever gets a chance to claim it.
  if (inviteToken && user && !isOwner) {
    const alreadyJoined = collaborators.some((c: any) => c.user_id === user.id);
    if (!alreadyJoined) {
      const admin = supabaseAdmin();
      const { data: invite } = await admin
        .from("set_collaborators")
        .select("id, user_id, status, role")
        .eq("set_id", id)
        .eq("token", inviteToken)
        .maybeSingle();

      if (invite && (!(invite as any).user_id || (invite as any).user_id === user.id)) {
        const { data: claimed } = await admin
          .from("set_collaborators")
          .update({ user_id: user.id, status: "accepted", invitee_email: null })
          .eq("id", (invite as any).id)
          .select("id, user_id, status, role, profiles!user_id(display_name, last_name, username, avatar_url)")
          .single();

        if (claimed) collaborators = sortCollaborators([...collaborators, claimed as any]);
      }
    }
  }

  const isCollaborator = collaborators.some((c: any) => c.user_id === user?.id);
  const isCoOwner = collaborators.some((c: any) => c.user_id === user?.id && c.role === "co-owner");
  const isEditorCollaborator = collaborators.some((c: any) => c.user_id === user?.id && (c.role === "editor" || c.role === "co-owner"));
  // Co-owners can do everything the owner can except delete the set or assign co-owners.
  const canManage = isOwner || isCoOwner;

  // Gate by visibility mode
  if (!isOwner && !isCollaborator && !isAdmin && !isSongEditor) {
    if (set.link_sharing === "private") {
      return <SetRequestAccess setId={set.id} shortCode={set.short_code} setName={set.name} isLoggedIn={!!user} inviteToken={inviteToken} />;
    }
    if (set.link_sharing === "link" && !user) {
      // Open-join sets require a SingJam account to auto-join
      return (
        <SetJoinPrompt
          setId={set.id}
          shortCode={set.short_code}
          setName={set.name}
          ownerName={set.profiles?.display_name ?? set.profiles?.username ?? null}
          mode="join"
        />
      );
    }
    // 'public' sets are open to everyone — fall through
  }

  const isPublicViewer = !isOwner && !isCollaborator;

  const songIds = songs.map((s: any) => s.song_id);
  const participantIds = [set.owner_user_id, ...collaborators.map((c: any) => c.user_id)].filter(Boolean) as string[];

  // Fetch all knowledge levels for every participant × song combination
  const [songKnowledge, linkedJam] = await Promise.all([
    songIds.length > 0 && participantIds.length > 0
      ? fetchAllRows<SongKnowledge>((from, to) =>
          supabase
            .from("user_songs")
            .select("user_id, song_id, confidence, key_note")
            .in("user_id", participantIds)
            .in("song_id", songIds)
            .in("confidence", ["lead", "support", "learn"])
            .order("user_id")
            .order("song_id")
            .range(from, to)
        )
      : Promise.resolve([] as SongKnowledge[]),
    linkedJamPromise,
  ]);
  const canAccessJam = linkedJam !== null;

  return (
    <Suspense>
      <ShortUrl base="set" id={set.id} shortCode={set.short_code} />
      <SetDetail
        set={set}
        initialSongs={songs}
        collaborators={collaborators}
        accessRequests={accessRequests}
        currentUserId={user?.id ?? null}
        currentUserSingingVoice={currentUserSingingVoice}
        canEdit={isOwner || isEditorCollaborator}
        isOwner={isOwner}
        canManage={canManage}
        isAdmin={isAdmin}
        canEditLinks={isAdmin || isSongEditor}
        isPublicViewer={isPublicViewer}
        songKnowledge={songKnowledge}
        canAccessJam={canAccessJam}
        jamShortCode={(linkedJam as any)?.short_code ?? null}
        linkedJam={linkedJam as any}
        renderId={crypto.randomUUID()}
      />
      {!user && <SetGuestPrompt setId={set.id} shortCode={set.short_code} forEvent={!!set.jam_id} />}
    </Suspense>
  );
}
