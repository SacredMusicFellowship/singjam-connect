// The song data-quality audit: deterministic checks over the whole catalogue
// (or a scope of it), reported as markdown and, with --write, kept in
// song_audit_findings so a dismissal sticks across runs. Reads are free; the
// optional --spotify pass asks Spotify's free client-credentials API about
// linked tracks.
//
//   cd apps/web
//   npx tsx --env-file=.env.local scripts/audit-songs.ts [--since 2026-12-20] [--until 2026-12-22]
//     [--song <id-or-slug>] [--genre <tag>] [--community <tag>] [--spotify] [--write] [--out report.md]
//
// Scoped runs only add or refresh findings. A full run (no scope) also closes:
// an open finding its checks no longer see is marked corrected.
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import {
  auditFingerprint,
  classifyChartUrl,
  fetchAllRows,
  looksLikeCompilation,
  normalizedLine,
  recordingYearProblem,
  SONG_METERS,
  SONG_TONALITIES,
  type AuditFinding,
  type AuditLevel,
} from "@singjam/core";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const since = flag("since");
const until = flag("until");
const songScope = flag("song");
const genreScope = flag("genre");
const communityScope = flag("community");
const withSpotify = args.includes("--spotify");
const write = args.includes("--write");
const out = flag("out");
const scoped = !!(since || until || songScope || genreScope || communityScope);

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

type Song = {
  id: string;
  title: string;
  slug: string | null;
  first_line: string | null;
  hook: string | null;
  meter: string | null;
  tonality: string | null;
  notes: string | null;
  year_written: number | null;
  chord_chart_url: string | null;
  created_at: string;
};
type Recording = { song_id: string; artist_id: string; year: number | null; spotify_url: string | null };
type SongTag = { song_id: string; tag_id: string };
type Tag = { id: string; name: string; type: string };

const finding = (
  song: Song,
  checkId: string,
  field: string,
  fp: (string | number | null | undefined)[],
  rest: { current?: string | null; proposed?: string | null; reason: string; evidence?: string | null; confidence: AuditLevel; severity: AuditLevel },
): AuditFinding => ({
  songId: song.id,
  checkId,
  field,
  fingerprint: auditFingerprint(...fp),
  currentValue: rest.current ?? null,
  proposedValue: rest.proposed ?? null,
  reason: rest.reason,
  evidenceUrl: rest.evidence ?? null,
  confidence: rest.confidence,
  severity: rest.severity,
});

async function loadData() {
  const songs = await fetchAllRows<Song>((f, t) => {
    let q = db
      .from("songs")
      .select("id, title, slug, first_line, hook, meter, tonality, notes, year_written, chord_chart_url, created_at")
      .order("id")
      .range(f, t);
    if (since) q = q.gte("created_at", since);
    if (until) q = q.lte("created_at", until);
    return q;
  });
  const recordings = await fetchAllRows<Recording>((f, t) =>
    db.from("song_recording_artists").select("song_id, artist_id, year, spotify_url").order("song_id").order("position").range(f, t),
  );
  const songTags = await fetchAllRows<SongTag>((f, t) =>
    db.from("song_tags").select("song_id, tag_id").order("song_id").order("tag_id").range(f, t),
  );
  const tags = await fetchAllRows<Tag>((f, t) => db.from("tags").select("id, name, type").order("id").range(f, t));
  const parents = await fetchAllRows<{ tag_id: string; related_tag_id: string }>((f, t) =>
    db.from("tag_relations").select("tag_id, related_tag_id").eq("kind", "parent").order("tag_id").order("related_tag_id").range(f, t),
  );
  const artists = await fetchAllRows<{ id: string; name: string }>((f, t) =>
    db.from("artists").select("id, name").order("id").range(f, t),
  );
  return { songs, recordings, songTags, tags, parents, artists };
}

