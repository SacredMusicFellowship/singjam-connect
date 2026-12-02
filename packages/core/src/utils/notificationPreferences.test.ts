import { describe, it, expect } from "vitest";
import { ALL_NOTIFICATIONS_ON, NOTIFICATION_CATEGORIES, NOTIFICATION_PREFERENCE_COLUMNS, notificationCategory, shouldDeliver, isNotificationCategory } from "./notificationPreferences";

describe("shouldDeliver", () => {
  it("sends everything when the member has saved nothing", () => {
    expect(shouldDeliver(null, "jam_invite", "push")).toBe(true);
    expect(shouldDeliver(undefined, "chart_review", "email")).toBe(true);
    expect(shouldDeliver(ALL_NOTIFICATIONS_ON, "set_access_request", "email")).toBe(true);
  });

  it("stops only the switched-off channel of that category", () => {
    const prefs = { ...ALL_NOTIFICATIONS_ON, jams_email: false };
    expect(shouldDeliver(prefs, "jam_message", "email")).toBe(false);
    expect(shouldDeliver(prefs, "jam_message", "push")).toBe(true);
    expect(shouldDeliver(prefs, "set_access_granted", "email")).toBe(true);
  });

  it("lets a host switch off RSVP pushes and keep their invites", () => {
    const prefs = { ...ALL_NOTIFICATIONS_ON, hosting_push: false };
    expect(shouldDeliver(prefs, "jam_rsvp", "push")).toBe(false);
    expect(shouldDeliver(prefs, "jam_invite", "push")).toBe(true);
    expect(shouldDeliver(prefs, "jam_reminder", "push")).toBe(true);
  });

  it("always sends changes to a jam you're going to", () => {
    const off = { jams_push: false, jams_email: false };
    expect(shouldDeliver(off, "jam_updated", "push")).toBe(true);
    expect(shouldDeliver(off, "jam_cancelled", "email")).toBe(true);
  });

  it("always tells you a seat opened up or you were taken off as a leader", () => {
    const off = { jams_push: false, jams_email: false, hosting_push: false, hosting_email: false };
    expect(shouldDeliver(off, "jam_waitlist_promoted", "push")).toBe(true);
    expect(shouldDeliver(off, "jam_leader_removed", "email")).toBe(true);
  });
});

describe("notificationCategory", () => {
  it("files each kind under its switch", () => {
    expect(notificationCategory("jam_reminder")).toBe("jams");
    expect(notificationCategory("jam_rsvp")).toBe("hosting");
    expect(notificationCategory("invite_declined")).toBe("hosting");
    expect(notificationCategory("jam_rsvp_cancelled")).toBe("hosting");
    expect(notificationCategory("set_collaborator_added")).toBe("sets");
    expect(notificationCategory("chart_review")).toBe("contributions");
  });
});

describe("isNotificationCategory", () => {
  it("accepts only the four categories", () => {
    expect(isNotificationCategory("hosting")).toBe(true);
    expect(isNotificationCategory("sets")).toBe(true);
    expect(isNotificationCategory("tickets")).toBe(false);
    expect(isNotificationCategory(undefined)).toBe(false);
  });
});

describe("NOTIFICATION_PREFERENCE_COLUMNS", () => {
  it("names every switch, in category order", () => {
    const expected = NOTIFICATION_CATEGORIES.flatMap((c) => [`${c}_push`, `${c}_email`]);
    expect(NOTIFICATION_PREFERENCE_COLUMNS.split(", ")).toEqual(expected);
    expect(Object.keys(ALL_NOTIFICATIONS_ON).sort()).toEqual([...expected].sort());
  });
});
