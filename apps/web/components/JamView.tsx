"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import JamCard, { JamMap, JamPoster, JamSplit, type JamCardData } from "@/components/JamCard";
import JamRsvpButton from "@/components/JamRsvpButton";
import JamInvitePanel, { type NewInviteEntry } from "@/components/JamInvitePanel";
import JamInviteResponse from "@/components/JamInviteResponse";
import JamInviteList from "@/components/JamInviteList";
import JamHostActions from "@/components/JamHostActions";
import JamAttendeeList, { JamAttendeeSummary } from "@/components/JamAttendeeList";
import JamSetList from "@/components/JamSetList";
import TicketPurchasePanel from "@/components/TicketPurchasePanel";
import JamLeaderManager from "@/components/JamLeaderManager";
import LeaderSpotControls from "@/components/LeaderSpotControls";
import ShareJamButton from "@/components/ShareJamButton";
import type { ManagedJamLeader, PublicJamLeader } from "@/lib/jamLeaders";
import { isPublicJam, jamPath, showsJamSetList, ticketedEventAttendance, type JamLeadRole } from "@singjam/core";

export type InviteEntry = {
  id: string;
  invited_user_id: string | null;
  invitee_email: string | null;
  status: string;
  display_name?: string | null;
  last_name?: string | null;
  username?: string | null;
};

export type JamViewData = {
  jam: {
    name: string | null;
    capacity: number | null;
    host_user_id: string;
  };
  jamCardData: JamCardData;
  /** The jam's short code, for links back to this page (migration 169). */
  shortCode?: string | null;
  userId: string | null;
  rsvpStatus: "attending" | "waitlist" | "cancelled" | null;
  waitlistPosition: number | null;
  attendingCount: number;
  /** Who counts against capacity: the attending RSVPs plus the host's own seat. */
  seatsTaken: number;
  /** Who "Message attendees" reaches: attending RSVPs other than the viewer, plus guest buyers. */
  messageRecipientCount: number;
  /** Ticket buyers without an account; only computed for those who can manage. */
  guestBuyerCount: number;
  pendingInvite: boolean;
  isOfficial: boolean;
  /** Whether the event has ticket tiers at all — decides where the map goes. */
  hasTicketTiers: boolean;
  isHost: boolean;
  isCoHost: boolean;
  hasFullAccess: boolean;
  canManage: boolean;
  /** Edit, copy and cancel — narrower than canManage, which co-hosts also get. */
  canEdit: boolean;
  showRsvp: boolean;
  canInvite: boolean;
  invitesEnabled: boolean;
  inviteList: InviteEntry[];
  alreadyInvitedIds: string[];
  /** Music leaders listed publicly, marked in Who's going (official events only). */
  leaders: PublicJamLeader[];
  /** Set when the viewer is one of this event's leaders or Community Weavers. */
  myLeader: { userId: string; role: JamLeadRole; token: string; hasLeaderTicket: boolean } | null;
  /** The full leader list with emails, for whoever can manage the event. */
  managedLeaders: ManagedJamLeader[] | null;
};

