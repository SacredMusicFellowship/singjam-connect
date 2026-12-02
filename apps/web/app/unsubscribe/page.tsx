import type { Metadata } from "next";
import Link from "next/link";
import { NOTIFICATION_CATEGORY_LABELS } from "@singjam/core";
import { readUnsubscribeToken } from "@/lib/unsubscribeToken";

export const metadata: Metadata = { title: "Unsubscribe" };

// A link scanner opening this page changes nothing: the member confirms with
// the button, which posts to /api/unsubscribe.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string; undone?: string }> }) {
  const { token, done, undone } = await searchParams;
  const target = readUnsubscribeToken(token);
  const label = target ? NOTIFICATION_CATEGORY_LABELS[target.category].title : null;

  return (
    <div className="max-w-md mx-auto py-16 px-4 space-y-4 text-sm text-zinc-700">
      {!target ? (
        <>
          <h1 className="text-2xl font-semibold text-zinc-900">This link doesn&apos;t work</h1>
          <p>Sign in to choose which emails you get in your notification settings.</p>
        </>
      ) : undone ? (
        <>
          <h1 className="text-2xl font-semibold text-zinc-900">You&apos;re subscribed again</h1>
          <p>Email for “{label}” is back on.</p>
        </>
      ) : done ? (
        <>
          <h1 className="text-2xl font-semibold text-zinc-900">You&apos;re unsubscribed</h1>
          <p>Email for “{label}” is off. You&apos;ll still see these messages in the app.</p>
          <form method="post" action={`/api/unsubscribe?token=${encodeURIComponent(token!)}`}>
            <input type="hidden" name="from" value="page" />
            <input type="hidden" name="undo" value="1" />
            <button type="submit" className="rounded-full border border-zinc-200 px-4 py-2 font-medium text-zinc-700 hover:bg-zinc-50">
              Undo
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold text-zinc-900">Unsubscribe from these emails?</h1>
          <p>This turns off email for “{label}”. You&apos;ll still see these messages in the app, and emails about your tickets and jams you&apos;re going to keep coming.</p>
          <form method="post" action={`/api/unsubscribe?token=${encodeURIComponent(token!)}`}>
            <input type="hidden" name="from" value="page" />
            <button type="submit" className="rounded-full bg-amber-500 px-4 py-2 font-semibold text-white hover:bg-amber-600">
              Unsubscribe
            </button>
          </form>
        </>
      )}
      <Link href="/account#notifications" className="inline-block text-amber-600 underline">
        Notification settings
      </Link>
    </div>
  );
}
