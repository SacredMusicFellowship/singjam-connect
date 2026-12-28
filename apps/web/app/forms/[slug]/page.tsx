import BrowsePage, { browseMetadata } from "@/components/browse/BrowsePage";

export const revalidate = false;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return browseMetadata("form", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <BrowsePage kind="form" slug={(await params).slug} />;
}
