import type { Metadata } from "next";
import StuckGame from "@/components/play/StuckGame";

export const metadata: Metadata = {
  title: "Song stuck in your head?",
  robots: { index: false },
};

export default function StuckPage() {
  return <StuckGame />;
}
