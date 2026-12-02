import { describe, it, expect } from "vitest";
import { ALL_NOTIFICATIONS_ON, notificationCategory, shouldDeliver, isNotificationCategory } from "./notificationPreferences";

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

  it("always sends changes to a jam you're going to", () => {
    const off = { jams_push: false, jams_email: false };
    expect(shouldDeliver(off, "jam_updated", "push")).toBe(true);
    expect(shouldDeliver(off, "jam_cancelled", "email")).toBe(true);
  });
});

describe("notificationCategory", () => {
  it("files each kind under its switch", () => {
    expect(notificationCategory("jam_reminder")).toBe("jams");
    expect(notificationCategory("set_collaborator_added")).toBe("sets");
    expect(notificationCategory("chart_review")).toBe("contributions");
  });
});

describe("isNotificationCategory", () => {
  it("accepts only the three categories", () => {
    expect(isNotificationCategory("sets")).toBe(true);
    expect(isNotificationCategory("tickets")).toBe(false);
    expect(isNotificationCategory(undefined)).toBe(false);
  });
});
