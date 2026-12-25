import { NextResponse } from "next/server";
import { NextRequest } from "next/server";

export type AdminPermissionMenu =
  | "customers"
  | "packages"
  | "finance";

type AdminProfileResponse = {
  success?: boolean;
  data?: {
    permissionMenus?: unknown;
  };
};

function requiredServerEnv(name: "USER_BACKEND_API_URL" | "ADMIN_API_KEY") {
  const value = process.env[name]?.trim();
  if (!value || (name === "ADMIN_API_KEY" && value.length < 32)) {
    throw new Error(`Missing or invalid server-only environment variable: ${name}`);
  }
  return value;
}

export function adminBackendHeaders(extra?: Record<string, string>) {
  return { "x-admin-key": requiredServerEnv("ADMIN_API_KEY"), ...extra };
}

export function adminBackendUrl(path: string) {
  return `${requiredServerEnv("USER_BACKEND_API_URL").replace(/\/$/, "")}${path}`;
}

export async function requireAdminSession(
  req: NextRequest,
  requiredMenu: AdminPermissionMenu,
) {
  const token = req.cookies.get("auth_token")?.value;
  if (!token) {
    return NextResponse.json({ message: "احراز هویت لازم است" }, { status: 401 });
  }

  const adminApi = process.env.ADMIN_BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!adminApi) {
    return NextResponse.json({ message: "سرویس احراز هویت پیکربندی نشده" }, { status: 503 });
  }

  try {
    const response = await fetch(`${adminApi.replace(/\/$/, "")}/user/profile`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401) {
      return NextResponse.json({ message: "نشست نامعتبر است" }, { status: 401 });
    }
    if (!response.ok) {
      return NextResponse.json({ message: "دسترسی ادمین تأیید نشد" }, { status: 403 });
    }

    const profile = (await response.json()) as AdminProfileResponse;
    const permissionMenus = profile.data?.permissionMenus;
    if (
      profile.success !== true ||
      !Array.isArray(permissionMenus) ||
      !permissionMenus.every((menu): menu is string => typeof menu === "string") ||
      !permissionMenus.includes(requiredMenu)
    ) {
      return NextResponse.json({ message: "مجوز انجام این عملیات را ندارید" }, { status: 403 });
    }

    return null;
  } catch {
    return NextResponse.json({ message: "دسترسی ادمین تأیید نشد" }, { status: 403 });
  }
}

export function adminBackendErrorResponse(_error?: unknown) {
  void _error;
  return NextResponse.json(
    { message: "خطا در ارتباط با بکند یوزر" },
    { status: 500 },
  );
}
