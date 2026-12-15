import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications";
import { canReviewChart, chordChartUrlProblem, isUltimateGuitarOfficialUrl, newChartGoesLive, type ChartReviewer } from "@singjam/core";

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
export async function addChartComment(db: SupabaseClient, submissionId: string, authorId: string | null, kind: ChartCommentKind, rawBody: string) {
  const body = rawBody.trim();
  if (!body) throw new ChartError("Write a comment first.", 400);
  if (body.length > 1000) throw new ChartError("Comments can be up to 1,000 characters.", 400);
  await must(db.from("chord_chart_comments").insert({ submission_id: submissionId, author_id: authorId, kind, body }));
}

export async function commentOnChart(db: SupabaseClient, submissionId: string, authorId: string, body: string) {
  const { data: sub } = await must(db.from("chord_chart_submissions").select("id").eq("id", submissionId).maybeSingle());
  if (!sub) throw new ChartError("Submission not found", 404);
  await addChartComment(db, submissionId, authorId, "comment", body);
}

function setLive(db: SupabaseClient, songId: string, url: string | null, pending: boolean) {
  return must(db.from("songs").update({ chord_chart_url: url, chord_chart_pending: pending }).eq("id", songId));
}

// Anyone signed in. Goes live as "unreviewed" unless the song already has an
// approved chart, in which case it waits for a reviewer.
export async function submitChart(db: SupabaseClient, songId: string, rawUrl: string, userId: string) {
  const url = rawUrl.trim();
  const problem = chordChartUrlProblem(url);
  if (problem) throw new ChartError(problem, 400);
  const song = await loadSong(db, songId);
  const live = newChartGoesLive(song);
  await must(db.from("chord_chart_submissions").insert({ song_id: songId, url, submitted_by: userId }));
  if (live) await setLive(db, songId, url, true);
  return { live };
}

// A song editor setting the chart in the song editor: it counts as approved by them.
// An empty url takes the chart down.
export async function setChartAsEditor(db: SupabaseClient, songId: string, rawUrl: string, editorId: string) {
  const url = rawUrl.trim();
  const song = await loadSong(db, songId);
  if (!url) {
    if (song.chord_chart_url || song.chord_chart_pending) await setLive(db, songId, null, false);
    return;
  }
  const problem = chordChartUrlProblem(url);
  if (problem) throw new ChartError(problem, 400);
  if (url === song.chord_chart_url && !song.chord_chart_pending) return;

  const reviewed = { status: "approved", reviewed_by: editorId, reviewed_at: new Date().toISOString() };
  const { data: waiting } = await must(
    db.from("chord_chart_submissions").select("id").eq("song_id", songId).eq("url", url).eq("status", "pending").limit(1).maybeSingle(),
  );
  if (waiting) {
    await must(db.from("chord_chart_submissions").update(reviewed).eq("id", waiting.id));
  } else {
    await must(db.from("chord_chart_submissions").insert({ song_id: songId, url, submitted_by: editorId, ...reviewed }));
  }
  await setLive(db, songId, url, false);
}

// What the song shows after its live chart is rejected: the newest approved chart,
// or failing that the newest one still waiting (live as unreviewed, as when added).
// A UG Official link is never put back up.
async function fallBack(db: SupabaseClient, songId: string, excludeId: string) {
  const { data } = await must(
    db.from("chord_chart_submissions")
      .select("url, status, reviewed_at")
      .eq("song_id", songId)
      .neq("id", excludeId)
      .in("status", ["approved", "pending"])
      .order("created_at", { ascending: false })
      .order("id"),
  );
  const usable = ((data ?? []) as { url: string; status: string; reviewed_at: string | null }[]).filter((s) => !isUltimateGuitarOfficialUrl(s.url));
  const approved = usable.filter((s) => s.status === "approved").sort((a, b) => (b.reviewed_at ?? "").localeCompare(a.reviewed_at ?? ""))[0];
  if (approved) return setLive(db, songId, approved.url, false);
  const waiting = usable.find((s) => s.status === "pending");
  return setLive(db, songId, waiting?.url ?? null, !!waiting);
}