// Every ancestor of each tag, walking kind=parent links up the hierarchy.
function ancestorsByTag(parents: { tag_id: string; related_tag_id: string }[]): Map<string, Set<string>> {
  const direct = new Map<string, string[]>();
  for (const p of parents) {
    const list = direct.get(p.tag_id) ?? [];
    list.push(p.related_tag_id);
    direct.set(p.tag_id, list);
  }
  const all = new Map<string, Set<string>>();
  const walk = (id: string, seen: Set<string>): Set<string> => {
    const cached = all.get(id);
    if (cached) return cached;
    const found = new Set<string>();
    for (const parent of direct.get(id) ?? []) {
      if (seen.has(parent)) continue;
      found.add(parent);
      for (const above of walk(parent, new Set([...seen, id]))) found.add(above);
    }
    all.set(id, found);
    return found;
  };
  for (const id of direct.keys()) walk(id, new Set());
  return all;
}

function runChecks(data: Awaited<ReturnType<typeof loadData>>): AuditFinding[] {
  const { songs, recordings, songTags, tags, parents } = data;
  const findings: AuditFinding[] = [];
  const tagById = new Map(tags.map((t) => [t.id, t]));
  const ancestors = ancestorsByTag(parents);
  const tagsBySong = new Map<string, string[]>();
  for (const st of songTags) {
    const list = tagsBySong.get(st.song_id) ?? [];
    list.push(st.tag_id);
    tagsBySong.set(st.song_id, list);
  }
  const recsBySong = new Map<string, Recording[]>();
  for (const r of recordings) {
    const list = recsBySong.get(r.song_id) ?? [];
    list.push(r);
    recsBySong.set(r.song_id, list);
  }

  for (const song of songs) {
    // A song shouldn't carry both a tag and that tag's ancestor: the specific
    // tag already implies it, and double-tagging skews browse counts.
    const ownTags = tagsBySong.get(song.id) ?? [];
    const ownSet = new Set(ownTags);
    for (const tagId of ownTags) {
      for (const above of ancestors.get(tagId) ?? []) {
        if (!ownSet.has(above)) continue;
        const child = tagById.get(tagId);
        const parent = tagById.get(above);
        if (!child || !parent) continue;
        findings.push(
          finding(song, "tag_ancestor_conflict", "tags", [child.name, parent.name], {
            current: `${child.name} + ${parent.name}`,
            proposed: child.name,
            reason: `“${child.name}” already sits under “${parent.name}” in the ${child.type} hierarchy, so the song shouldn't carry both.`,
            confidence: "high",
            severity: "medium",
          }),
        );
      }
    }

    // meter and tonality must come from the fixed vocabularies; a comma list
    // means several values were stuffed into a single-value field.
    for (const [field, value, allowed] of [
      ["meter", song.meter, SONG_METERS],
      ["tonality", song.tonality, SONG_TONALITIES],
    ] as const) {
      if (!value) continue;
      for (const part of value.split(",").map((p) => p.trim()).filter(Boolean)) {
        if (allowed.includes(part) && !value.includes(",")) continue;
        findings.push(
          finding(song, "invalid_vocab", field, [field, value], {
            current: value,
            reason: value.includes(",")
              ? `${field} holds a list (“${value}”) but takes one value from: ${allowed.join(", ")}.`
              : `“${part}” isn't a valid ${field}; allowed: ${allowed.join(", ")}.`,
            confidence: "high",
            severity: "medium",
          }),
        );
        break;
      }
    }

    // first_line and hook are single lines.
    for (const [field, value] of [
      ["first_line", song.first_line],
      ["hook", song.hook],
    ] as const) {
      if (value && /[\r\n]/.test(value)) {
        findings.push(
          finding(song, "multiline_line", field, [field, value], {
            current: value,
            reason: `${field} contains a line break; it should be a single line.`,
            confidence: "high",
            severity: "medium",
          }),
        );
      }
    }

    // Notes that quote the song's own first line or hook are usually AI filler
    // restating the lyrics rather than saying something about the song.
    if (song.notes) {
      const notes = ` ${normalizedLine(song.notes)} `;
      for (const [field, value] of [
        ["first_line", song.first_line],
        ["hook", song.hook],
      ] as const) {
        const line = value ? normalizedLine(value) : "";
        if (line.length >= 12 && notes.includes(` ${line} `)) {
          findings.push(
            finding(song, "notes_quote_lyrics", "notes", [field, line], {
              current: song.notes.slice(0, 300),
              reason: `The notes quote the song's ${field} (“${value}”); notes should say something about the song, not restate its words.`,
              confidence: "high",
              severity: "low",
            }),
          );
        }
      }
    }

    // Chart links should be a canonical UG chords page or one of Ben's personal
    // charts; everything else is paywalled, the wrong tab type, or fragile.
    if (song.chord_chart_url) {
      const kind = classifyChartUrl(song.chord_chart_url);
      if (kind !== "canonical" && kind !== "personal") {
        const why: Record<string, [string, AuditLevel]> = {
          official: ["an Ultimate Guitar “Official” chart, paywalled for most people", "high"],
          wrong_type: ["not a chords chart (tab, ukulele, bass or similar)", "medium"],
          bare_id: ["a bare tab id, which hides which chart it is", "low"],
          legacy: ["an older URL shape that may stop redirecting", "low"],
          not_ultimate_guitar: ["not an Ultimate Guitar link", "medium"],
        };
        const [what, severity] = why[kind];
        findings.push(
          finding(song, "chart_url", "chord_chart_url", [kind, song.chord_chart_url], {
            current: song.chord_chart_url,
            reason: `The chart link is ${what}.`,
            confidence: "high",
            severity,
          }),
        );
      }
    }

    // A first line that's identical to the hook usually means the fill pasted
    // the chorus line into both; chorus-first songs make it legitimately true,
    // so it's a prompt to check, not an error.
    if (song.first_line && song.hook && normalizedLine(song.first_line) === normalizedLine(song.hook)) {
      findings.push(
        finding(song, "first_line_equals_hook", "first_line", [song.first_line], {
          current: song.first_line,
          reason: "first_line and hook are the same line; right for a chorus-first song, otherwise the first line is missing.",
          confidence: "low",
          severity: "low",
        }),
      );
    }

    for (const rec of recsBySong.get(song.id) ?? []) {
      if (rec.year == null) continue;
      const range = recordingYearProblem(rec.year);
      if (range) {
        findings.push(
          finding(song, "year_range", "recording_year", [rec.artist_id, rec.year], {
            current: String(rec.year),
            reason: `A recording carries ${range}.`,
            confidence: "high",
            severity: "medium",
          }),
        );
      }
      if (song.year_written != null && rec.year < song.year_written) {
        findings.push(
          finding(song, "year_order", "recording_year", [rec.artist_id, rec.year, song.year_written], {
            current: `recorded ${rec.year}, written ${song.year_written}`,
            reason: `A recording's year (${rec.year}) is before the song was written (${song.year_written}); one of the two is wrong.`,
            confidence: "high",
            severity: "medium",
          }),
        );
      }
    }
  }

  // Cross-song checks run on the full set we loaded.
  const songById = new Map(songs.map((s) => [s.id, s]));
  const bySpotify = new Map<string, Recording[]>();
  for (const rec of recordings) {
    if (!rec.spotify_url || !songById.has(rec.song_id)) continue;
    const list = bySpotify.get(rec.spotify_url) ?? [];
    list.push(rec);
    bySpotify.set(rec.spotify_url, list);
  }
  for (const [url, recs] of bySpotify) {
    const songIds = [...new Set(recs.map((r) => r.song_id))];
    if (songIds.length < 2) continue;
    for (const id of songIds) {
      const song = songById.get(id)!;
      const others = songIds.filter((o) => o !== id).map((o) => songById.get(o)!.title);
      findings.push(
        finding(song, "duplicate_spotify_url", "spotify_url", [url], {
          current: url,
          reason: `The same Spotify track is linked from ${others.map((t) => `“${t}”`).join(", ")} too; at most one of them is right.`,
          confidence: "high",
          severity: "medium",
        }),
      );
    }
  }

  // The same hook on songs with different titles usually means one of them got
  // the other's chorus. Same-title songs (settings of one text) are left alone.
  const byHook = new Map<string, Song[]>();
  for (const song of songs) {
    if (!song.hook) continue;
    const key = normalizedLine(song.hook);
    if (key.length < 8) continue;
    const list = byHook.get(key) ?? [];
    list.push(song);
    byHook.set(key, list);
  }
  for (const group of byHook.values()) {
    for (const song of group) {
      // Settings of the same text (same title) legitimately share a hook, so a
      // song is only measured against different-titled ones.
      const others = group.filter((o) => o.id !== song.id && normalizedLine(o.title) !== normalizedLine(song.title));
      if (!others.length) continue;
      findings.push(
        finding(song, "duplicate_hook", "hook", [song.hook], {
          current: song.hook,
          reason: `${others.map((o) => `“${o.title}”`).join(", ")} ${others.length > 1 ? "carry" : "carries"} the same hook; different songs rarely share one, so one is probably wrong.`,
          confidence: "medium",
          severity: "medium",
        }),
      );
    }
  }

  return findings;
}

