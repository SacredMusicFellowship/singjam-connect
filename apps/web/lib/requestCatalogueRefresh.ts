import type { SupabaseClient } from "@supabase/supabase-js";

// After an editor's save, from the browser: refreshes the pages that show it. If this fails the
// change is still in the log, so the hourly job picks it up.
export async function refreshAfterSave() {
  await fetch("/api/songs/revalidate", { method: "POST" }).catch(() => {});
}

// From a Netlify function, which can't reach the page cache itself.
export async function requestRefreshFromServer(body: { songIds?: string[] } = {}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://singjam.org";
  const res = await fetch(`${siteUrl}/api/songs/revalidate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-enrich-secret": process.env.ENRICH_SECRET ?? "" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`refresh returned ${res.status}`);
  return res.json();
}

// The hourly job: asks for a refresh only when something is waiting, so a quiet hour runs nothing else.
export async function refreshIfChanged(admin: SupabaseClient) {
  const { data, error } = await admin.from("catalogue_changes").select("id").is("refreshed_at", null).limit(1);
  if (error) throw error;
  return data.length ? requestRefreshFromServer() : null;
}

// The weekly job: list pages show how many members know each song, which the log doesn't cover.
// An entry with no songs refreshes only the lists, at the next hourly run.
export async function queueListRefresh(admin: SupabaseClient) {
  const { error } = await admin.from("catalogue_changes").insert({ song_ids: [], source: "weekly" });
  if (error) throw error;
}
