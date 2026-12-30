import "../app/globals.css";
import type { AppProps } from "next/app";

// Only for pages/500.tsx. Every other page is in app/.
export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
