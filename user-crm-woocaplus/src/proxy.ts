import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function hasUsableAccessToken(token?: string) {
  if (!token) return false;

  // The cookie is only a routing hint; the API remains the authority.  Do not
  // let an expired JWT keep redirecting a user away from the login screen.
  try {
    const payload = token.split(".")[1];
    if (!payload) return false;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")));
    return typeof decoded.exp !== "number" || decoded.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function clearAuth(response: NextResponse) {
  response.cookies.delete("accessToken");
  // Remove the legacy flag too. It previously caused a login → dashboard →
  // login loop when localStorage had been cleared but this cookie remained.
  response.cookies.delete("auth");
  return response;
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  const isAuthenticated = hasUsableAccessToken(token);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/auth")) {
    if (isAuthenticated) return NextResponse.redirect(new URL("/", request.url));
    return token || request.cookies.has("auth")
      ? clearAuth(NextResponse.next())
      : NextResponse.next();
  }

  const protectedPaths = [
    "/customers", "/campaigns", "/rewards", "/wallet", "/profile",
    "/messages", "/support", "/finance", "/sales", "/sales-marketing",
    "/sales-reports", "/scoring", "/ai", "/notifications", "/upgrade",
    "/server-connection", "/help",
  ];
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path)) || pathname === "/";

  if (isProtected && !isAuthenticated) {
    return clearAuth(NextResponse.redirect(new URL("/auth/login", request.url)));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/", "/auth/:path*", "/customers/:path*", "/campaigns/:path*",
    "/rewards/:path*", "/wallet/:path*", "/profile/:path*", "/messages/:path*",
    "/support/:path*", "/finance/:path*", "/sales/:path*", "/sales-marketing/:path*",
    "/sales-reports/:path*", "/scoring/:path*", "/ai/:path*", "/notifications/:path*",
    "/upgrade/:path*", "/server-connection/:path*", "/help/:path*",
  ],
};
