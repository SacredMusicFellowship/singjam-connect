import { describe, expect, it } from "vitest";
import { memberFullName } from "./memberName";

describe("memberFullName", () => {
  it("joins first and last name", () => {
    expect(memberFullName({ display_name: "Sarah", last_name: "Lin", username: "slin" })).toBe("Sarah Lin");
  });

  it("uses the first name alone when there's no last name", () => {
    expect(memberFullName({ display_name: "Sarah", last_name: null, username: "slin" })).toBe("Sarah");
  });

  it("falls back to the username, then null", () => {
    expect(memberFullName({ display_name: null, last_name: null, username: "slin" })).toBe("slin");
    expect(memberFullName(null)).toBeNull();
  });
});
