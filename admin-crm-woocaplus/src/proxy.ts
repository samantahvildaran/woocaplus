import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const publicPaths = ["/auth/login"];

const pathToMenuMap: Record<string, string> = {
  "/": "dashboard",
  "/customers": "customers",
  "/packages": "packages",
  "/support": "support",
  "/employees": "employees",
  "/sales-marketing": "marketing",
  "/finance": "finance",
  "/settings": "settings",
};

function getMenuFromPath(pathname: string) {
  if (pathname.startsWith("/auth") || pathname.startsWith("/profile")) return null;
  return Object.entries(pathToMenuMap).find(
    ([path]) => pathname === path || pathname.startsWith(`${path}/`),
  )?.[1] ?? null;
}

function hasUsableAccessToken(token?: string) {
  if (!token) return false;
  // Laravel Sanctum personal access tokens are opaque strings, not JWTs. Their
  // validity must be checked by the API (`/user/profile`); rejecting them here
  // creates an immediate login → dashboard → login redirect loop.
  if (token.split(".").length !== 3) return true;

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

function loginResponse(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/auth/login", request.url));
  response.cookies.delete("auth_token");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("auth_token")?.value;
  const isAuthenticated = hasUsableAccessToken(token);
  const isApiRequest = pathname.startsWith("/api/");

  if (!isApiRequest && publicPaths.includes(pathname) && isAuthenticated) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (!isApiRequest && !publicPaths.includes(pathname) && !isAuthenticated) {
    return loginResponse(request);
  }

  if (!isAuthenticated && token) {
    const response = NextResponse.next();
    response.cookies.delete("auth_token");
    return response;
  }

  const requiredMenu = getMenuFromPath(pathname);
  if (requiredMenu && token) {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
      const response = await fetch(`${apiUrl}/user/profile`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) {
        const data = await response.json();
        const menus: string[] = data.data?.permissionMenus || [];
        if (!menus.includes(requiredMenu)) {
          return NextResponse.redirect(new URL("/", request.url));
        }
      } else if (response.status === 401 || response.status === 403) {
        return loginResponse(request);
      }
    } catch {
      // A protected session cannot be trusted when the auth backend is unavailable.
      return loginResponse(request);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff|woff2|ttf|eot)$).*)"],
};
