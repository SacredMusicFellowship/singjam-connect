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
