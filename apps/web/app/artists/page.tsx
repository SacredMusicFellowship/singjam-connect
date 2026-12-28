import IndexPage from "@/components/browse/IndexPage";

export const revalidate = false;

export const metadata = { title: "Recording artists", description: "Every one of SingJam's recording artists with songs, A–Z.", alternates: { canonical: "/artists" } };

export default function Page() {
  return <IndexPage kind="artist" />;
}
