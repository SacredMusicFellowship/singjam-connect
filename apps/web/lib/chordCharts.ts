import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications";
import { CHART_REPORT_REASONS, chartReportReasonLabel, chordChartUrlProblem, isUltimateGuitarOfficialUrl } from "@singjam/core";

export class ChartError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

// Every write is checked: a failure part-way must not report success.
async function must<T extends { error: { message: string } | null }>(query: PromiseLike<T>): Promise<T> {
  const result = await query;
  if (result.error) throw new ChartError(result.error.message, 500);
  return result;
}

async function loadSong(db: SupabaseClient, songId: string) {
  const { data } = await must(db.from("songs").select("id, title, chord_chart_url, chord_chart_pending").eq("id", songId).maybeSingle());
  if (!data) throw new ChartError("Song not found", 404);
  return data as { id: string; title: string; chord_chart_url: string | null; chord_chart_pending: boolean };
}

export type ChartCommentKind = "comment" | "report" | "approve" | "reject" | "replace";

// Comments are for the people who review charts; reports arrive here too.
export async function addChartComment(
  db: SupabaseClient,
  submissionId: string,
  authorId: string | null,
  kind: ChartCommentKind,
  rawBody: string,
  report: { reason?: string; suggested_url?: string | null } = {},
) {
  const body = rawBody.trim();
  if (!body) throw new ChartError("Write a comment first.", 400);
  if (body.length > 1000) throw new ChartError("Comments can be up to 1,000 characters.", 400);
  await must(db.from("chord_chart_comments").insert({ submission_id: submissionId, author_id: authorId, kind, body, ...report }));
}

export async function commentOnChart(db: SupabaseClient, submissionId: string, authorId: string, body: string) {
  const { data: sub } = await must(db.from("chord_chart_submissions").select("id").eq("id", submissionId).maybeSingle());
  if (!sub) throw new ChartError("Submission not found", 404);
  await addChartComment(db, submissionId, authorId, "comment", body);
}

function setLive(db: SupabaseClient, songId: string, url: string | null, pending: boolean) {
  return must(db.from("songs").update({ chord_chart_url: url, chord_chart_pending: pending }).eq("id", songId));
}

// Anyone signed in, on a song with no chart: it's live and good straight away.
// Only song editors replace a chart, so a song that has one turns it away.
export async function submitChart(db: SupabaseClient, songId: string, rawUrl: string, userId: string) {
  const url = rawUrl.trim();
  const problem = chordChartUrlProblem(url);
  if (problem) throw new ChartError(problem, 400);
  await loadSong(db, songId);
  // The null check is part of the write, so two people adding at once can't overwrite each other.
  const { data: added } = await must(
    db.from("songs").update({ chord_chart_url: url, chord_chart_pending: false }).eq("id", songId).is("chord_chart_url", null).select("id"),
  );
  if (!added?.length) throw new ChartError("This song already has a chart. You can report a problem with it instead.", 409);
  await must(db.from("chord_chart_submissions").insert({ song_id: songId, url, submitted_by: userId, status: "approved" }));
  return { live: true };
}

// A song editor setting the chart in the song editor: it counts as approved by them.
// An empty url takes the chart down.
export async function setChartAsEditor(db: SupabaseClient, songId: string, rawUrl: string, editorId: string) {
  const url = rawUrl.trim();
  const song = await loadSong(db, songId);
  if (!url) {
    if (!song.chord_chart_url && !song.chord_chart_pending) return;
    const reporters = await openReporters(db, songId);
    await setLive(db, songId, null, false);
    await tellPeople(reporters, song, "reject", null, editorId);
    return;
  }
  const problem = chordChartUrlProblem(url);
  if (problem) throw new ChartError(problem, 400);
  if (url === song.chord_chart_url && !song.chord_chart_pending) return;

  const kept = url === song.chord_chart_url;
  const reporters = await openReporters(db, songId);
  const reviewed = { status: "approved", reviewed_by: editorId, reviewed_at: new Date().toISOString() };
  const { data: waiting } = await must(
    db.from("chord_chart_submissions").select("id").eq("song_id", songId).eq("url", url).eq("status", "pending").limit(1).maybeSingle(),
  );
  if (waiting) {
    await must(db.from("chord_chart_submissions").update(reviewed).eq("id", waiting.id));
  } else {
    await must(db.from("chord_chart_submissions").insert({ song_id: songId, url, submitted_by: editorId, ...reviewed }));
  }
  // Reports on the old chart are settled by the database when the link changes (migration 290).
  await setLive(db, songId, url, false);
  await tellPeople(reporters, song, kept ? "approve" : "replace", null, editorId);
}

