import IndexPage from "@/components/browse/IndexPage";

export const revalidate = false;

export const metadata = { title: "Tunes", description: "Every named tune on SingJam, A–Z, with the songs that use it.", alternates: { canonical: "/tunes" } };

export default function Page() {
  return <IndexPage kind="tune" />;
}
