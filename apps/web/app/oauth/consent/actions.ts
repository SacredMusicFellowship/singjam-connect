"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

async function decide(formData: FormData, approve: boolean) {
  const authorizationId = String(formData.get("authorization_id") ?? "");
  const supabase = await supabaseServer();
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) {
    redirect(`/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}&error=1`);
  }
  redirect(data.redirect_url);
}

export async function approveConnection(formData: FormData) {
  await decide(formData, true);
}

export async function denyConnection(formData: FormData) {
  await decide(formData, false);
}
