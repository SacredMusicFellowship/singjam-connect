import BrowsePage, { browseMetadata } from "@/components/browse/BrowsePage";

export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return browseMetadata("rhythm", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <BrowsePage kind="rhythm" slug={(await params).slug} />;
}
