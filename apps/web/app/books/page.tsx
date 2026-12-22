import IndexPage from "@/components/browse/IndexPage";

export const revalidate = 3600;

export const metadata = { title: "Songbooks", description: "Every hymnal, songbook and other collection on SingJam, A–Z, with the songs it has.", alternates: { canonical: "/books" } };

export default function Page() {
  return <IndexPage kind="book" />;
}
