import { NextResponse, type NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Same-origin CSRF & CORS enforcement for all state-changing API requests.
 * Rejects cross-origin mutating requests cleanly with 403.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/") && MUTATING_METHODS.has(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");

    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json(
            { error: "CSRF_FORBIDDEN" },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json({ error: "CSRF_FORBIDDEN" }, { status: 403 });
      }
    }

    // Disallow cross-site Fetch Metadata requests when browsers supply it
    const secFetchSite = req.headers.get("sec-fetch-site");
    if (secFetchSite === "cross-site") {
      return NextResponse.json({ error: "CSRF_FORBIDDEN" }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
