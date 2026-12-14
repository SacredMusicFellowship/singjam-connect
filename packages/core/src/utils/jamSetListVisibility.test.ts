import { describe, it, expect } from "vitest";
import { setSharingChoices, showsJamSetList, switchesToOpenJoin } from "./jamSetListVisibility";

const viewer = { visibility: "community", isAttending: false, canManage: false };

describe("showsJamSetList", () => {
  it("shows a public jam's set list to everyone", () => {
    expect(showsJamSetList({ ...viewer, visibility: "official" })).toBe(true);
    expect(showsJamSetList(viewer)).toBe(true);
  });

  it("keeps a private jam's set list to people going and those running it", () => {
    const priv = { ...viewer, visibility: "private" };
    expect(showsJamSetList(priv)).toBe(false);
    expect(showsJamSetList({ ...priv, isAttending: true })).toBe(true);
    expect(showsJamSetList({ ...priv, canManage: true })).toBe(true);
  });
});

describe("setSharingChoices", () => {
  it("leaves out Private for a set on a public jam", () => {
    expect(setSharingChoices("official")).toEqual(["link", "public"]);
    expect(setSharingChoices("community")).toEqual(["link", "public"]);
  });

  it("offers all three otherwise", () => {
    expect(setSharingChoices("private")).toEqual(["private", "link", "public"]);
    expect(setSharingChoices(null)).toEqual(["private", "link", "public"]);
  });
});

describe("switchesToOpenJoin", () => {
  const now = new Date("2026-12-20T02:00:00Z");
  const jam = { jamVisibility: "community", jamStartsAt: "2026-12-20T03:00:00Z", jamEndsAt: "2026-12-20T05:00:00Z", openJoinAt: null, now };

  it("is due for a public jam that hasn't ended", () => {
    expect(switchesToOpenJoin(jam)).toBe(true);
  });

  it("happens once", () => {
    expect(switchesToOpenJoin({ ...jam, openJoinAt: "2026-12-20T02:30:00Z" })).toBe(false);
  });

  it("doesn't happen for private jams or jams that are over", () => {
    expect(switchesToOpenJoin({ ...jam, jamVisibility: "private" })).toBe(false);
    expect(switchesToOpenJoin({ ...jam, now: new Date("2026-12-20T05:01:00Z") })).toBe(false);
  });

  it("gives a jam without an end time four hours", () => {
    expect(switchesToOpenJoin({ ...jam, jamEndsAt: null, now: new Date("2026-12-20T06:59:00Z") })).toBe(true);
    expect(switchesToOpenJoin({ ...jam, jamEndsAt: null, now: new Date("2026-12-20T07:01:00Z") })).toBe(false);
  });
});
