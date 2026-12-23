import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { pathname } = request.nextUrl;
  const authRequired = ["/admin", "/notifications", "/profile", "/account", "/u", "/oauth"];
  // Whole segments only: "/u" must not catch "/unsubscribe".
  const needsAuthCheck = authRequired.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // Only call getUser() (a Supabase network round-trip) when the path requires
  // auth, or when the request already carries session cookies and needs refreshing.
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  if (needsAuthCheck || hasAuthCookie) {
    // getClaims() refreshes the session like getUser(), but verifies the JWT
    // locally (no Supabase round trip) once the project uses asymmetric
    // signing keys. With legacy HS256 keys it falls back to getUser().
    const { data } = await supabase.auth.getClaims();
    const user = data?.claims ?? null;

    if (!user && needsAuthCheck) {
      const next = pathname + request.nextUrl.search;
      const url = request.nextUrl.clone();
      url.pathname = "/auth";
      url.search = `?next=${encodeURIComponent(next)}`;
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  // Only pages that need the session on the server: the sign-in-only areas, and
  // pages that read the signed-in user while rendering. A server component can't
  // save a refreshed session cookie, so without the middleware an expired token
  // is swapped on the server, never saved, and the visitor is signed out.
  // Everywhere else the browser's Supabase client refreshes the cookie itself.
  // scripts/check-repo-rules.mjs fails when a page reads the session outside this list.
  matcher: [
    "/admin/:path*",
    "/profile/:path*",
    "/account/:path*",
    "/notifications/:path*",
    "/u/:path*",
    "/oauth/:path*",
    "/song-editor/:path*",
    "/jam/:path*",
    "/set/:path*",
  ],
};
