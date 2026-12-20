import { chartReportReasonLabel, fetchAllRows, memberFullName, songReportAreaLabel } from "@singjam/core";
import { supabaseServer } from "@/lib/supabase/server";
import ChartReviewQueue, { type QueueComment, type QueueRow } from "@/components/ChartReviewQueue";
import SongReportQueue, { type SongReportRow } from "@/components/SongReportQueue";

type Person = { display_name: string | null; last_name: string | null; username: string | null } | null;
type Submission = {
  id: string;
  url: string;
  created_at: string;
  reviewed_at: string | null;
  songs: { id: string; title: string; slug: string | null; display_artist: string | null } | null;
  profiles: Person;
};
type Comment = {
  id: string;
  kind: string;
  body: string;
  reason: string | null;
  suggested_url: string | null;
  created_at: string;
  submission_id: string;
  chord_chart_submissions: { song_id: string; url: string };
  profiles: Person;
};
type Report = {
  id: string;
  area: string;
  note: string;
  source_url: string | null;
  created_at: string;
  songs: { id: string; title: string; slug: string | null; display_artist: string | null } | null;
  profiles: Person;
};

// Every song report and reported chart a song editor hasn't dealt with yet.
export default async function SongsToReview({ basePath }: { basePath: string }) {
  const supabase = await supabaseServer();
  const songReports = await fetchAllRows<Report>((from, to) =>
    supabase
      .from("song_reports")
      .select("id, area, note, source_url, created_at, songs(id, title, slug, display_artist), profiles!reporter_id(display_name, last_name, username)")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to) as any,
  );
  const reportRows: SongReportRow[] = songReports.map((r) => ({
    id: r.id,
    area: songReportAreaLabel(r.area) ?? r.area,
    note: r.note,
    sourceUrl: r.source_url,
    createdAt: r.created_at,
    songTitle: r.songs?.title ?? "Unknown song",
    songHref: `${basePath}/${r.songs?.slug ?? r.songs?.id}`,
    pageHref: `/songs/${r.songs?.slug ?? r.songs?.id}`,
    artist: r.songs?.display_artist ?? null,
    reporter: memberFullName(r.profiles),
  }));
  const submissions = await fetchAllRows<Submission>((from, to) =>
    supabase
      .from("chord_chart_submissions")
      .select("id, url, created_at, reviewed_at, songs(id, title, slug, display_artist), profiles!submitted_by(display_name, last_name, username)")
      .eq("status", "pending")
      .order("created_at")
      .order("id")
      .range(from, to) as any,
  );

  // The whole discussion for each song in the queue, across all its charts, so
  // earlier rejections and their reasons are in view.
  const songIds = [...new Set(submissions.map((r) => r.songs?.id).filter((id): id is string => !!id))];
  const comments = songIds.length
    ? await fetchAllRows<Comment>((from, to) =>
        supabase
          .from("chord_chart_comments")
          .select("id, kind, body, reason, suggested_url, created_at, submission_id, chord_chart_submissions!inner(song_id, url), profiles!author_id(display_name, last_name, username)")
          .in("chord_chart_submissions.song_id", songIds)
          .order("created_at")
          .order("id")
          .range(from, to) as any,
      )
    : [];
  const bySong = new Map<string, Comment[]>();
  for (const c of comments) {
    const list = bySong.get(c.chord_chart_submissions.song_id) ?? [];
    list.push(c);
    bySong.set(c.chord_chart_submissions.song_id, list);
  }

  const rows: QueueRow[] = submissions.map((r) => {
    const song = r.songs;
    const thread = song ? bySong.get(song.id) ?? [] : [];
    // Reports an editor already dealt with stay in the thread but don't count as new.
    const reports = thread.filter(
      (c) => c.submission_id === r.id && c.kind === "report" && (!r.reviewed_at || Date.parse(c.created_at) > Date.parse(r.reviewed_at)),
    );
    const toComment = (c: Comment): QueueComment => ({
      id: c.id,
      kind: c.kind,
      body: c.body,
      createdAt: c.created_at,
      author: memberFullName(c.profiles),
      reason: chartReportReasonLabel(c.reason),
      suggestedUrl: c.suggested_url,
      otherChartUrl: c.submission_id === r.id ? null : c.chord_chart_submissions.url,
    });
    return {
      id: r.id,
      url: r.url,
      createdAt: r.created_at,
      songTitle: song?.title ?? "Unknown song",
      songHref: `${basePath}/${song?.slug ?? song?.id}`,
      artist: song?.display_artist ?? null,
      adder: memberFullName(r.profiles),
      reportedAt: reports.at(-1)?.created_at ?? null,
      reports: reports.map(toComment),
      thread: thread.filter((c) => !reports.includes(c)).map(toComment),
    };
  });

  const total = rows.length + reportRows.length;
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">
        Songs to review{total > 0 && <span className="text-slate-400"> · {total.toLocaleString()}</span>}
      </h1>
      {total === 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-8 text-center text-sm text-zinc-400">Nothing to review.</div>
      )}
      {reportRows.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Song reports · {reportRows.length.toLocaleString()}</h2>
          <SongReportQueue rows={reportRows} />
        </section>
      )}
      {rows.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Chord charts · {rows.length.toLocaleString()}</h2>
          <ChartReviewQueue rows={rows} />
        </section>
      )}
    </div>
  );
}
