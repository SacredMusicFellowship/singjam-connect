import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { NextResponse } from "next/server";
import { connectorAccess, mayUseConnector } from "@/lib/mcp/access";
import { resourceMetadataUrl, siteUrl } from "@/lib/mcp/metadata";
import { buildMcpServer } from "@/lib/mcp/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { connectorBearer, supabaseFromBearer } from "@/lib/supabase/bearer";

export const dynamic = "force-dynamic";

function signInFirst() {
  return NextResponse.json(
    { error: "invalid_token", error_description: "Sign in to SingJam to use this connector." },
    { status: 401, headers: { "WWW-Authenticate": `Bearer resource_metadata="${resourceMetadataUrl()}"` } },
  );
}

async function handle(req: Request) {
  const access = connectorAccess();
  if (access === "off") return new NextResponse(null, { status: 404 });

  const token = connectorBearer(req);
  if (!token) return signInFirst();
  const db = supabaseFromBearer(token);
  const { data } = await db.auth.getUser();
  if (!data.user) return signInFirst();
  if (!mayUseConnector(access, data.user.id)) {
    return NextResponse.json({ error: "forbidden", error_description: "The SingJam connector isn't available on your account yet." }, { status: 403 });
  }

  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await buildMcpServer(db, supabaseAdmin(), data.user.id, siteUrl()).connect(transport);
  return transport.handleRequest(req);
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
