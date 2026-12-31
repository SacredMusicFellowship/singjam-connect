import { Head, Html, Main, NextScript } from "next/document";

// Only for pages/500.tsx, to match app/layout.tsx.
export default function Document() {
  return (
    <Html lang="en">
      <Head />
      <body className="min-h-screen bg-slate-50">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
