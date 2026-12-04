import type { SupabaseClient } from "@supabase/supabase-js";
import { canManageJam } from "@/lib/jamAuthz";

export type SetCreateError = { error: string; httpStatus: number };

// A new set, optionally as a jam's set list. Shared by POST /api/sets and the connector.
// A jam's set list can only be made by someone who may run the jam, as on the jam page;
// everyone going (and the host) join it as collaborators.
export async function createSet(
  admin: SupabaseClient,
  userId: string,
  input: { name: string; description?: string | null; jamId?: string | null },
): Promise<{ id: string; short_code: string } | SetCreateError> {
  const name = input.name?.trim();
  if (!name) return { error: "Name is required", httpStatus: 400 };
  const jamId = input.jamId ?? null;
  if (jamId && !(await canManageJam(admin, jamId, userId))) {
    return { error: "Only someone running this jam can make its set list", httpStatus: 403 };
  }

  const { data, error } = await admin
    .from("sets")
    .insert({ name, description: input.description?.trim() || null, owner_user_id: userId, jam_id: jamId })
    .select("id, short_code")
    .single();
  if (error?.code === "23505") return { error: "This jam already has a set list", httpStatus: 409 };
  if (error) return { error: error.message, httpStatus: 500 };

  if (jamId) {
    const [jamRes, rsvpRes] = await Promise.all([
      admin.from("jams").select("host_user_id").eq("id", jamId).single(),
      admin.from("jam_rsvps").select("user_id").eq("jam_id", jamId).eq("status", "attending"),
    ]);
    const attendeeIds = new Set<string>(((rsvpRes.data ?? []) as { user_id: string }[]).map((r) => r.user_id));
    if (jamRes.data?.host_user_id) attendeeIds.add(jamRes.data.host_user_id);
    attendeeIds.delete(userId);
    if (attendeeIds.size > 0) {
      await admin.from("set_collaborators").insert(
        [...attendeeIds].map((uid) => ({ set_id: data.id, user_id: uid, invited_by: userId, status: "accepted" })),
      );
    }
  }

  return { id: data.id, short_code: data.short_code };
}
