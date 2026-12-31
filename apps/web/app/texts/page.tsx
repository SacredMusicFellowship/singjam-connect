import IndexPage from "@/components/browse/IndexPage";

export const revalidate = 604800;

export const metadata = { title: "Texts", description: "Every hymn, prayer and poem sung on SingJam, A–Z, with the songs that set it.", alternates: { canonical: "/texts" } };

export default function Page() {
  return <IndexPage kind="text" />;
}
