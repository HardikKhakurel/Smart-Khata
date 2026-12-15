import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: real session validation happens on the server in requireUser().
const PROTECTED = ["/dashboard", "/customers", "/suppliers", "/ledger", "/expenses", "/settings", "/onboarding", "/verify"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/")) && !req.cookies.has("sk_session")) {
    const url = new URL("/login", req.url);
    if (pathname !== "/dashboard") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|api/|l/|icon.svg|logo.svg).*)"] };
