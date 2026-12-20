import { redirect } from "next/navigation";

// The queue moved to /admin/review; older notifications still link here.
export default function Page() {
  redirect("/admin/review");
}
