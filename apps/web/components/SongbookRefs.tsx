import Link from "next/link";
import { Fragment } from "react";
import { bookPath, collectionRefQualifier, formatCollectionRef, type CollectionRef } from "@singjam/core";

// The "In" line on a song, text or tune page: every songbook it's found in,
// linking to that book's own page.
export default function SongbookRefs({ refs }: { refs: CollectionRef[] }) {
  if (refs.length === 0) return null;
  return (
    <p className="text-sm text-slate-600">
      <span className="font-medium">In:</span>{" "}
      {refs.map((ref, i) => {
        const qualifier = collectionRefQualifier(ref);
        return (
          <Fragment key={`${ref.slug}:${ref.number ?? ref.page ?? i}`}>
            {i > 0 && " · "}
            <Link href={bookPath(ref.slug)} className="font-medium text-amber-700 hover:underline">
              {formatCollectionRef(ref)}
            </Link>
            {qualifier && <span className="text-slate-400"> ({qualifier})</span>}
          </Fragment>
        );
      })}
    </p>
  );
}