// Who reported the song's chart since someone last dealt with a report on it.
async function openReporters(db: SupabaseClient, songId: string) {
  const { data: sub } = await must(
    db.from("chord_chart_submissions").select("id, reviewed_at").eq("song_id", songId).eq("status", "pending").order("id").limit(1).maybeSingle(),
  );
  return sub ? reportersOf(db, sub as { id: string; reviewed_at: string | null }) : [];
}

async function reportersOf(db: SupabaseClient, sub: { id: string; reviewed_at: string | null }) {
  const { data } = await must(db.from("chord_chart_comments").select("author_id, created_at").eq("submission_id", sub.id).eq("kind", "report"));
  return ((data ?? []) as { author_id: string | null; created_at: string }[])
    .filter((r) => !sub.reviewed_at || Date.parse(r.created_at) > Date.parse(sub.reviewed_at))
    .map((r) => r.author_id);
}

// What the song shows after its chart is removed: the chart it had before, if that
// one was good. A UG Official link is never put back up.
async function fallBack(db: SupabaseClient, songId: string, removedUrl: string) {
  const { data } = await must(
    db.from("chord_chart_submissions")
      .select("url, status, created_at, reviewed_at")
      .eq("song_id", songId)
      .eq("status", "approved")
      .neq("url", removedUrl)
      .order("created_at", { ascending: false })
      .order("id"),
  );
  const at = (s: { created_at: string; reviewed_at: string | null }) => Date.parse(s.reviewed_at ?? s.created_at);
  const previous = ((data ?? []) as { url: string; created_at: string; reviewed_at: string | null }[])
    .filter((s) => !isUltimateGuitarOfficialUrl(s.url))
    .sort((a, b) => at(b) - at(a))[0];
  return setLive(db, songId, previous?.url ?? null, false);
}

export type ChartAction = "approve" | "reject" | "replace";

// A song editor or admin (the route checks) settles the reports on a chart: keep it
// (approve), remove it (reject) or replace it. Their replacement needs no review.
export async function reviewChart(
  db: SupabaseClient,
  submissionId: string,
  reviewerId: string,
  action: ChartAction,
  replacementUrl?: string,
  reason?: string,
) {
  const { data: sub } = await must(
    db.from("chord_chart_submissions").select("id, song_id, url, submitted_by, status, reviewed_at").eq("id", submissionId).maybeSingle(),
  );
  if (!sub) throw new ChartError("Submission not found", 404);
  if (sub.status !== "pending") throw new ChartError("Someone has already dealt with this report.", 409);
  const url = (replacementUrl ?? "").trim();
  const problem = action === "replace" ? chordChartUrlProblem(url) : action === "approve" ? chordChartUrlProblem(sub.url) : null;
  if (problem) throw new ChartError(problem, 400);
  if (action === "replace" && url === sub.url) throw new ChartError("That's the chart the song already has.", 400);
  const song = await loadSong(db, sub.song_id);
  const reporters = await reportersOf(db, sub);
  if (reason?.trim()) await addChartComment(db, sub.id, reviewerId, action, reason);

  const reviewed = { reviewed_by: reviewerId, reviewed_at: new Date().toISOString() };
  await must(db.from("chord_chart_submissions").update({ status: action === "approve" ? "approved" : "rejected", ...reviewed }).eq("id", sub.id));
  if (action === "approve") {
    await setLive(db, sub.song_id, sub.url, false);
  } else if (action === "replace") {
    await must(db.from("chord_chart_submissions").insert({ song_id: sub.song_id, url, submitted_by: reviewerId, status: "approved", ...reviewed }));
    await setLive(db, sub.song_id, url, false);
  } else {
    await fallBack(db, sub.song_id, sub.url);
  }

  const why = reason?.trim() || null;
  await tellPeople(reporters, song, action, why, reviewerId);
  if (!reporters.includes(sub.submitted_by)) await tellPeople([sub.submitted_by], song, action, why, reviewerId, ADDER_OUTCOME);
}

type Outcome = Record<ChartAction, { title: (song: string) => string; body: string }>;

