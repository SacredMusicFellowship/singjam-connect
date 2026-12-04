"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { OAuthGrant } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase/client";

export function ConnectedAppsSkeleton() {
  return (
    <div className="rounded-2xl border border-zinc-200 p-5 shadow-sm space-y-3">
      <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
      <div className="rounded-xl border border-zinc-200 p-3">
        <div className="h-3.5 w-40 animate-pulse rounded bg-zinc-200" />
      </div>
    </div>
  );
}

function connectedOn(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function ConnectedApps() {
  const supabase = supabaseBrowser();
  const [grants, setGrants] = useState<OAuthGrant[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.oauth.listGrants().then(({ data, error }) => {
      if (error) setError("Couldn't load your connected apps.");
      setGrants(data ?? []);
    });
  }, [supabase]);

  const loaded = grants !== null;
  useEffect(() => {
    if (loaded && window.location.hash === "#connected-apps") {
      document.getElementById("connected-apps")?.scrollIntoView({ block: "start" });
    }
  }, [loaded]);

  async function disconnect(clientId: string) {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.oauth.revokeGrant({ clientId });
    setBusy(false);
    setConfirming(null);
    if (error) {
      setError("Couldn't disconnect that app. Please try again.");
      return;
    }
    setGrants((g) => (g ?? []).filter((grant) => grant.client.id !== clientId));
  }

  if (!grants) return <ConnectedAppsSkeleton />;

  return (
    <section id="connected-apps" className="scroll-mt-20 rounded-2xl border border-zinc-200 p-5 shadow-sm space-y-3">
      <h2 className="text-sm font-medium text-zinc-900">Connected apps</h2>
      {grants.length === 0 ? (
        <p className="text-sm text-zinc-600">
          No apps are connected. You can connect ChatGPT or Claude to plan set lists and keep your songs up to date.{" "}
          <Link href="/assistants" className="text-amber-600 underline">How it works</Link>
        </p>
      ) : (
        <>
          <ul className="rounded-xl border border-zinc-200 divide-y divide-zinc-100">
            {grants.map((grant) => {
              const name = grant.client.name?.trim() || "An app";
              return (
                <li key={grant.client.id} className="flex flex-wrap items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-zinc-900">{name}</div>
                    <div className="text-xs text-zinc-500">Connected {connectedOn(grant.granted_at)}</div>
                  </div>
                  {confirming === grant.client.id ? (
                    <div className="flex w-full gap-2 sm:w-auto">
                      <button
                        type="button"
                        onClick={() => disconnect(grant.client.id)}
                        disabled={busy}
                        className="rounded-full bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                      >
                        {busy ? "Disconnecting…" : `Disconnect ${name}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming(null)}
                        className="rounded-full border border-zinc-200 px-3 py-1.5 text-sm hover:bg-zinc-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirming(grant.client.id)}
                      className="rounded-full border border-zinc-200 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
                    >
                      Disconnect
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-zinc-500">
            A disconnected app loses access straight away. To use it again, connect it again from the app.
          </p>
        </>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
