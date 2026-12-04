import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { appBearer, supabaseFromBearer } from "@/lib/supabase/bearer";
import { answerJamInvite } from "@/lib/jamAnswers";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jamId } = await params;
  const supabase = await supabaseServer();
  let user = (await supabase.auth.getUser()).data.user ?? null;
  if (!user) {
    // Native app authenticates with a bearer token instead of cookies
    const bearer = appBearer(req);
    if (bearer) user = (await supabaseFromBearer(bearer).auth.getUser()).data.user ?? null;
  }
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { response } = await req.json(); // "accepted" | "declined"
  if (!["accepted", "declined"].includes(response)) {
    return NextResponse.json({ error: "Invalid response" }, { status: 400 });
  }

  const result = await answerJamInvite(supabaseAdmin(), jamId, user.id, response);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.httpStatus });
  const { rsvpStatus } = result;
  return NextResponse.json({ ok: true, rsvpStatus });
}
