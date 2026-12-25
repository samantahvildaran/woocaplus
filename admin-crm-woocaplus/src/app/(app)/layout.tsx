// app/(app)/layout.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppShell from "../shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (!token) {
      // کوکی هم پاک شود تا middleware دوباره به "/" برنگرداند (جلوگیری از حلقه ریدایرکت)
      document.cookie = "auth_token=; path=/; max-age=0";
      router.push("/auth/login");
    } else {
      setAuthorized(true);
    }
    setChecking(false);
  }, [router]);

  // 🔥 چک permission توی کلاینت هم انجام بشه
  useEffect(() => {
    if (!authorized) return;

    const checkPermission = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
        const res = await fetch(`${apiUrl}/user/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
        if (!res.ok) {
          localStorage.removeItem("auth_token");
          document.cookie = "auth_token=; path=/; max-age=0";
          router.push("/auth/login");
        }
      } catch {
        // ignore - middleware هم چک کرده
      }
    };

    checkPermission();
  }, [authorized, router]);

  if (checking || !authorized) {
    return (
      <div className="flex h-dvh items-center justify-center bg-white dark:bg-[#0a0a0a]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#3b82f6] border-t-transparent" />
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
