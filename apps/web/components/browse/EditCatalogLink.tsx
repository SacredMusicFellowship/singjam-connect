"use client";

import Link from "next/link";
import { useProfile } from "@/components/ProfileProvider";

// "Edit" beside a text's, tune's, prayer's or recording artist's name (or the list of them), for the people who can edit it.
export default function EditCatalogLink({ href }: { href: string }) {
  const { profile } = useProfile();
  if (profile?.role !== "admin" && profile?.role !== "song_editor") return null;
  return (
    <Link prefetch={false} href={href} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
      Edit
    </Link>
  );
}
