import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CONNECTED_APP_CAN, CONNECTED_APP_CANNOT } from "@singjam/core";
import { supabaseServer } from "@/lib/supabase/server";
import { approveConnection, denyConnection } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Connect an app" };

function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ authorization_id?: string; error?: string }> }) {
  const { authorization_id: authorizationId, error: decisionFailed } = await searchParams;

  if (!authorizationId) {
    return <Notice title="Nothing to connect">This page opens when an app such as ChatGPT or Claude asks to use your SingJam account. Start again from that app.</Notice>;
  }

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth?next=${encodeURIComponent(`/oauth/consent?authorization_id=${authorizationId}`)}`);

  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error || !data) {
    return <Notice title="This request has expired">Start again from the app you were connecting.</Notice>;
  }
  if (!("authorization_id" in data)) redirect(data.redirect_url);

  const appName = data.client.name?.trim() || "An app";

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">{appName} wants to use your SingJam account</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Signed in as {data.user.email}. After you choose, you'll go back to {hostOf(data.redirect_uri)}.
      </p>
      {decisionFailed && (
        <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
          That didn't go through. Try again, or start again from the app.
        </div>
      )}
      <div className="mt-4 rounded-xl bg-white p-4 ring-1 ring-zinc-200">
        <h2 className="text-sm font-medium text-zinc-900">If you allow it, it can</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700">
          {CONNECTED_APP_CAN.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <h2 className="mt-3 text-sm font-medium text-zinc-900">It can't</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700">
          {CONNECTED_APP_CANNOT.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <p className="mt-3 text-sm text-zinc-600">It acts as you, so it sees only what you can see on SingJam. You can disconnect it any time in Account settings.</p>
      </div>
      <div className="mt-5 flex gap-3">
        <form action={approveConnection} className="flex-1">
          <input type="hidden" name="authorization_id" value={authorizationId} />
          <button type="submit" className="w-full rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors">
            Allow
          </button>
        </form>
        <form action={denyConnection} className="flex-1">
          <input type="hidden" name="authorization_id" value={authorizationId} />
          <button type="submit" className="w-full rounded-full bg-white px-4 py-2 text-sm font-medium text-zinc-700 ring-1 ring-inset ring-zinc-300 hover:bg-zinc-50 transition-colors">
            Don't allow
          </button>
        </form>
      </div>
      <p className="mt-4 text-xs text-zinc-500">Only allow apps you started connecting yourself.</p>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-zinc-600">{children}</p>
    </div>
  );
}
