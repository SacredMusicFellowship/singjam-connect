import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canManageJam } from "@/lib/jamAuthz";
import { EVENTS_FROM_ADDRESS } from "@/lib/resend";
import { sendBulkEmail } from "@/lib/sendBulkEmail";
import { prepareMemberEmails } from "@/lib/memberEmail";
import { jamHostMessageHtml } from "@/emails/jam-host-message";
import { isJamCohost } from "@/lib/jamCohosts";
import { guestTicketBuyers } from "@/lib/jamGuestBuyers";
import { jamPathById } from "@/lib/shortRef";
import { createNotification } from "@/lib/notifications";
import { memberFullName } from "@singjam/core";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jamId } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const subject = (body.subject ?? "").trim();
  const message = (body.message ?? "").trim();
  const audience: "attending" | "all_invited" = body.audience === "all_invited" ? "all_invited" : "attending";

  if (!subject || !message) {
    return NextResponse.json({ error: "Subject and message are required" }, { status: 400 });
  }

  const admin = supabaseAdmin();

  // Verify caller is the jam host
  const { data: jam } = await admin
    .from("jams")
    .select("host_user_id, name")
    .eq("id", jamId)
    .single();

  if (!jam) return NextResponse.json({ error: "Jam not found" }, { status: 404 });
  // Official events belong to the org, so anyone who can host one can run any
  // of them — not only whoever created it. See lib/jamAuthz.ts.
  if (!(await canManageJam(admin, jamId, user.id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Get host display name
  const { data: hostProfile } = await admin
    .from("profiles")
    .select("display_name, last_name, username")
    .eq("id", user.id)
    .single();
  const hostName = memberFullName(hostProfile as any) ?? "Your host";

  const jamLink = await jamPathById(jamId);
  const jamUrl = `https://singjam.org${jamLink}`;
  const jamName = jam.name ?? "Your jam";

  // Collect recipients — keyed by email to deduplicate. Members' settings can
  // switch these off; guests and invitees without an account have none.
  const recipientMap = new Map<string, string | null>(); // email → member id

  // Always include everyone going or on the waitlist
  const { data: rsvps } = await admin
    .from("jam_rsvps")
    .select("user_id")
    .eq("jam_id", jamId)
    .in("status", ["attending", "waitlist"]);

  const rsvpIds = (rsvps ?? []).map((r) => r.user_id).filter((id) => id !== user.id);

  await Promise.all(
    rsvpIds.map(async (userId) => {
      const [{ data: profile }, { data: authData }] = await Promise.all([
        admin.from("profiles").select("display_name, username").eq("id", userId).single(),
        admin.auth.admin.getUserById(userId),
      ]);
      const email = authData.user?.email;
      if (email) recipientMap.set(email.toLowerCase(), userId);
    })
  );

  for (const email of (await guestTicketBuyers(admin, jamId)).keys()) {
    if (!recipientMap.has(email)) recipientMap.set(email, null);
  }

  // If "all_invited", also include pending invitees
  if (audience === "all_invited") {
    const { data: pendingInvites } = await admin
      .from("jam_invites")
      .select("invited_user_id, invitee_email")
      .eq("jam_id", jamId)
      .eq("status", "pending");

    await Promise.all(
      (pendingInvites ?? []).map(async (inv) => {
        if (inv.invited_user_id) {
          const { data: authData } = await admin.auth.admin.getUserById(inv.invited_user_id);
          const email = authData.user?.email?.toLowerCase();
          if (email && !recipientMap.has(email)) recipientMap.set(email, inv.invited_user_id);
        } else if (inv.invitee_email && !recipientMap.has(inv.invitee_email.toLowerCase())) {
          recipientMap.set(inv.invitee_email.toLowerCase(), null);
        }
      })
    );
  }

  const emailTo = (to: string) => ({
    from: EVENTS_FROM_ADDRESS,
    to,
    subject: `[${jamName}] ${subject}`,
    html: jamHostMessageHtml({ hostName, jamName, jamUrl, subject, body: message }),
  });
  const recipients = Array.from(recipientMap);
  const memberEmails = await prepareMemberEmails(
    admin,
    recipients.flatMap(([to, userId]) => (userId ? [{ userId, kind: "jam_message" as const, email: emailTo(to) }] : [])),
  );
  const { sent, failed } = await sendBulkEmail([
    ...memberEmails,
    ...recipients.filter(([, userId]) => !userId).map(([to]) => emailTo(to)),
  ]);

  if (sent === 0 && failed > 0) {
    return NextResponse.json({ error: "Your message couldn't be sent. Please try again." }, { status: 502 });
  }

  // Every member also finds it in Notifications, whatever their email setting.
  await Promise.all(
    recipients.flatMap(([, userId]) => (userId ? [userId] : [])).map((userId) =>
      createNotification({
        userId,
        type: "jam_message",
        title: `${hostName} sent a message about ${jamName}`,
        body: subject,
        link: jamLink,
      }).catch(() => {}),
    ),
  );
  return NextResponse.json({ sent, failed });
}
