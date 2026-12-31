import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { E2E_PASSWORD } from "../constants";
import { localSupabaseKeys } from "../supabase/local";

const keys = localSupabaseKeys();
const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const anonClient = (): SupabaseClient => createClient(keys.url, keys.anonKey, options);

export const serviceClient = (): SupabaseClient => createClient(keys.url, keys.serviceRoleKey, options);

// Deletes a test's own rows and fails when it can't: rows left behind break later local runs.
// A delete can lose a deadlock to another file's index rebuild, so it gets a second try.
export async function deleteRows(db: SupabaseClient, table: string, values: string[], column = "id"): Promise<void> {
  await cleanUp(table, () => db.from(table).delete().in(column, values));
}

export async function deleteNamed(db: SupabaseClient, table: string, pattern: string): Promise<void> {
  await cleanUp(table, () => db.from(table).delete().like("name", pattern));
}

async function cleanUp(table: string, run: () => PromiseLike<{ error: { code: string; message: string } | null }>) {
  let { error } = await run();
  if (error?.code === "40P01") ({ error } = await run());
  if (error) throw new Error(`Could not delete test rows from ${table}: ${error.message}`);
}

export async function signedInClient(email: string): Promise<SupabaseClient> {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password: E2E_PASSWORD });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return client;
}
