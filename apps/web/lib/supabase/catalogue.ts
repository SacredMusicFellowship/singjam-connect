import { createClient } from "@supabase/supabase-js";

// Labels on cached catalogue pages, so a content change refreshes only the pages that show it
// (lib/refreshCatalogue.ts). A page carries the tags of every read it makes.
export const CATALOGUE_TAG = "catalogue";
// Every page that lists songs. They refresh together: a big list shows hundreds of songs, and
// Next.js allows 128 tags a page.
export const CATALOGUE_LISTS_TAG = "catalogue-lists";
export const songTag = (songId: string) => `song:${songId}`;

const tagged = (tags: string[]): typeof fetch => (input, init) => fetch(input, { ...init, next: { tags } });

function client(key: string, tags: string[]) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: tagged(tags) },
  });
}

// Public catalogue reads for pages that stay cached until their content changes. Check every
// error: a failed read that's ignored is cached as a page with a part missing.
export const supabaseCatalogue = (...tags: string[]) =>
  client(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, [CATALOGUE_TAG, ...tags]);

// The same with service_role, for whole-catalogue reads that can pass the anon statement
// timeout (ENG-280).
export const supabaseCatalogueAdmin = (...tags: string[]) =>
  client(process.env.SUPABASE_SERVICE_ROLE_KEY!, [CATALOGUE_TAG, ...tags]);
