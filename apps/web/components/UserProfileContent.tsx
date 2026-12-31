"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fetchProfileSongs, type ProfileSong } from "@/lib/fetchProfileSongs";
import ProfileDisplay from "@/components/ProfileDisplay";

type Profile = {
  id: string;
  display_name: string | null;
  last_name: string | null;
  username: string | null;
  avatar_url: string | null;
  neighborhood: string | null;
  singing_voice: string | null;
  instrument_levels: any;
  favorite_genres: any;
};

type State =
  | { status: "loading" }
  | { status: "not_found" }
  | {
      status: "ready";
      profile: Profile;
      invitesEnabled: boolean;
      sharedSongs: ProfileSong[];
      additionalSongs: ProfileSong[];
      wantsToLearnSongs: ProfileSong[];
    };

export default function UserProfileContent() {
  const params = useParams()!;
  const username = params.username as string;
  const [state, setState] = useState<State>({ status: "loading" });
  const supabase = supabaseBrowser();

  useEffect(() => {
    (async () => {
      const [profileRes, flagRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, display_name, last_name, username, avatar_url, neighborhood, singing_voice, instrument_levels, favorite_genres")
          .eq("username", username)
          .maybeSingle(),
        supabase.from("feature_flags").select("enabled").eq("key", "jam_invites").maybeSingle(),
      ]);

      if (!profileRes.data) { setState({ status: "not_found" }); return; }

      const profile = profileRes.data as Profile;
      const invitesEnabled = flagRes.data?.enabled ?? true;
      const { sharedSongs, additionalSongs, wantsToLearnSongs } = await fetchProfileSongs(supabase, profile.id);

      setState({ status: "ready", profile, invitesEnabled, sharedSongs, additionalSongs, wantsToLearnSongs });
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  if (state.status === "loading") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 animate-pulse rounded-full bg-zinc-200" />
          <div className="space-y-2">
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-200" />
            <div className="h-3 w-24 animate-pulse rounded bg-zinc-100" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-6 w-20 animate-pulse rounded-full bg-zinc-100" />
          ))}
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4">
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
              <div className="h-3 w-20 animate-pulse rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (state.status === "not_found") return <p className="text-sm text-zinc-500">User not found.</p>;

  return (
    <ProfileDisplay
      profile={state.profile}
      invitesEnabled={state.invitesEnabled}
      sharedSongs={state.sharedSongs}
      additionalSongs={state.additionalSongs}
      wantsToLearnSongs={state.wantsToLearnSongs}
    />
  );
}
