import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications";
import { songReportAreas, songReportAreasLabel, songReportProblem, SONG_REPORT_NOTE_MAX } from "@singjam/core";

export class SongReportError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function must<T extends { error: { message: string; code?: string } | null }>(query: PromiseLike<T>): Promise<T> {
  const result = await query;
  if (result.error) throw new SongReportError(result.error.message, 500);
  return result;
}

// Anyone signed in. The song stays as it is until a song editor deals with it.
export async function reportSong(
  db: SupabaseClient,
  songId: string,
  report: { areas?: unknown[]; note?: string; sourceUrl?: string },
  reporterId: string,
) {
  const problem = songReportProblem(report);
  if (problem) throw new SongReportError(problem, 400);
  const { data: song } = await must(db.from("songs").select("id, title").eq("id", songId).maybeSingle());
  if (!song) throw new SongReportError("Song not found", 404);

  const areas = songReportAreas(report.areas);
  const note = report.note!.trim();
  // One open report per member, song and area, so a second tap doesn't make a second entry.
  const { data: open } = await must(
    db.from("song_reports").select("areas").eq("song_id", songId).eq("reporter_id", reporterId).eq("status", "open").overlaps("areas", areas),
  );
  const repeated = songReportAreasLabel(((open ?? []) as { areas: string[] }[]).flatMap((r) => r.areas).filter((a) => areas.includes(a as never)));
  if (repeated) throw new SongReportError(`You've already reported ${repeated}. A song editor will take a look.`, 409);
  await must(db.from("song_reports").insert({ song_id: songId, reporter_id: reporterId, areas, note, source_url: report.sourceUrl?.trim() || null }));
  await tellEditors(db, song as { title: string }, areas, note, reporterId);
}

// In the app only, no push or email, as for chord chart reports.
async function tellEditors(db: SupabaseClient, song: { title: string }, areas: string[], note: string, reporterId: string) {
  const { data } = await db.from("profiles").select("id").in("role", ["admin", "song_editor"]);
  await Promise.allSettled(
    ((data ?? []) as { id: string }[])
      .filter((p) => p.id !== reporterId)
      .map((p) =>
        createNotification({
          userId: p.id,
          type: "song_report",
          title: `Someone reported a problem with “${song.title}”`,
          body: `${songReportAreasLabel(areas)}: ${note}`,
          link: "/song-editor/charts",
          push: false,
        }),
      ),
  );
}

export type SongReportOutcome = "fixed" | "dismissed";

const OUTCOME: Record<SongReportOutcome, { title: (song: string) => string; body: string }> = {
  fixed: { title: (s) => `We fixed “${s}”`, body: "Thanks for reporting it. A song editor made the change." },
  dismissed: { title: (s) => `We checked “${s}”`, body: "Thanks for reporting it. A song editor looked and left it as it is." },
};

// A song editor or admin (the route checks) settles a report. The reporter is told.
export async function resolveSongReport(
  db: SupabaseClient,
  reportId: string,
  reviewerId: string,
  outcome: SongReportOutcome,
  rawReply?: string,
) {
  const reply = rawReply?.trim() || null;
  if (reply && reply.length > SONG_REPORT_NOTE_MAX) throw new SongReportError("Replies can be up to 1,000 characters.", 400);
  // Only an open report changes, so two editors at once can't both settle it.
  const { data: settled } = await must(
    db.from("song_reports")
      .update({ status: outcome, reply, resolved_by: reviewerId, resolved_at: new Date().toISOString() })
      .eq("id", reportId)
      .eq("status", "open")
      .select("id, reporter_id, songs(id, title)"),
  );
  const report = (settled as { reporter_id: string | null; songs: { id: string; title: string } | null }[] | null)?.[0];
  if (!report) {
    const { data: exists } = await must(db.from("song_reports").select("id").eq("id", reportId).maybeSingle());
    throw exists ? new SongReportError("Someone has already dealt with this report.", 409) : new SongReportError("Report not found", 404);
  }
  if (!report.reporter_id || report.reporter_id === reviewerId || !report.songs) return;
  // Best-effort: the report is already settled.
  await createNotification({
    userId: report.reporter_id,
    type: "song_review",
    title: OUTCOME[outcome].title(report.songs.title),
    body: reply ?? OUTCOME[outcome].body,
    link: `/songs/${report.songs.id}`,
  }).catch(() => {});
}

export async function openSongReportCount(db: SupabaseClient) {
  const { count } = await must(db.from("song_reports").select("id", { count: "exact", head: true }).eq("status", "open"));
  return count ?? 0;
}
