"use client";

import { useState } from "react";
import Link from "next/link";
import TagCombobox from "@/components/TagCombobox";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Section, Unsaved, useCatalogSave } from "@/components/catalog/CatalogBits";
import { CatalogEditorHeader, useSaveAll } from "@/components/catalog/CatalogEditorHeader";

// A recording artist's link to the songwriter who is the same person (migration 299): each
// page then links to the other. A new artist or songwriter with exactly the other's name is
// linked when it's added (migration 301); this sets a link by hand or clears a wrong one.
export default function ArtistEditor({ artist, person, people, linkedElsewhere }: {
  artist: { id: string; name: string; slug: string };
  person: { id: string; name: string; slug: string | null } | null;
  people: { id: string; name: string }[];
  linkedElsewhere: Record<string, string>;
}) {
  const db = supabaseBrowser();
  const { status, run } = useCatalogSave();
  const { ctx, dirty, saveAll, Provider } = useSaveAll();
  const [pick, setPick] = useState(person?.id ?? "");
  const options = people.map((p) => ({ id: p.id, name: p.name, hint: linkedElsewhere[p.id] ? `Linked to ${linkedElsewhere[p.id]}` : undefined }));

  const link = async (personId: string | null) => {
    const other = personId ? linkedElsewhere[personId] : undefined;
    if (other) throw new Error(`That songwriter is already linked to “${other}”. Clear that link first.`);
    const { error } = await db.from("artists").update({ person_id: personId }).eq("id", artist.id);
    if (error) throw error;
  };

  return (
    <Provider value={ctx}>
    <Unsaved name="link" save={pick && pick !== person?.id ? () => link(pick) : null} />
    <div className="space-y-5">
      <CatalogEditorHeader
        section="Recording artist"
        sectionHref={`/artists/${artist.slug}`}
        title={artist.name}
        viewHref={`/artists/${artist.slug}`}
        dirty={dirty}
        onSave={() => void run(saveAll, "Linked")}
        status={status}
      />

      <Section title="Also a songwriter">
        <p className="text-sm text-slate-500">
          Link the songwriter who is this artist, so each page links to the other. An artist and a songwriter with exactly the same name are linked when they're added.
        </p>
        <p className="text-sm text-slate-700">
          {person ? (
            <>Linked to <Link prefetch={false} href={`/people/${person.slug ?? person.name}`} className="font-medium text-teal-700 hover:underline">{person.name}</Link></>
          ) : "Not linked to a songwriter"}
        </p>
        <TagCombobox
          label="Songwriter"
          options={options}
          selected={pick ? [pick] : []}
          onChange={(ids) => setPick(ids.at(-1) ?? "")}
          placeholder="Search songwriters…"
          optional
        />
        <div className="flex flex-wrap gap-2">
          {person && (
            <button
              type="button"
              onClick={() => { setPick(""); void run(() => link(null), "Link cleared"); }}
              className="rounded-full border border-slate-300 px-4 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Clear link
            </button>
          )}
        </div>
      </Section>
    </div>
    </Provider>
  );
}
