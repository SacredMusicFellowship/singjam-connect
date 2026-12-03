export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://singjam.org").replace(/\/$/, "");
}

export function mcpResourceUrl(): string {
  return `${siteUrl()}/mcp`;
}

export function resourceMetadataUrl(): string {
  return `${siteUrl()}/.well-known/oauth-protected-resource/mcp`;
}

// RFC 9728 protected-resource metadata: tells ChatGPT and Claude that Supabase Auth signs members in.
export function protectedResourceMetadata() {
  return {
    resource: mcpResourceUrl(),
    authorization_servers: [`${process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "")}/auth/v1`],
    bearer_methods_supported: ["header"],
    scopes_supported: ["openid", "email", "profile", "offline_access"],
    resource_name: "SingJam",
    resource_documentation: `${siteUrl()}/privacy`,
  };
}
