import { describe, expect, it } from "vitest";
import { attendeesCanInvite } from "./jamGuestInvites";

describe("attendeesCanInvite", () => {
  it("always lets people going to a community jam invite, whatever the stored setting", () => {
    expect(attendeesCanInvite({ visibility: "community", guestsCanInvite: false })).toBe(true);
    expect(attendeesCanInvite({ visibility: "community", guestsCanInvite: null })).toBe(true);
  });

  it("leaves a private jam to the host's setting", () => {
    expect(attendeesCanInvite({ visibility: "private", guestsCanInvite: true })).toBe(true);
    expect(attendeesCanInvite({ visibility: "private", guestsCanInvite: false })).toBe(false);
  });

  it("never lets attendees invite to an official event", () => {
    expect(attendeesCanInvite({ visibility: "official", guestsCanInvite: true })).toBe(false);
  });
});
