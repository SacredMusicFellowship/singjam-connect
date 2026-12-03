import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveApiClient } from "@/lib/supabase/apiUser";
import { fetchAllRows } from "@singjam/core";

const PUBLIC_PAGE = 20;
const PUBLIC_SET_FIELDS = "id, short_code, name, description, owner_user_id, profiles(display_name, last_name, username)";

function toPublicSet(s: any) {
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    ownerUserId: s.owner_user_id,
    ownerName: [s.profiles?.display_name, s.profiles?.last_name].filter(Boolean).join(" ") || s.profiles?.username || null,
    ownerUsername: s.profiles?.username ?? null,
  };
}

// Public sets newest first, id breaking ties so pages never overlap or skip. `offset` counts
// rows of this query, not sets shown, since the caller drops sets it already lists elsewhere.
async function fetchPublicSets(
  supabase: Awaited<ReturnType<typeof resolveApiClient>>["db"],
  userId: string | null,
  page: { offset: number } | "all",
) {
  const query = (from: number, to: number) => {
    let q = supabase.from("sets").select(PUBLIC_SET_FIELDS).eq("link_sharing", "public");
    if (userId) q = q.neq("owner_user_id", userId);
    return q.order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to);
  };
  if (page === "all") {
    const rows = await fetchAllRows<any>(query);
    return { rows, hasMore: false, nextOffset: rows.length };
  }
  const { data, error } = await query(page.offset, page.offset + PUBLIC_PAGE);
  if (error) throw error;
  const rows = (data ?? []) as any[];
  return { rows: rows.slice(0, PUBLIC_PAGE), hasMore: rows.length > PUBLIC_PAGE, nextOffset: page.offset + PUBLIC_PAGE };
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

  // ?public=more&offset=N and ?public=all return public sets only, for "Load more" and for
  // searching or sorting by name across every public set.
  if (publicParam === "more" || publicParam === "all") {
    const offset = Math.max(0, Number(params.get("offset")) || 0);
    const [page, collab] = await Promise.all([
      fetchPublicSets(supabase, user?.id ?? null, publicParam === "all" ? "all" : { offset }),
      user ? collaboratingSets(supabase, user.id) : Promise.resolve([]),
    ]);
    const collabIds = new Set((collab as any[]).map((r) => r.set_id));
    return NextResponse.json({
      public: page.rows.filter((s) => !collabIds.has(s.id)).map(toPublicSet),
      publicHasMore: page.hasMore,
      publicNextOffset: page.nextOffset,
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
      ownerName: [s.profiles?.display_name, s.profiles?.last_name].filter(Boolean).join(" ") || s.profiles?.username || null,
      ownerUsername: s.profiles?.username ?? null,
    }))
    .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));

  const collabSetIds = new Set((collabRows as any[]).map((r) => r.set_id));
  const publicSets = publicPage.rows.filter((s) => !collabSetIds.has(s.id) && !ownedIds.has(s.id)).map(toPublicSet);

  return NextResponse.json({
    owned,
    collaborating,
    public: publicSets,
    publicHasMore: publicPage.hasMore,
    publicNextOffset: publicPage.nextOffset,
    authenticated: true,
  });
}

export async function POST(req: Request) {
  const { db: supabase, user } = await resolveApiClient(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, description, jamId } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const { data, error } = await supabase
    .from("sets")
    .insert({ name: name.trim(), description: description?.trim() || null, owner_user_id: user.id, jam_id: jamId ?? null })
    .select("id, short_code")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const setId = (data as any).id;

  if (jamId) {
    const admin = supabaseAdmin();
    const [jamRes, rsvpRes] = await Promise.all([
      admin.from("jams").select("host_user_id").eq("id", jamId).single(),
      admin.from("jam_rsvps").select("user_id").eq("jam_id", jamId).eq("status", "attending"),
    ]);

    const attendeeIds = new Set<string>(((rsvpRes.data ?? []) as any[]).map((r: any) => r.user_id));
    if ((jamRes.data as any)?.host_user_id) attendeeIds.add((jamRes.data as any).host_user_id);
    attendeeIds.delete(user.id);

    if (attendeeIds.size > 0) {
      await admin.from("set_collaborators").insert(
        [...attendeeIds].map((uid) => ({
          set_id: setId,
          user_id: uid,
          invited_by: user.id,
          status: "accepted",
        }))
      );
    }
  }

  return NextResponse.json({ id: setId, short_code: (data as any).short_code });
}
