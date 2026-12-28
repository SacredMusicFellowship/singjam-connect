import BrowsePage, { browseMetadata } from "@/components/browse/BrowsePage";

export const revalidate = false;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return browseMetadata("theme", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <BrowsePage kind="theme" slug={(await params).slug} />;
}
