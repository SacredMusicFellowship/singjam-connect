import BrowsePage, { browseMetadata } from "@/components/browse/BrowsePage";

export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return browseMetadata("occasion", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <BrowsePage kind="occasion" slug={(await params).slug} />;
}
