import { Suspense } from "react";
import type { Metadata } from "next";
import AuthPageContent, { AuthPageFallback } from "./AuthPageContent";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Create your SingJam account to connect with singers and musicians through shared repertoire. Find jam partners in your community.",
};

// Static, served from the CDN: the URL parameters (invite, next, error, mode) are read in the browser.
export default function AuthPage() {
  return (
    <Suspense fallback={<AuthPageFallback />}>
      <AuthPageContent />
    </Suspense>
  );
}
