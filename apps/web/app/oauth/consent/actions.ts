"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof supabaseServer>>;

// Claude registers itself as a new app every time a member reconnects, so the
// member's older grants to an app of the same name are revoked once the new one
// is allowed. Each app then shows once under Account › Connected apps.
async function revokeOlderGrants(supabase: Supabase, client: { id: string; name: string }) {
  const name = client.name?.trim();
  if (!name) return;
  const { data: grants } = await supabase.auth.oauth.listGrants();
  const older = (grants ?? []).filter((g) => g.client.id !== client.id && g.client.name?.trim() === name);
  await Promise.all(older.map((g) => supabase.auth.oauth.revokeGrant({ clientId: g.client.id })));
}

async function decide(formData: FormData, approve: boolean) {
  const authorizationId = String(formData.get("authorization_id") ?? "");
  const supabase = await supabaseServer();
  const details = approve ? (await supabase.auth.oauth.getAuthorizationDetails(authorizationId)).data : null;
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) {
    redirect(`/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}&error=1`);
  }
  if (details && "client" in details) await revokeOlderGrants(supabase, details.client);
  redirect(data.redirect_url);
}

export async function approveConnection(formData: FormData) {
  await decide(formData, true);
}

export async function denyConnection(formData: FormData) {
  await decide(formData, false);
}
