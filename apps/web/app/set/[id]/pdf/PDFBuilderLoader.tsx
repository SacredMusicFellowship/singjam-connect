"use client";

import dynamic from "next/dynamic";
import type { PDFSong } from "./PDFBuilder";

// @react-pdf/renderer uses browser APIs — must be loaded client-side only
const PDFBuilder = dynamic(() => import("./PDFBuilder"), { ssr: false });

export default function PDFBuilderLoader({
  setName,
  songs,
  canSeeNotes,
}: {
  setName: string;
  songs: PDFSong[];
  canSeeNotes: boolean;
}) {
  return <PDFBuilder setName={setName} songs={songs} canSeeNotes={canSeeNotes} />;
}
