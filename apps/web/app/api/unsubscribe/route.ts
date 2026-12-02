import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { readUnsubscribeToken } from "@/lib/unsubscribeToken";

// Turns off one category's email for the member the signed token names, with
// no sign-in. Mail apps post here for one-click unsubscribe (List-Unsubscribe-Post);
// the /unsubscribe page posts here when the member confirms, and is sent back to it.
// The page's Undo posts undo=1, which turns that email back on.
export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const target = readUnsubscribeToken(token);
  const form = await request.formData().catch(() => null);
  const fromPage = form?.get("from") === "page";
  const undo = fromPage && form?.get("undo") === "1";
  if (!target) {
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe", request.url), 303)
      : NextResponse.json({ error: "This unsubscribe link doesn't work" }, { status: 400 });
  }

  const { error } = await supabaseAdmin()
    .from("notification_preferences")
    .upsert(
      { user_id: target.userId, [`${target.category}_email`]: undo, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) {
    console.error("[unsubscribe]", error.message);
    return NextResponse.json({ error: "Could not unsubscribe" }, { status: 500 });
  }

  return fromPage
    ? NextResponse.redirect(new URL(`/unsubscribe?token=${encodeURIComponent(token!)}&${undo ? "undone" : "done"}=1`, request.url), 303)
    : NextResponse.json({ ok: true });
}

// Mail apps that open the List-Unsubscribe address instead of posting to it
// land on the confirm page; nothing changes until the member presses the button.
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  return NextResponse.redirect(new URL(`/unsubscribe?token=${encodeURIComponent(token)}`, request.url), 303);
}