export async function reviewChart(
  db: SupabaseClient,
  submissionId: string,
  reviewer: ChartReviewer,
  action: "approve" | "reject" | "replace",
  replacementUrl?: string,
  reason?: string,
) {
  const { data: sub } = await must(
    db.from("chord_chart_submissions").select("id, song_id, url, submitted_by, status").eq("id", submissionId).maybeSingle(),
  );
  if (!sub) throw new ChartError("Submission not found", 404);
  if (!canReviewChart(reviewer, sub.submitted_by)) throw new ChartError("Someone other than the person who added this chart needs to review it.", 403);
  const problem = action === "replace" ? chordChartUrlProblem(replacementUrl ?? "") : action === "approve" ? chordChartUrlProblem(sub.url) : null;
  if (problem) throw new ChartError(problem, 400);
  const reviewedAt = new Date().toISOString();
  const song = await loadSong(db, sub.song_id);
  if (reason?.trim()) await addChartComment(db, sub.id, reviewer.id, action, reason);

  if (action === "approve") {
    await must(db.from("chord_chart_submissions").update({ status: "approved", reviewed_by: reviewer.id, reviewed_at: reviewedAt }).eq("id", sub.id));
    await setLive(db, sub.song_id, sub.url, false);
  } else {
    await must(db.from("chord_chart_submissions").update({ status: "rejected", reviewed_by: reviewer.id, reviewed_at: reviewedAt }).eq("id", sub.id));
    if (action === "replace") {
      // A reviewer's replacement is itself unreviewed, so someone else checks it.
      const url = replacementUrl!.trim();
      await must(db.from("chord_chart_submissions").insert({ song_id: sub.song_id, url, submitted_by: reviewer.id }));
      await setLive(db, sub.song_id, url, true);
    } else if (song.chord_chart_url === sub.url) {
      await fallBack(db, sub.song_id, sub.id);
    }
  }

  if (sub.submitted_by && sub.submitted_by !== reviewer.id) {
    await notifyChartOutcome(sub.submitted_by, song, action, reason?.trim() || null);
  }
}

const OUTCOME: Record<"approve" | "reject" | "replace", { title: (song: string) => string; body: string }> = {
  approve: { title: (s) => `Your chord chart for "${s}" is approved`, body: "Thanks — it's on the song page now." },
  reject: { title: (s) => `Your chord chart for "${s}" wasn't approved`, body: "A song editor checked it and it didn't fit this song." },
  replace: { title: (s) => `Your chord chart for "${s}" was replaced`, body: "A song editor found a chart that fits this song better." },
};

// Tells the person who added a chart what happened to it. Best-effort: the review
// itself is already saved, so a failed notification mustn't undo or fail it.
async function notifyChartOutcome(
  userId: string,
  song: { id: string; title: string },
  action: "approve" | "reject" | "replace",
  reason: string | null,
) {
  const outcome = OUTCOME[action];
  try {
    await createNotification({
      userId,
      type: "chart_review",
      title: outcome.title(song.title),
      body: reason ?? outcome.body,
      link: `/songs/${song.id}`,
      email: true,
    });
  } catch {
    // see note above
  }
}

// Anyone signed in: puts the live chart back in the review queue, with their note as a report.
export async function reportChart(db: SupabaseClient, songId: string, note: string, reporterId: string) {
  const song = await loadSong(db, songId);
  if (!song.chord_chart_url) throw new ChartError("This song has no chord chart.", 400);
  const reason = (note.trim() || "Something's wrong with this chart").slice(0, 1000);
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
  if (submissionId) {
    await must(db.from("chord_chart_submissions").update({ status: "pending", reviewed_by: null, reviewed_at: null }).eq("id", submissionId));
  } else {
    const { data: created } = await must(db.from("chord_chart_submissions").insert({ song_id: songId, url: song.chord_chart_url }).select("id").single());
    submissionId = (created as { id: string }).id;
  }
  await addChartComment(db, submissionId!, reporterId, "report", reason);
  await must(db.from("songs").update({ chord_chart_pending: true }).eq("id", songId));
}

// How many charts are waiting for review, counted directly rather than from the capped queue.
export async function pendingChartCount(db: SupabaseClient) {
  const { count } = await must(db.from("chord_chart_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"));
  return count ?? 0;
}