// The optional Spotify pass: album names that look like compilations (their
// release date isn't the recording's year) and tracks whose artist doesn't
// match ours (a cover or the wrong track).
async function spotifyChecks(data: Awaited<ReturnType<typeof loadData>>): Promise<AuditFinding[]> {
  const { songs, recordings, artists } = data;
  const songById = new Map(songs.map((s) => [s.id, s]));
  const artistName = new Map(artists.map((a) => [a.id, a.name]));
  const trackOf = (url: string) => /open\.spotify\.com\/track\/([A-Za-z0-9]+)/.exec(url)?.[1] ?? null;
  const linked = recordings.filter((r) => r.spotify_url && songById.has(r.song_id) && trackOf(r.spotify_url!));
  if (!linked.length) return [];

  const auth = Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString("base64");
  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!tokenRes.ok) throw new Error(`Spotify token: ${tokenRes.status}`);
  const token = ((await tokenRes.json()) as { access_token: string }).access_token;

  type Track = {
    id: string;
    name: string;
    artists: { name: string }[];
    album: { name: string; album_type: string; release_date: string };
  };
  const tracks = new Map<string, Track>();
  const ids = [...new Set(linked.map((r) => trackOf(r.spotify_url!)!))];
  for (let i = 0; i < ids.length; i += 50) {
    const res = await fetch(`https://api.spotify.com/v1/tracks?ids=${ids.slice(i, i + 50).join(",")}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Spotify tracks: ${res.status}`);
    for (const track of ((await res.json()) as { tracks: (Track | null)[] }).tracks) {
      if (track) tracks.set(track.id, track);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  const findings: AuditFinding[] = [];
  for (const rec of linked) {
    const song = songById.get(rec.song_id)!;
    const track = tracks.get(trackOf(rec.spotify_url!)!);
    if (!track) continue;
    const albumYear = Number(track.album.release_date.slice(0, 4));
    if (
      rec.year != null &&
      rec.year === albumYear &&
      (track.album.album_type === "compilation" || looksLikeCompilation(track.album.name))
    ) {
      findings.push(
        finding(song, "spotify_compilation_year", "recording_year", [rec.artist_id, track.id, rec.year], {
          current: `${rec.year} (album “${track.album.name}”)`,
          reason: `The recording's year matches the linked album's release date, but “${track.album.name}” looks like a compilation or reissue, so the original recording is probably older.`,
          evidence: rec.spotify_url,
          confidence: "medium",
          severity: "medium",
        }),
      );
    }
    const ours = normalizedLine(artistName.get(rec.artist_id) ?? "");
    if (ours && !track.artists.some((a) => normalizedLine(a.name).includes(ours) || ours.includes(normalizedLine(a.name)))) {
      findings.push(
        finding(song, "spotify_artist_mismatch", "spotify_url", [rec.artist_id, track.id], {
          current: rec.spotify_url,
          reason: `The linked track is by ${track.artists.map((a) => a.name).join(", ")}, not ${artistName.get(rec.artist_id)}; it may be the wrong recording.`,
          evidence: rec.spotify_url,
          confidence: "medium",
          severity: "medium",
        }),
      );
    }
  }
  return findings;
}

function report(findings: AuditFinding[], titles: Map<string, string>, total: number): string {
  const lines: string[] = [`# Song audit — ${new Date().toISOString().slice(0, 10)}`, ""];
  lines.push(`${findings.length} findings across ${new Set(findings.map((f) => f.songId)).size} of ${total} songs checked.`, "");
  const byCheck = new Map<string, AuditFinding[]>();
  for (const f of findings) {
    const list = byCheck.get(f.checkId) ?? [];
    list.push(f);
    byCheck.set(f.checkId, list);
  }
  for (const [check, group] of [...byCheck.entries()].sort((a, b) => b[1].length - a[1].length)) {
    lines.push(`## ${check} (${group.length})`, "");
    for (const f of group) {
      lines.push(`- [${titles.get(f.songId) ?? f.songId}](/admin/songs/${f.songId}) — ${f.reason}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

async function saveFindings(findings: AuditFinding[], checksRun: Set<string>) {
  const now = new Date().toISOString();
  const rows = findings.map((f) => ({
    song_id: f.songId,
    check_id: f.checkId,
    field: f.field,
    fingerprint: f.fingerprint,
    current_value: f.currentValue,
    proposed_value: f.proposedValue,
    reason: f.reason,
    evidence_url: f.evidenceUrl,
    confidence: f.confidence,
    severity: f.severity,
    last_seen_at: now,
  }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db
      .from("song_audit_findings")
      .upsert(rows.slice(i, i + 500), { onConflict: "song_id,check_id,field,fingerprint" });
    if (error) throw error;
  }
  if (scoped) return 0;

  // A full run saw everything, so an open finding its checks didn't produce has
  // been fixed in the data: close it.
  const seen = new Set(findings.map((f) => `${f.songId}|${f.checkId}|${f.field}|${f.fingerprint}`));
  const open = await fetchAllRows<{ id: string; song_id: string; check_id: string; field: string; fingerprint: string }>(
    (f, t) => db.from("song_audit_findings").select("id, song_id, check_id, field, fingerprint").eq("status", "open").order("id").range(f, t),
  );
  const gone = open.filter((o) => checksRun.has(o.check_id) && !seen.has(`${o.song_id}|${o.check_id}|${o.field}|${o.fingerprint}`));
  for (let i = 0; i < gone.length; i += 200) {
    const { error } = await db
      .from("song_audit_findings")
      .update({ status: "corrected", resolved_at: now })
      .in("id", gone.slice(i, i + 200).map((g) => g.id));
    if (error) throw error;
  }
  return gone.length;
}

async function main() {
  const data = await loadData();

  if (songScope) {
    data.songs = data.songs.filter((s) => s.id === songScope || s.slug === songScope);
  }
  if (genreScope || communityScope) {
    const wanted = data.tags.filter(
      (t) =>
        (genreScope && t.type === "genre" && t.name.toLowerCase() === genreScope.toLowerCase()) ||
        (communityScope && t.type === "community" && t.name.toLowerCase() === communityScope.toLowerCase()),
    );
    if (!wanted.length) throw new Error(`No ${genreScope ? "genre" : "community"} tag named “${genreScope ?? communityScope}”.`);
    const wantedIds = new Set(wanted.map((t) => t.id));
    const keep = new Set(data.songTags.filter((st) => wantedIds.has(st.tag_id)).map((st) => st.song_id));
    data.songs = data.songs.filter((s) => keep.has(s.id));
  }

  const findings = runChecks(data);
  const checksRun = new Set([
    "tag_ancestor_conflict", "invalid_vocab", "multiline_line", "notes_quote_lyrics", "chart_url",
    "first_line_equals_hook", "year_range", "year_order", "duplicate_spotify_url", "duplicate_hook",
  ]);
  if (withSpotify) {
    findings.push(...(await spotifyChecks(data)));
    checksRun.add("spotify_compilation_year");
    checksRun.add("spotify_artist_mismatch");
  }

  const titles = new Map(data.songs.map((s) => [s.id, s.title]));
  const text = report(findings, titles, data.songs.length);
  if (out) {
    writeFileSync(out, text);
    console.log(`${findings.length} findings on ${data.songs.length} songs; report written to ${out}`);
  } else {
    console.log(text);
  }
  if (write) {
    const closed = await saveFindings(findings, checksRun);
    console.log(`Saved ${findings.length} findings to song_audit_findings${scoped ? "" : `; closed ${closed} fixed ones`}.`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
