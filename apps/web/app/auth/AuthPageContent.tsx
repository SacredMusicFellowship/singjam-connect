"use client";

import { useSearchParams } from "next/navigation";
import AuthPanel from "@/components/AuthPanel";

const TAGLINE = (
  <p className="mt-2 text-sm text-zinc-600"><strong>Discover new music</strong> and <strong>new friends</strong>. Totally <strong>free</strong> — we&apos;ll only email you about <strong>cool music stuff</strong> 😎 🎸🥁</p>
);

export function AuthPageFallback() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">Sign in to SingJam</h1>
      {TAGLINE}
      <div className="mt-4 h-72 animate-pulse rounded-2xl bg-slate-100" />
    </div>
  );
}

export default function AuthPageContent() {
  const searchParams = useSearchParams();
  const invite = searchParams.get("invite") ?? undefined;
  const next = searchParams.get("next") ?? undefined;
  const error = searchParams.get("error");
  const mode = searchParams.get("mode");

  const isSignup = mode === "signup" || !!invite;

  const decodedError = error ? decodeURIComponent(error) : null;
  const friendlyError = decodedError?.includes("code verifier")
    ? "We couldn't verify that link. Please request a new password reset link and try again."
    : decodedError;

  return (
    <div className="mx-auto max-w-md">
      {invite ? (
        <>
          <h1 className="text-xl font-semibold">You've been invited to a jam</h1>
          <p className="mt-2 text-sm text-zinc-600">Sign in or create a free account to view the invite and RSVP.</p>
        </>
      ) : isSignup ? (
        <>
          <h1 className="text-xl font-semibold">Create your SingJam account</h1>
          {TAGLINE}
        </>
      ) : (
        <>
          <h1 className="text-xl font-semibold">Sign in to SingJam</h1>
          {TAGLINE}
        </>
      )}
      {friendlyError && (
        <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
          {friendlyError}
        </div>
      )}
      <div className="mt-4">
        <AuthPanel inviteToken={invite} defaultMode={isSignup ? "signup" : "signin"} next={next} />
      </div>
    </div>
  );
}
