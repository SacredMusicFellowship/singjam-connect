import { schedule } from "@netlify/functions";
import { queueListRefresh } from "../../lib/requestCatalogueRefresh";
import { supabaseAdmin } from "../../lib/supabase/admin";

// Mondays at 09:20 UTC, for the hourly refresh at 09:47.
export const handler = schedule("20 9 * * 1", async () => {
  try {
    await queueListRefresh(supabaseAdmin());
    console.log("[refresh-catalogue-lists] queued");
  } catch (e) {
    console.error(`[refresh-catalogue-lists] failed: ${e instanceof Error ? e.message : String(e)}`);
    return { statusCode: 500 };
  }
  return { statusCode: 200 };
});
