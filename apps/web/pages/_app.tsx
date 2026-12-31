import "../app/globals.css";
import type { AppProps } from "next/app";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

// Only for pages/500.tsx. Every other page is in app/.
export default function App({ Component, pageProps }: AppProps) {
  return <div className={inter.className}><Component {...pageProps} /></div>;
}
