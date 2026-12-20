import { supabaseServer } from "@/lib/supabase/server";
import { pendingChartCount } from "@/lib/chordCharts";
import { openSongReportCount } from "@/lib/songReports";

export default async function SongsToReviewCount() {
  const db = await supabaseServer();
  const [charts, reports] = await Promise.all([pendingChartCount(db).catch(() => 0), openSongReportCount(db).catch(() => 0)]);
  const count = charts + reports;
  if (!count) return null;
  return (
    <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
      {count.toLocaleString()}
    </span>
  );
}
