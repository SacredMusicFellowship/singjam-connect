import { loadBrowseHub } from "@singjam/core";
import { CATALOGUE_LISTS_TAG, supabaseCatalogueAdmin } from "@/lib/supabase/catalogue";
import BrowseHubSections from "@/components/browse/BrowseHubSections";

export const revalidate = 604800;

export const metadata = {
  title: "Browse songs",
  alternates: { canonical: "/browse" },
  description: "Browse SingJam's songs by genre, form, occasion, community, culture, language, theme, maqam, scripture, prayer, text, tune, songwriter, recording artist and show.",
};

// service_role, not the anon-facing client: a single cached route
// over fully public catalogue data, not the many-concurrent-cold-render case
// ENG-280's anon statement_timeout protects against (see ENG-280's follow-up
// fix on the sitemap, which hit the same build-time timeout).
export default async function BrowseHub() {
  const hub = await loadBrowseHub(supabaseCatalogueAdmin(CATALOGUE_LISTS_TAG));
  return (
    <div className="space-y-8 pb-16">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Browse songs</h1>
        <p className="text-sm text-slate-500">Numbers are songs on SingJam. A genre or occasion includes the kinds within it.</p>
      </div>
      <BrowseHubSections hub={hub} />
    </div>
  );
}