const REPORTER_OUTCOME: Outcome = {
  approve: { title: (s) => `We checked the chord chart for “${s}”`, body: "Thanks for reporting it. A song editor looked and decided to keep it." },
  reject: { title: (s) => `The chord chart you reported for “${s}” is gone`, body: "Thanks for reporting it. A song editor removed it." },
  replace: { title: (s) => `“${s}” has a new chord chart`, body: "Thanks for reporting the old one. A song editor replaced it." },
};

const ADDER_OUTCOME: Outcome = {
  approve: { title: (s) => `Your chord chart for “${s}” is staying`, body: "Someone reported a problem with it. A song editor checked it and kept it." },
  reject: { title: (s) => `Your chord chart for “${s}” was removed`, body: "Someone reported a problem with it, and a song editor took it down." },
  replace: { title: (s) => `Your chord chart for “${s}” was replaced`, body: "A song editor found a chart that fits this song better." },
};

// Best-effort: the change itself is already saved, so a failed notification mustn't
// undo or fail it. Whoever made the change isn't told about it.
async function tellPeople(
  userIds: (string | null)[],
  song: { id: string; title: string },
  action: ChartAction,
  reason: string | null,
  actorId: string,
  outcome: Outcome = REPORTER_OUTCOME,
) {
  const people = [...new Set(userIds)].filter((id): id is string => !!id && id !== actorId);
  await Promise.allSettled(
    people.map((userId) =>
      createNotification({
        userId,
        type: "chart_review",
        title: outcome[action].title(song.title),
        body: reason ?? outcome[action].body,
        link: `/songs/${song.id}`,
        email: outcome === ADDER_OUTCOME,
      }),
    ),
  );
}

// Anyone signed in: puts the live chart in the review queue. It stays on the song
// until a song editor deals with it; more reports join the same entry.
export async function reportChart(
  db: SupabaseClient,
  songId: string,
  report: { reason?: string; note?: string; suggestedUrl?: string },
  reporterId: string,
) {
  const song = await loadSong(db, songId);
  if (!song.chord_chart_url) throw new ChartError("This song has no chord chart.", 400);
  // Older versions of the app send only a note.
  const reason = CHART_REPORT_REASONS.find((r) => r.key === report.reason)?.key ?? "other";
  const suggested = report.suggestedUrl?.trim() || null;
  const problem = suggested ? chordChartUrlProblem(suggested) : null;
  if (problem) throw new ChartError(problem, 400);
  if (suggested === song.chord_chart_url) throw new ChartError("That's the chart the song already has.", 400);
  const body = (report.note?.trim() || chartReportReasonLabel(reason)!).slice(0, 1000);

  const { data: current } = await must(
    db.from("chord_chart_submissions")
      .select("id")
      .eq("song_id", songId)
      .eq("url", song.chord_chart_url)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(1)
      .maybeSingle(),
  );
  let submissionId = current?.id as string | undefined;
  if (!submissionId) {
    const { data: created } = await must(db.from("chord_chart_submissions").insert({ song_id: songId, url: song.chord_chart_url }).select("id").single());
    submissionId = (created as { id: string }).id;
  }
  await addChartComment(db, submissionId, reporterId, "report", body, { reason, suggested_url: suggested });
  await must(db.from("chord_chart_submissions").update({ status: "pending" }).eq("id", submissionId));
  await must(db.from("songs").update({ chord_chart_pending: true }).eq("id", songId));
  await tellEditors(db, song, reason, body, reporterId);
}

// In the app only, no push or email: the queue is there when they have time.
async function tellEditors(db: SupabaseClient, song: { title: string }, reason: string, body: string, reporterId: string) {
  const { data } = await db.from("profiles").select("id").in("role", ["admin", "song_editor"]);
  const label = chartReportReasonLabel(reason)!;
  await Promise.allSettled(
    ((data ?? []) as { id: string }[])
      .filter((p) => p.id !== reporterId)
      .map((p) =>
        createNotification({
          userId: p.id,
          type: "chart_report",
          title: `Someone reported the chord chart for “${song.title}”`,
          body: body === label ? label : `${label}: ${body}`,
          link: "/song-editor/charts",
          push: false,
        }),
      ),
  );
}

// How many reported charts are waiting for a song editor.
export async function pendingChartCount(db: SupabaseClient) {
  const { count } = await must(db.from("chord_chart_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"));
  return count ?? 0;
}
