import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, safeNextPath, verifySessionToken } from "@/lib/auth";

/**
 * Public routes (no login):
 * - /login
 * - /success, /cancel  → Stripe returns here cross-site; must stay public
 * - auth + webhook APIs
 *
 * Everything else requires a valid session cookie.
 */
const PUBLIC_PREFIXES = [
  "/login",
  "/success",
  "/cancel",
  "/api/auth/login",
  "/api/auth/me",
  "/api/auth/logout",
  "/api/webhook",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname === "/login") {
    if (session) {
      const next = safeNextPath(req.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(next, req.url));
    }
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // Keep query string (e.g. /success?session_id=...) so payment context is not lost
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
