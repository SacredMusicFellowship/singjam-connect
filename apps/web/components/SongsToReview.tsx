import { chartReportReasonLabel, fetchAllRows, memberFullName, songReportAreasLabel } from "@singjam/core";
import { supabaseServer } from "@/lib/supabase/server";
import SongReviewQueue, { type QueueComment, type ReviewRow } from "@/components/SongReviewQueue";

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
  areas: string[];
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
      .select("id, areas, note, source_url, created_at, songs(id, title, slug, display_artist), profiles!reporter_id(display_name, last_name, username)")
      .eq("status", "open")
      .order("created_at")
      .order("id")
      .range(from, to) as any,
  );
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

  // One entry per song, with its song reports and its reported chart together.
  type Song = NonNullable<Submission["songs"]>;
  const entries = new Map<string, ReviewRow>();
  const entryFor = (song: Song, createdAt: string): ReviewRow => {
    let row = entries.get(song.id);
    if (!row) {
      row = {
        id: song.id,
        createdAt,
        songTitle: song.title,
        songHref: `${basePath}/${song.slug ?? song.id}`,
        pageHref: `/songs/${song.slug ?? song.id}`,
        artist: song.display_artist,
        adder: null,
        reportedAt: null,
        reports: [],
        chart: null,
      };
      entries.set(song.id, row);
    }
    return row;
  };
  const latest = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

  for (const r of songReports) {
    if (!r.songs) continue;
    const row = entryFor(r.songs, r.created_at);
    row.reports.push({ id: r.id, areas: songReportAreasLabel(r.areas), note: r.note, sourceUrl: r.source_url, createdAt: r.created_at, reporter: memberFullName(r.profiles) });
    row.reportedAt = latest(row.reportedAt, r.created_at);
  }

  for (const r of submissions) {
    const song = r.songs;
    if (!song) continue;
    const thread = bySong.get(song.id) ?? [];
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
    const row = entryFor(song, r.created_at);
    row.createdAt = r.created_at;
    row.adder = memberFullName(r.profiles);
    row.reportedAt = latest(row.reportedAt, reports.at(-1)?.created_at ?? null);
    row.chart = {
      submissionId: r.id,
      url: r.url,
      createdAt: r.created_at,
      adder: row.adder,
      reports: reports.map(toComment),
      thread: thread.filter((c) => !reports.includes(c)).map(toComment),
    };
  }
  const rows = [...entries.values()];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">
        Songs to review{rows.length > 0 && <span className="text-slate-400"> · {rows.length.toLocaleString()}</span>}
      </h1>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-8 text-center text-sm text-zinc-400">Nothing to review.</div>
      ) : (
        <SongReviewQueue rows={rows} />
      )}
    </div>
  );
}
