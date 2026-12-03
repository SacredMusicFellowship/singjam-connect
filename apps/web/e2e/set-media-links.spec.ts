import { randomUUID } from "node:crypto";
import { authFile, expect, refs, scenario, test } from "./fixtures";
import { hydrated, openPage } from "./support/signIn";
import { admin } from "./support/supabase";

test.use({ storageState: authFile("editor") });

const ownerId = refs.members.editor.profile.id;
const artist = scenario.artists[0];

async function setWithNewSong(withRecording: boolean) {
  const { data: song, error } = await admin
    .from("songs")
    .insert({ title: `Link Check ${randomUUID().slice(0, 8)}` })
    .select("id")
    .single();
  if (error || !song) throw error;
  if (withRecording) {
    const { error: recError } = await admin.from("song_recording_artists").insert({ song_id: song.id, artist_id: artist.id, position: 0 });
    if (recError) throw recError;
  }
  const { data: set, error: setError } = await admin
    .from("sets")
    .insert({ name: `Link Check ${randomUUID().slice(0, 8)}`, owner_user_id: ownerId })
    .select("id")
    .single();
  if (setError || !set) throw setError;
  const { error: rowError } = await admin
    .from("set_songs")
    .insert({ set_id: set.id, song_id: song.id, position: 0, added_by_user_id: ownerId });
  if (rowError) throw rowError;
  return { songId: song.id, setId: set.id };
}

async function cleanUp({ songId, setId }: { songId: string; setId: string }) {
  await admin.from("sets").delete().eq("id", setId);
  await admin.from("songs").delete().eq("id", songId);
}

test("a song editor adds a Spotify link from a set and it's saved on the song's recording", async ({ page }) => {
  const ids = await setWithNewSong(true);
  try {
    await openPage(page, `/set/${ids.setId}`);
    await (await hydrated(page.getByTitle("Add Spotify link"))).click();
    await page.getByPlaceholder("Paste Spotify track URL…").fill("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByTitle("Play on Spotify")).toBeVisible();
    await expect
      .poll(async () => (await admin.from("song_recording_artists").select("spotify_url").eq("song_id", ids.songId).single()).data?.spotify_url)
      .toBe("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC");
  } finally {
    await cleanUp(ids);
  }
});

test("a Spotify link on a song without a recording makes one for the track's artist", async ({ page }) => {
  const ids = await setWithNewSong(false);
  try {
    await openPage(page, `/set/${ids.setId}`);
    await (await hydrated(page.getByTitle("Add Spotify link"))).click();
    await page.getByPlaceholder("Paste Spotify track URL…").fill("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByTitle("Play on Spotify")).toBeVisible();
    await expect.poll(async () => (
      await admin.from("song_recording_artists").select("spotify_url, artists(name)").eq("song_id", ids.songId).single()
    ).data).toEqual({ spotify_url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", artists: { name: "The Paper Moons" } });
  } finally {
    await cleanUp(ids);
  }
});

test("a YouTube link on a song without a recording asks who sings it and tidies the name", async ({ page }) => {
  const ids = await setWithNewSong(false);
  const surname = randomUUID().replace(/[^a-f]/g, "").padEnd(8, "e").slice(0, 8);
  const tidied = `Mara ${surname[0].toUpperCase()}${surname.slice(1)}`;
  try {
    await openPage(page, `/set/${ids.setId}`);
    await (await hydrated(page.getByTitle("Add YouTube link"))).click();
    await page.getByPlaceholder("Paste YouTube URL…").fill("https://www.youtube.com/watch?v=Zq9mFakeVid");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await page.getByLabel("Who sings this video?").fill(`mara ${surname}`);
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect.poll(async () => (
      await admin.from("song_recording_artists").select("youtube_url, artists(name)").eq("song_id", ids.songId).single()
    ).data).toEqual({ youtube_url: "https://www.youtube.com/watch?v=Zq9mFakeVid", artists: { name: tidied } });
  } finally {
    await cleanUp(ids);
    await admin.from("artists").delete().eq("name", tidied);
  }
});
