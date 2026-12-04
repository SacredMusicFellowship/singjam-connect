import type { SupabaseClient } from "@supabase/supabase-js";
import { resend, FROM_ADDRESS } from "@/lib/resend";
import { jamWaitlistPromotedHtml } from "@/emails/jam-waitlist-promoted";
import { rsvpToJam, RSVP_JAM_COLUMNS } from "@/lib/jamRsvp";
import { jamPath } from "@singjam/core";
import { createNotification } from "@/lib/notifications";

// A member joining or leaving a jam, or answering an invite. Shared by the jam API routes
// (web and native) and the connector, so every way in sends the same emails and notifications.

export type JamAnswerError = { error: string; httpStatus: number };

export async function joinJam(admin: SupabaseClient, jamId: string, userId: string): Promise<{ status: "attending" | "waitlist"; waitlistPosition: number | null } | JamAnswerError> {
  const { data: jam } = await admin.from("jams").select(RSVP_JAM_COLUMNS).eq("id", jamId).single();
  if (!jam) return { error: "Jam not found", httpStatus: 404 };
  if (jam.visibility === "official") return { error: "Official events use external ticketing", httpStatus: 400 };

  const { status, waitlistPosition } = await rsvpToJam(admin, jam, userId);

  // RSVPing is an answer to their invite, so it leaves the host's pending list.
  await admin
    .from("jam_invites")
    .update({ status: "accepted" })
    .eq("jam_id", jamId)
    .eq("invited_user_id", userId)
    .eq("status", "pending");

  return { status, waitlistPosition };
}

export async function leaveJam(admin: SupabaseClient, jamId: string, userId: string): Promise<{ ok: true } | JamAnswerError> {
  const { data: rsvp } = await admin
    .from("jam_rsvps")
    .select("id, status")
    .eq("jam_id", jamId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!rsvp) return { error: "RSVP not found", httpStatus: 404 };

  await admin.from("jam_rsvps").update({ status: "cancelled", waitlist_position: null }).eq("id", rsvp.id);
  await admin.from("jam_cohosts").delete().eq("jam_id", jamId).eq("user_id", userId);

  if (rsvp.status === "attending" || rsvp.status === "waitlist") {
    const [{ data: jam }, { data: profile }] = await Promise.all([
      admin.from("jams").select("name, host_user_id").eq("id", jamId).single(),
      admin.from("profiles").select("display_name, username").eq("id", userId).maybeSingle(),
    ]);
    if (jam?.host_user_id && jam.host_user_id !== userId) {
      const name = (profile as any)?.display_name ?? (profile as any)?.username ?? "Someone";
      await createNotification({
        userId: jam.host_user_id,
        type: "jam_rsvp_cancelled",
        title: `${name} can't make it to ${jam.name ?? "your jam"}`,
        body: rsvp.status === "waitlist" ? "They've left the waitlist." : undefined,
        link: `/jam/${jamId}`,
        email: true,
      });
    }
  }

  // Promote first waitlist person if a confirmed spot opened up
  if (rsvp.status === "attending") {
    const { data: next } = await admin
      .from("jam_rsvps")
      .select("id, user_id")
      .eq("jam_id", jamId)
      .eq("status", "waitlist")
      .order("waitlist_position", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (next) {
      await admin.from("jam_rsvps").update({ status: "attending", waitlist_position: null }).eq("id", next.id);

      // Get their email and name for notification
      const [{ data: profile }, { data: authData }, { data: jam }] = await Promise.all([
        admin.from("profiles").select("display_name, username").eq("id", next.user_id).single(),
        admin.auth.admin.getUserById(next.user_id),
        admin.from("jams").select("name, short_code, starts_at, timezone").eq("id", jamId).single(),
      ]);

      const email = authData.user?.email;
      if (email) {
        await resend.emails.send({
          from: FROM_ADDRESS,
          to: email,
          subject: `You're in! A spot opened up at ${jam?.name ?? "the jam"}`,
          html: jamWaitlistPromotedHtml({
            name: (profile as any)?.display_name ?? (profile as any)?.username,
            jamName: jam?.name,
            jamUrl: `https://singjam.org${jamPath({ id: jamId, short_code: (jam as any)?.short_code })}`,
            startsAt: jam?.starts_at,
            timezone: (jam as any)?.timezone,
          }),
        });
      }
      await createNotification({
        userId: next.user_id,
        type: "jam_waitlist_promoted",
        title: `You're in! A spot opened up at ${jam?.name ?? "the jam"}`,
        link: `/jam/${jamId}`,
      });
    }
  }

  return { ok: true };
}

export async function answerJamInvite(
  admin: SupabaseClient,
  jamId: string,
  userId: string,
  response: "accepted" | "declined",
): Promise<{ ok: true; rsvpStatus: "attending" | "waitlist" | null } | JamAnswerError> {
  const { data: invite } = await admin
    .from("jam_invites")
    .select("id, status, invited_by")
    .eq("jam_id", jamId)
    .eq("invited_user_id", userId)
    .maybeSingle();

  if (!invite) return { error: "Invite not found", httpStatus: 404 };

  // Answering the same way twice changes nothing, so it tells nobody anything.
  // Conditional so two overlapping answers can't both count as the change.
  const { data: changed } = await admin
    .from("jam_invites")
    .update({ status: response })
    .eq("id", invite.id)
    .neq("status", response)
    .select("id");
  const alreadyAnswered = !changed?.length;
  let rsvpStatus: "attending" | "waitlist" | null = null;

  if (response === "accepted") {
    const { data: jam } = await admin.from("jams").select(RSVP_JAM_COLUMNS).eq("id", jamId).single();
    if (jam?.host_user_id === userId) {
      return { error: "You can't RSVP to your own jam", httpStatus: 400 };
    }
    if (!jam) return { error: "Jam not found", httpStatus: 404 };

    // Tells the host, and sends the confirmation email, only on a real change.
    ({ status: rsvpStatus } = await rsvpToJam(admin, jam, userId));

    // The host already heard through the RSVP, so only a separate inviter is told here.
    if (!alreadyAnswered && invite.invited_by && invite.invited_by !== jam.host_user_id) {
      const { data: profile } = await admin.from("profiles").select("display_name, username").eq("id", userId).single();
      const accepterName = (profile as any)?.display_name ?? (profile as any)?.username ?? "Someone";
      await createNotification({
        userId: invite.invited_by,
        type: "invite_accepted",
        title: `${accepterName} accepted your invite to ${jam.name ?? "your jam"}`,
        link: `/jam/${jamId}`,
        email: true,
      });
    }
  }

  if (response === "declined" && !alreadyAnswered && invite.invited_by) {
    const [{ data: profile }, { data: jam }] = await Promise.all([
      admin.from("profiles").select("display_name, username").eq("id", userId).single(),
      admin.from("jams").select("name").eq("id", jamId).single(),
    ]);
    const declinerName = (profile as any)?.display_name ?? (profile as any)?.username ?? "Someone";
    await createNotification({
      userId: invite.invited_by,
      type: "invite_declined",
      title: `${declinerName} declined your invite to ${(jam as any)?.name ?? "your jam"}`,
      link: `/jam/${jamId}`,
      email: true,
    });
  }

  return { ok: true, rsvpStatus };
}
