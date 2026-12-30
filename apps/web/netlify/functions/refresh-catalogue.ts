import { schedule } from "@netlify/functions";
import { requestRefreshFromServer } from "../../lib/requestCatalogueRefresh";

// Hourly at :47, after the YouTube job (:17): refreshes the pages for catalogue changes still to do.
// It always asks the site, because only the site knows when its own build began. A failed run is
// retried by the next one.
export const handler = schedule("47 * * * *", async () => {
  try {
    const result = await requestRefreshFromServer();
    console.log(`[refresh-catalogue] ${result.changes ? JSON.stringify(result) : "nothing to do"}`);
  } catch (e) {
    console.error(`[refresh-catalogue] failed: ${e instanceof Error ? e.message : String(e)}`);
    return { statusCode: 500 };
  }
  return { statusCode: 200 };
});
