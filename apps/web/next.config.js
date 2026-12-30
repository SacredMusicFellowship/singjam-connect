import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// inside.singjam.org serves the blog at its root: /<slug> is /blog/<slug>.
// Every other top-level app route (read from app/ so new ones are covered)
// is sent to singjam.org, where the visitor's session cookies live. api/
// stays on this host because pages call it same-origin.
const blogHost = [{ type: "host", value: "inside\\.(singjam\\.org|localhost)" }];
const appRoutes = fs
  .readdirSync(path.join(__dirname, "app"))
  .map((name) => name.replace(/\.[^.]+$/, ""))
  .filter((name) => /^[a-z0-9-]+$/.test(name) && name !== "api");
const blogSlug = `(?!(?:${appRoutes.join("|")})$)[a-z0-9]+(?:-[a-z0-9]+)*`;

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

// Next loads this file more than once in a build; the first load sets the time for all of them.
process.env.BUILD_STARTED_AT ??= new Date().toISOString();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The e2e server builds into its own folder so it never disturbs a running `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Built into the code, so a running deploy knows when its own build began (lib/refreshCatalogue.ts).
  env: { BUILD_STARTED_AT: process.env.BUILD_STARTED_AT },
  // next dev drops a page no open tab has pinged for a minute and builds it
  // again on the next visit. The e2e browsers' hot-reload sockets are silenced
  // (e2e/fixtures.ts), so they never ping; keep every page built instead.
  ...(process.env.E2E ? { onDemandEntries: { maxInactiveAge: 24 * 60 * 60 * 1000, pagesBufferLength: 1000 } } : {}),
  // The e2e production build keeps cached pages in memory. On disk, a Mac's case-insensitive file
  // system serves the cached /modes/Hicaz (a redirect to /modes/hicaz) for /modes/hicaz, and the
  // router follows that redirect forever.
  experimental: {
    // A failed database read fails the page rather than caching it half empty, so try again before
    // failing the whole build.
    staticGenerationRetryCount: 3,
    // Only fully prefetched pages use this. Links with prefetch={false} fall under staleTimes.dynamic (0).
    staleTimes: { static: 1800 },
    ...(process.env.E2E ? { isrFlushToDisk: false } : {}),
  },
  outputFileTracingRoot: path.join(__dirname, '../..'),
  reactStrictMode: true,
  // MSW only loads under the e2e suite (instrumentation.ts); Node resolves it rather than webpack.
  serverExternalPackages: ['msw', '@mswjs/interceptors'],
  devIndicators: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" },
      // Google OAuth avatars
      { protocol: "https", hostname: "*.googleusercontent.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/blog", has: blogHost, destination: "/", permanent: true },
      { source: "/blog/:slug", has: blogHost, destination: "/:slug", permanent: true },
      {
        source: `/:route(${appRoutes.filter((r) => r !== "blog").join("|")})/:rest*`,
        has: blogHost,
        destination: "https://singjam.org/:route/:rest*",
        permanent: false,
      },
      // Here rather than as a page that calls redirect(): a cached page re-rendered by `next start`
      // sends its Location header twice, which Safari follows to /search,%20/search.
      { source: "/songs", destination: "/search", permanent: false },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: blogHost, destination: "/blog" },
        { source: `/:slug(${blogSlug})`, has: blogHost, destination: "/blog/:slug" },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // The home page renders identical anonymous HTML for everyone (auth is
        // resolved client-side), so it is safe to share-cache. This relies on
        // Netlify's CDN not storing responses that carry a Set-Cookie header —
        // middleware may emit one when refreshing a logged-in user's session.
        source: "/",
        headers: [
          { key: "Cache-Control", value: "public, max-age=60, s-maxage=60, stale-while-revalidate=3600" },
        ],
      },
      {
        // Only routes whose server-rendered HTML is personalized or auth-flow
        // sensitive stay no-store: /admin SSRs the signed-in user's role and
        // review counts; /auth/* sets session cookies and hosts the
        // password-reset flow; /oauth is the connector consent screen. The
        // bare /auth page is a static shell that reads its link's params in
        // the browser, so the CDN may store it like any other static page.
        source: "/:root(admin|oauth)/:rest*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/auth/:rest+",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      // Sign-in, personal and editing pages stay out of search results. Sets
      // are shared by link with the people singing them, not published.
      ...[
        "/:root(auth|account|admin|oauth|feedback|friends|matches|notifications|profile|repertoire|set|sets|song-editor|u|unsubscribe)/:rest*",
        "/jam/new",
        "/jam/:id/:sub(edit|tickets)/:rest*",
      ].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex" }] })),
    ];
  },
};
export default nextConfig;
