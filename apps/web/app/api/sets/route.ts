import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveApiClient } from "@/lib/supabase/apiUser";
import { fetchAllRows, memberFullName } from "@singjam/core";
import { createSet } from "@/lib/setCreate";

const PUBLIC_PAGE = 20;
const PUBLIC_SET_FIELDS = "id, short_code, name, description, created_at, owner_user_id, profiles(display_name, last_name, username)";

function toPublicSet(s: any) {
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    ownerUserId: s.owner_user_id,
    ownerName: memberFullName(s.profiles),
    ownerUsername: s.profiles?.username ?? null,
  };
}

const CURSOR = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

function parseCursor(value: string) {
  const [, createdAt, id] = CURSOR.exec(value) ?? [];
  return createdAt && !Number.isNaN(Date.parse(createdAt)) ? { createdAt, id } : null;
}

// Public sets newest first, id breaking ties. `after` is the cursor of the last row already loaded,
// so a set deleted or made private between two pages can't make the next page skip one. App builds
// from before the cursor send `offset`, which counts rows of this query, not sets shown.
// An owner can give a set any created_at, or none, so a date no cursor can hold is left out.
async function fetchPublicSets(
  supabase: Awaited<ReturnType<typeof resolveApiClient>>["db"],
  userId: string | null,
  page: { offset: number } | { after: { createdAt: string; id: string } } | "all",
) {
  const query = (from: number, to: number) => {
    let q = supabase.from("sets").select(PUBLIC_SET_FIELDS).eq("link_sharing", "public").lt("created_at", "9999-01-01");
    if (userId) q = q.neq("owner_user_id", userId);
    if (page !== "all" && "after" in page) {
      const { createdAt, id } = page.after;
      q = q.or(`created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`);
    }
    return q.order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to);
  };
  if (page === "all") {
    const rows = await fetchAllRows<any>(query);
    return { rows, hasMore: false, nextOffset: rows.length, nextCursor: null };
  }
  const offset = "offset" in page ? page.offset : 0;
  const { data, error } = await query(offset, offset + PUBLIC_PAGE);
  if (error) throw error;
  const rows = ((data ?? []) as any[]).slice(0, PUBLIC_PAGE);
  const last = rows.at(-1);
  return {
    rows,
    hasMore: (data ?? []).length > PUBLIC_PAGE,
    nextOffset: "offset" in page ? offset + PUBLIC_PAGE : undefined,
    nextCursor: last ? `${last.created_at}_${last.id}` : null,
  };
}

function collaboratingSets(supabase: Awaited<ReturnType<typeof resolveApiClient>>["db"], userId: string) {
  return fetchAllRows<any>((from, to) =>
    supabase
      .from("set_collaborators")
      .select("set_id, role, sets(id, short_code, name, description, created_at, owner_user_id, jam_id, link_sharing, jam:jams(name), profiles!owner_user_id(display_name, last_name, username))")
      .eq("user_id", userId)
      .eq("status", "accepted")
      .order("set_id")
      .order("id")
      .range(from, to)
  );
}

export async function GET(req: Request) {
  const { db: supabase, user } = await resolveApiClient(req);
  const params = new URL(req.url).searchParams;
  const publicParam = params.get("public");

  // ?public=more&after=CURSOR (or &offset=N) and ?public=all return public sets only, for "Load
  // more" and for searching or sorting by name across every public set.
  if (publicParam === "more" || publicParam === "all") {
    const offset = Math.max(0, Number(params.get("offset")) || 0);
    const after = params.get("after");
    const cursor = after ? parseCursor(after) : null;
    if (after && !cursor) return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
    const position = cursor ? { after: cursor } : { offset };
    const [page, collab] = await Promise.all([
      fetchPublicSets(supabase, user?.id ?? null, publicParam === "all" ? "all" : position),
      user ? collaboratingSets(supabase, user.id) : Promise.resolve([]),
    ]);
    const collabIds = new Set((collab as any[]).map((r) => r.set_id));
    return NextResponse.json({
      public: page.rows.filter((s) => !collabIds.has(s.id)).map(toPublicSet),
      publicHasMore: page.hasMore,
      publicNextOffset: page.nextOffset,
      publicNextCursor: page.nextCursor,
    });
  }

  if (!user) {
    const page = await fetchPublicSets(supabase, null, { offset: 0 });
    return NextResponse.json({
      owned: [],
      collaborating: [],
      public: page.rows.map(toPublicSet),
      publicHasMore: page.hasMore,
      publicNextOffset: page.nextOffset,
      publicNextCursor: page.nextCursor,
      authenticated: false,
    });
  }

  const [ownedRows, collabRows, publicPage] = await Promise.all([
    fetchAllRows<any>((from, to) =>
      supabase
        .from("sets")
        .select("id, short_code, name, description, created_at, owner_user_id, jam_id, link_sharing, jam:jams(name)")
        .eq("owner_user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to)
    ),
    collaboratingSets(supabase, user.id),
    fetchPublicSets(supabase, user.id, { offset: 0 }),
  ]);

  const owned = ownedRows.map(({ jam, ...s }) => ({ ...s, jam_name: jam?.name ?? null }));
  const ownedIds = new Set(owned.map((s: any) => s.id));
  // `role` rides along so callers can tell a set the user may only read from one
  // they may add songs to. Viewers still appear here — they can open the set.
  const collaborating = (collabRows as any[])
    .map((r) => (r.sets ? { ...r.sets, role: r.role } : null))
    .filter(Boolean)
    .filter((s: any) => s.owner_user_id !== user.id && !ownedIds.has(s.id))
    .map((s: any) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      created_at: s.created_at,
      owner_user_id: s.owner_user_id,
      link_sharing: s.link_sharing,
      jam_id: s.jam_id,
      jam_name: s.jam?.name ?? null,
      role: s.role,
      ownerUserId: s.owner_user_id,
      ownerName: memberFullName(s.profiles),
      ownerUsername: s.profiles?.username ?? null,
    }))
    .sort((a: any, b: any) => (b.created_at ?? "").localeCompare(a.created_at ?? "") || b.id.localeCompare(a.id));

  const collabSetIds = new Set((collabRows as any[]).map((r) => r.set_id));
  const publicSets = publicPage.rows.filter((s) => !collabSetIds.has(s.id) && !ownedIds.has(s.id)).map(toPublicSet);

  return NextResponse.json({
    owned,
    collaborating,
    public: publicSets,
    publicHasMore: publicPage.hasMore,
    publicNextOffset: publicPage.nextOffset,
    publicNextCursor: publicPage.nextCursor,
    authenticated: true,
  });
}

export async function POST(req: Request) {
  const { user } = await resolveApiClient(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, description, jamId } = await req.json();
  const result = await createSet(supabaseAdmin(), user.id, { name, description, jamId });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.httpStatus });
  return NextResponse.json(result);
}
