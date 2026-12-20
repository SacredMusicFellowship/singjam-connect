import type { Metadata } from "next";
import SongsToReview from "@/components/SongsToReview";

export const metadata: Metadata = {
  title: "Songs to review",
};

export default function Page() {
  return <SongsToReview basePath="/admin/songs" />;
}
