"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { auth } from "@/lib/auth";
import { useAccessControl, isPathAllowed } from "@/hooks/useAccessControl";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { hasPlan, allowedMenus, loading } = useAccessControl();

  const isAuthPage = pathname.startsWith("/auth");

  useEffect(() => {
    if (!isAuthPage && !auth.isAuthenticated()) {
      router.push("/auth/login");
    }
  }, [pathname, isAuthPage, router]);

  // وقتی وضعیت پلن مشخص شد، بررسی دسترسی
  useEffect(() => {
    if (loading || isAuthPage || hasPlan === null) return;
    if (!isPathAllowed(pathname, !!hasPlan, allowedMenus)) {
      router.replace("/upgrade");
    }
  }, [pathname, hasPlan, allowedMenus, loading, isAuthPage, router]);

  if (isAuthPage) return <>{children}</>;

  return (
    <div className="relative flex h-dvh bg-gray-50 dark:bg-[#0a0a0a]">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        hasPlan={!!hasPlan}
        allowedMenus={allowedMenus}
      />

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-20 h-14 max-w-full border-b border-gray-200 bg-white/95 backdrop-blur-2xl dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]/95">
          <div className="flex h-full max-w-full items-center px-4">
            <Header onMenuToggle={() => setSidebarOpen((v) => !v)} />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-2 sm:p-2">{children}</main>
      </div>
    </div>
  );
}
