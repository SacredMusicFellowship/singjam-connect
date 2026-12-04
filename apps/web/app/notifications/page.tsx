import type { Metadata } from "next";
import Link from "next/link";
import NotificationsList from "@/components/NotificationsList";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Stay up to date with jam invites, friend requests, and activity from your musical community.",
};

export default function NotificationsPage() {
  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Notifications</h1>
        <Link href="/account#notifications" className="text-sm text-amber-600 hover:underline">
          Settings
        </Link>
      </div>
      <NotificationsList />
    </div>
  );
}
