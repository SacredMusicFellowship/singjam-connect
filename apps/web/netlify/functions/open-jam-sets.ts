import { schedule } from "@netlify/functions";
import { createClient } from "@supabase/supabase-js";

// Sets on public jams switch to Open join 30 minutes before the jam (migration 288).
export const handler = schedule("*/5 * * * *", async () => {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
  const { data, error } = await admin.rpc("open_join_jam_sets");
  if (error) {
    console.error(`[open-jam-sets] failed: ${error.message}`);
    return { statusCode: 500 };
  }
  if (data) console.log(`[open-jam-sets] switched ${data} set(s) to Open join`);
  return { statusCode: 200 };
});
