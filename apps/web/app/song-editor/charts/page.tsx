import { redirect } from "next/navigation";

// The queue moved to /song-editor/review; older notifications still link here.
export default function Page() {
  redirect("/song-editor/review");
}
