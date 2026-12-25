"use client";

import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import Button from "@/components/ui/Button";
import { SkeletonForm, SkeletonTable } from "@/components/ui/Skeleton";
import { useSiteConnection } from "@/hooks/useSiteConnection";

type Props = {
  children: ReactNode;
  /** Shown while connection is being checked */
  skeleton?: "form" | "table" | "none";
  /** Require online connection (not just registered domain) */
  requireOnline?: boolean;
  title?: string;
};

export default function SiteConnectionGate({
  children,
  skeleton = "form",
  requireOnline = false,
  title = "سایت متصل نیست",
}: Props) {
  const { checking, registered, connected, message, recheck, state } =
    useSiteConnection({ requireOnline });

  const ok = requireOnline
    ? state === "connected"
    : registered || connected;

  if (checking) {
    if (skeleton === "none") return null;
    if (skeleton === "table") {
      return (
        <SkeletonTable
          rows={6}
          cols={5}
          withToolbar
          className="rounded-xl shadow-sm"
        />
      );
    }
    return <SkeletonForm fields={6} />;
  }

  if (!ok) {
    return (
      <section className="rounded-xl border border-danger/30 bg-danger/5 p-6">
        <div className="flex items-start gap-4" dir="rtl">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertTriangle size={22} />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-danger">{title}</h3>
            <p className="mt-2 text-sm leading-7 text-text-secondary">
              {message ||
                "برای استفاده از این بخش، ابتدا سایت وردپرس خود را ثبت و متصل کنید."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button href="/server-connection" variant="primary" hideIcon>
                اتصال سایت
              </Button>
              <Button
                type="button"
                variant="secondary"
                hideIcon
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5"
                onClick={() => void recheck()}
              >
                <RefreshCw size={14} />
                بررسی مجدد اتصال
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
