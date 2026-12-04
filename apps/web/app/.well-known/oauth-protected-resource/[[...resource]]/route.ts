import { NextResponse } from "next/server";
import { connectorAccess } from "@/lib/mcp/access";
import { protectedResourceMetadata } from "@/lib/mcp/metadata";

export const dynamic = "force-dynamic";

export function GET() {
  if (connectorAccess() === "off") return new NextResponse(null, { status: 404 });
  return NextResponse.json(protectedResourceMetadata(), { headers: { "Access-Control-Allow-Origin": "*" } });
}
