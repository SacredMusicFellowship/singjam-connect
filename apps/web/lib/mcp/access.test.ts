import { describe, expect, it } from "vitest";
import { connectorAccess, mayUseConnector } from "./access";

describe("connector access switch", () => {
  it("is off when MCP_ALLOWED_USERS is unset or blank", () => {
    expect(connectorAccess(undefined)).toBe("off");
    expect(connectorAccess("  ")).toBe("off");
    expect(mayUseConnector(connectorAccess(undefined), "u1")).toBe(false);
  });

  it("lets only the listed members in", () => {
    const access = connectorAccess("u1, u2");
    expect(mayUseConnector(access, "u1")).toBe(true);
    expect(mayUseConnector(access, "u2")).toBe(true);
    expect(mayUseConnector(access, "u3")).toBe(false);
  });

  it("lets every member in with \"everyone\"", () => {
    expect(mayUseConnector(connectorAccess("everyone"), "anyone")).toBe(true);
  });
});