export default function JamView({
  jamId,
  inviteToken,
  data,
}: {
  jamId: string;
  inviteToken?: string;
  data: JamViewData;
}) {
  const {
    jam,
    jamCardData,
    shortCode,
    userId,
    waitlistPosition,
    attendingCount,
    seatsTaken,
    messageRecipientCount,
    pendingInvite,
    isOfficial,
    hasTicketTiers,
    isHost,
    isCoHost,
    canManage,
    canEdit,
    showRsvp,
    canInvite,
    invitesEnabled,
    alreadyInvitedIds,
    leaders,
    myLeader,
    managedLeaders,
  } = data;

  // An official event with no on-site tiers sells through an external link, so
  // its attendance is recorded over there and this list can never fill. Worse
  // than useless: the empty state reads "No one yet — be the first", inviting
  // an RSVP that official events don't offer in the first place.
  //
  // Gated on tiers rather than on tickets_url, because those two are not
  // mutually exclusive in practice however much the copy elsewhere assumes it:
  // the 2026-07-26 event carries both. Such an event does sell here, so its
  // host still needs the door list, and keying off tickets_url would take it
  // away. Also gated on the count, so a stray row stays visible — an event
  // converted from a community jam would have real attendees on it.
  const attendanceLandsHere = !isOfficial || hasTicketTiers;
  const showAttendees = attendanceLandsHere || attendingCount > 0;

  const showTicketPanel = isOfficial && hasTicketTiers;

  // Either route to a ticket counts: on our own tiers or off to someone else's
  // checkout, you still don't have one yet. Buying holds back nothing but "Add
  // to calendar", so once you're attending — a ticket bought, or added as a
  // leader — you get it back.
  const { sellsTickets, goingOnTicket } = ticketedEventAttendance({
    hasTicketTiers,
    ticketsUrl: jamCardData.tickets_url,
    rsvpStatus: data.rsvpStatus,
    isLeader: !!myLeader,
  });

  // Passed as undefined rather than an empty fragment when there is nothing to
  // put in it: JamCard tests this to decide whether to render the actions row
  // at all, and a fragment is truthy even when it renders nothing — which would
  // leave an empty row and its gap behind on a ticketed event, where the
  // calendar button was the row's only occupant.
  // A ticket holder or leader gets the same "You're going" as an RSVP. A ticket
  // isn't given back from here, so there's no Cancel; a leader gets "Can't make
  // it?" instead, which steps them down.
  // Anyone can share a public jam's page. A private jam is shared as an invite
  // link, so only by those who can invite.
  const isPublic = isPublicJam(jamCardData.visibility);
  const canShare = isPublic || (canInvite && invitesEnabled);
  const hasActions = showRsvp || (!userId && !isOfficial) || goingOnTicket || canShare;

  const router = useRouter();
  const [attendeesVersion, setAttendeesVersion] = useState(0);
  const [rsvpStatus, setRsvpStatus] = useState(data.rsvpStatus);
  const [hasFullAccess, setHasFullAccess] = useState(data.hasFullAccess);
  const [inviteList, setInviteList] = useState(data.inviteList);

  const inviteResponse =
    pendingInvite && rsvpStatus !== "attending" && !isHost ? <JamInviteResponse jamId={jamId} /> : null;

  // The set list sits in the left column, under who's going.
  const setList = hasFullAccess ? <JamSetList jamId={jamId} jamName={jam.name} canManage={canManage} /> : null;

  const card = (
    <JamCard
      jam={jamCardData}
      sellsTickets={sellsTickets && !goingOnTicket}
      // Official events sell tickets instead of taking RSVPs — showRsvp is
      // false for them. The map is rendered last on the page for every jam
      // type, below.
      ticketPanel={
        showTicketPanel ? (
          <TicketPurchasePanel
            jamId={jamId}
            eventPath={jamPath({ id: jamId, short_code: shortCode })}
            isSignedIn={!!userId}
            timezone={jamCardData.timezone}
          />
        ) : undefined
      }
      showMap={false}
      actions={
        hasActions ? (
        <>
          {showRsvp && (
            <JamRsvpButton
              jamId={jamId}
              initialStatus={rsvpStatus}
              initialWaitlistPosition={waitlistPosition}
              attendingCount={seatsTaken}
              capacity={jam.capacity}
              onStatusChange={(newStatus) => {
                setRsvpStatus(newStatus);
                setHasFullAccess(showsJamSetList({ visibility: jamCardData.visibility, isAttending: newStatus === "attending", canManage }));
                // The full address only comes from the server once you're attending.
                router.refresh();
              }}
            />
          )}
          {(goingOnTicket || myLeader) && (
            // Its own line above the buttons, like an answered RSVP.
            <div className="flex basis-full order-first flex-wrap items-center gap-3">
              {goingOnTicket && (
                <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
                  ✓ You&apos;re going
                </span>
              )}
              {myLeader && (
                <LeaderSpotControls
                  token={myLeader.token}
                  role={myLeader.role}
                  hasLeaderTicket={myLeader.hasLeaderTicket}
                  onWithdrawn={() => router.refresh()}
                />
              )}
            </div>
          )}
          {!userId && !isOfficial && (
            <div className="basis-full order-first">
              <Link
                href={`/auth?next=${jamPath({ id: jamId, short_code: shortCode })}${inviteToken ? `&invite=${inviteToken}` : ""}`}
                className="inline-block rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-400 transition-colors"
              >
                Sign in to RSVP
              </Link>
            </div>
          )}
          {canShare && (
            <ShareJamButton
              path={jamPath({ id: jamId, short_code: shortCode })}
              name={jam.name ?? (isOfficial ? "SingJam event" : "Community jam")}
              startsAt={jamCardData.starts_at}
              timezone={jamCardData.timezone ?? null}
              inviteJamId={isPublic ? undefined : jamId}
            />
          )}
        </>
        ) : undefined
      }
    />
  );


  // Official events that sell here show who's going too. Ticket buyers get an
  // attending RSVP from the Stripe webhook, so the list is populated the same
  // way — guests without an account are the one gap, which is what the sign-up
  // nudge on the completion page is for. See showAttendees above for why an
  // externally-ticketed event gets no list at all.
  const attendees = showAttendees ? (
    <JamAttendeeList
      jamId={jamId}
      hostId={isOfficial ? null : jam.host_user_id}
      canAppointCohosts={isHost && !isOfficial}
      leaderIds={leaders.filter((l) => l.role === "leader").map((l) => l.user_id).filter((id): id is string => !!id)}
      weaverIds={leaders.filter((l) => l.role === "weaver").map((l) => l.user_id).filter((id): id is string => !!id)}
      myLeader={myLeader}
      version={attendeesVersion}
    />
  ) : null;

  const hostTools = (
    <>
      {canInvite && invitesEnabled && (
        <JamInvitePanel
          jamId={jamId}
          alreadyInvitedIds={alreadyInvitedIds}
          onInvited={(entry: NewInviteEntry) => {
            setInviteList((prev) => [...prev, { id: crypto.randomUUID(), status: "pending", ...entry }]);
          }}
        />
      )}
      {canManage && <JamInviteList jamId={jamId} invites={inviteList} />}
      {managedLeaders &&
        (["leader", "weaver"] as const).map((role) => (
          <JamLeaderManager
            key={role}
            jamId={jamId}
            role={role}
            initialLeaders={managedLeaders}
            onChange={() => {
              setAttendeesVersion((v) => v + 1);
              router.refresh();
            }}
          />
        ))}
      {canManage && <JamHostActions jamId={jamId} canEdit={canEdit} isOfficial={isOfficial} attendingCount={messageRecipientCount} pendingInviteCount={inviteList.filter((inv) => inv.status === "pending").length} />}
    </>
  );

  // Two columns from sm up, after Luma: the image (or a date tile) and a
  // compact who's going on the left; title, date and place, tickets and
  // description on the right. Everything after that runs full width below
  // both. The summary is desktop-only, since on a phone the full list is a
  // scroll away. A ticketed event puts the host's admin tools last, under the
  // map.
  return (
    <div className="space-y-4">
      {inviteResponse}
      <JamSplit
        aside={
          <>
            <JamPoster jam={jamCardData} />
            {showAttendees && (
              <div className="hidden sm:block">
                <JamAttendeeSummary jamId={jamId} hostId={isOfficial ? null : jam.host_user_id} version={attendeesVersion} />
              </div>
            )}
          </>
        }
        asideBelow={setList}
      >
        {card}
      </JamSplit>
      {attendees}
      {showTicketPanel ? (
        <>
          <JamMap jam={jamCardData} />
          {hostTools}
        </>
      ) : (
        <>
          {hostTools}
          <JamMap jam={jamCardData} />
        </>
      )}
    </div>
  );
}
