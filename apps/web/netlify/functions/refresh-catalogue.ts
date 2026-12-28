import { schedule } from "@netlify/functions";
import { refreshIfChanged } from "../../lib/requestCatalogueRefresh";
import { supabaseAdmin } from "../../lib/supabase/admin";

// Hourly at :47, after the YouTube job (:17): refreshes the pages for catalogue changes that no
// editor's save has refreshed yet. A failed run is retried by the next one.
export const handler = schedule("47 * * * *", async () => {
  try {
    const result = await refreshIfChanged(supabaseAdmin());
    console.log(`[refresh-catalogue] ${JSON.stringify(result ?? "nothing to do")}`);
  } catch (e) {
    console.error(`[refresh-catalogue] failed: ${e instanceof Error ? e.message : String(e)}`);
    return { statusCode: 500 };
  }
  return { statusCode: 200 };
});
