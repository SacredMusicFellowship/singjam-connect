// The connector is switched on by MCP_ALLOWED_USERS: unset means off (/mcp doesn't exist),
// "everyone" means on for all members, otherwise a comma-separated list of member ids.
export type ConnectorAccess = "off" | "everyone" | Set<string>;

export function connectorAccess(value = process.env.MCP_ALLOWED_USERS): ConnectorAccess {
  const v = value?.trim();
  if (!v) return "off";
  if (v === "everyone") return "everyone";
  return new Set(v.split(",").map((id) => id.trim()).filter(Boolean));
}

export function mayUseConnector(access: ConnectorAccess, userId: string): boolean {
  if (access === "off") return false;
  return access === "everyone" || access.has(userId);
}
