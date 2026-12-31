"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { announceUrlChange } from "@/hooks/useUrlParam";

function Watcher() {
  const params = useSearchParams();
  useEffect(() => { announceUrlChange(); }, [params]);
  return null;
}

// Tells everything that reads the address when a link changes it: Next.js does that without an
// event. On its own inside Suspense, so a cached page is still drawn without the address.
export default function AddressWatcher() {
  return <Suspense fallback={null}><Watcher /></Suspense>;
}
