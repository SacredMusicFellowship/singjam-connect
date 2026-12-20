import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications";
import { fetchAllRows, songReportAreas, songReportAreasLabel, songReportProblem, SONG_REPORT_NOTE_MAX } from "@singjam/core";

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
          link: "/song-editor/review",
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

// A song editor or admin (the route checks) settles every open report on a song at
// once: songs get fixed all at once. Each reporter is told, with the reply if any.
export async function resolveSongReports(
  db: SupabaseClient,
  songId: string,
  reviewerId: string,
  outcome: SongReportOutcome,
  rawReply?: string,
) {
  const reply = rawReply?.trim() || null;
  if (reply && reply.length > SONG_REPORT_NOTE_MAX) throw new SongReportError("Replies can be up to 1,000 characters.", 400);
  const { data: song } = await must(db.from("songs").select("id, title").eq("id", songId).maybeSingle());
  if (!song) throw new SongReportError("Song not found", 404);
  // Only open reports change, so two editors at once can't both settle them.
  const { data: settled } = await must(
    db.from("song_reports")
      .update({ status: outcome, reply, resolved_by: reviewerId, resolved_at: new Date().toISOString() })
      .eq("song_id", songId)
      .eq("status", "open")
      .select("reporter_id"),
  );
  const rows = (settled ?? []) as { reporter_id: string | null }[];
  if (!rows.length) throw new SongReportError("Someone has already dealt with these reports.", 409);
  const reporters = [...new Set(rows.map((r) => r.reporter_id))].filter((id): id is string => !!id && id !== reviewerId);
  // Best-effort: the reports are already settled.
  const { title } = song as { id: string; title: string };
  await Promise.allSettled(
    reporters.map((userId) =>
      createNotification({ userId, type: "song_review", title: OUTCOME[outcome].title(title), body: reply ?? OUTCOME[outcome].body, link: `/songs/${songId}` }),
    ),
  );
}

// How many songs wait in "Songs to review": with an open report, a reported chart or both.
export async function songsToReviewCount(db: SupabaseClient) {
  const [reports, charts] = await Promise.all([
    fetchAllRows<{ song_id: string }>((from, to) => db.from("song_reports").select("song_id").eq("status", "open").order("id").range(from, to) as any),
    fetchAllRows<{ song_id: string }>((from, to) => db.from("chord_chart_submissions").select("song_id").eq("status", "pending").order("id").range(from, to) as any),
  ]);
  return new Set([...reports, ...charts].map((r) => r.song_id)).size;
}
