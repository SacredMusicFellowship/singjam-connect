import { describe, expect, it } from "vitest";
import { jamShareText, shareMessage } from "./shareMessage";

describe("shareMessage", () => {
  it("puts the link on its own line", () => {
    expect(shareMessage("Join my set list! Carols", "https://singjam.org/set/abc")).toBe(
      "Join my set list! Carols\nhttps://singjam.org/set/abc"
    );
  });
});

describe("jamShareText", () => {
  it("separates the name and time with a middle dot", () => {
    expect(jamShareText("Holiday Jam", "Sat, Dec 20, 8:00 PM")).toBe("Holiday Jam · Sat, Dec 20, 8:00 PM");
  });

  it("is just the name when there's no time", () => {
    expect(jamShareText("Holiday Jam", null)).toBe("Holiday Jam");
  });
});
