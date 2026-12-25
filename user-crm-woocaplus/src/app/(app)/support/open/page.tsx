"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  UserCircle2,
  Tag as TagIcon,
  MessageCircle,
  ArrowRight,
  Eye,
} from "lucide-react";

import Button from "@/components/ui/Button";
import { THEME_COLORS } from "@/constants/themeColors";
import { SkeletonForm } from "@/components/ui/Skeleton";
import { ticketApi, type Ticket } from "@/lib/support-api";
import { getProfile } from "@/lib/auth-api";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
  });

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

const priorityClass = (p: string) => {
  switch (p) {
    case "کم":
      return "border-green-300 bg-green-50 text-green-700 dark:border-green-700/40 dark:bg-green-900/20 dark:text-green-400";
    case "متوسط":
      return "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700/40 dark:bg-blue-900/20 dark:text-blue-400";
    case "زیاد":
      return "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-700/40 dark:bg-orange-900/20 dark:text-orange-400";
    case "فوری":
      return "border-red-300 bg-red-50 text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-400";
    default:
      return "border-border-base bg-bg-header-alt text-text-secondary";
  }
};

export default function OpenTicketsPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const user = await getProfile();
        const identifier = user?.email || user?.mobile || "";
        if (!identifier) return;
        const res = await ticketApi.getByEmail(identifier);
        if (res.success && res.data) {
          setTickets(res.data.filter((t) => t.status === "باز" || t.status === "در حال بررسی"));
        }
      } catch {
        // خطای API - لیست خالی
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <main className="p-4 sm:p-6" dir="rtl">
        <SkeletonForm fields={4} />
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="bg-bg-page p-4 text-[13px] text-text-primary sm:p-6 sm:text-[14px]"
    >
      <section className="rounded-xl border border-border-base bg-bg-panel-alt shadow-sm text-text-primary">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-base px-5 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/support/tickets"
              className="rounded-xl p-2 text-text-secondary transition-colors hover:bg-bg-brand-soft"
              style={{ color: THEME_COLORS.brand800 }}
            >
              <ArrowRight size={18} />
            </Link>
            <h1 className="text-[15px] font-semibold sm:text-[16px]">
              تیکت‌های باز
            </h1>
          </div>

          <Button href="/support/new" variant="primary" size="sm" icon={Plus}>
            ایجاد تیکت
          </Button>
        </div>

        <div className="border-b border-border-row px-5 py-3 text-[12px] sm:text-[13px]">
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1"
            style={{
              borderColor: `${THEME_COLORS.success}40`,
              backgroundColor: `${THEME_COLORS.success}10`,
              color: THEME_COLORS.success,
            }}
          >
            <span className="rounded-full bg-bg-panel-hard px-1.5 py-0.5 text-[11px] text-text-primary">
              {toFa(tickets.length)}
            </span>
            <span>تیکت باز</span>
          </span>
        </div>

        {tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-text-muted">
            <p className="text-[14px]">هیچ تیکت بازی وجود ندارد</p>
            <Button href="/support/new" variant="primary" icon={Plus}>
              ایجاد تیکت جدید
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-right">
              <thead>
                <tr className="border-b border-border-base bg-bg-header-alt text-[12px] font-medium text-text-muted sm:text-[13px]">
                  <th className="px-4 py-3">مشتری</th>
                  <th className="px-4 py-3">تاریخ آخرین فعالیت</th>
                  <th className="px-4 py-3">برچسب / اولویت</th>
                  <th className="px-4 py-3">توضیحات</th>
                  <th className="px-4 py-3 text-center">وضعیت</th>
                  <th className="px-4 py-3 text-center">عملیات</th>
                </tr>
              </thead>

              <tbody className="text-[13px] sm:text-[14px]">
                {tickets.map((t) => (
                  <tr
                    key={t.id}
                    className="cursor-pointer border-b border-border-row transition-colors hover:bg-bg-brand-soft"
                    onClick={() =>
                      router.push(`/support/tickets?ticket=${t.id}`)
                    }
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center justify-start gap-2">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${THEME_COLORS.brand800}15`,
                            color: THEME_COLORS.brand800,
                          }}
                        >
                          {initials(t.customer_name)}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[13px] font-medium text-text-primary">
                            {t.customer_name}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] text-text-secondary">
                            <UserCircle2 size={12} />
                            <span>{t.customer_email}</span>
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col items-start gap-0.5">
                        <span className="text-[13px] font-medium text-text-primary">
                          {fmtDate(t.opened_at)}
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {fmtTime(t.opened_at)}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col items-start gap-1">
                        <span className="inline-flex items-center gap-1 rounded-full border border-border-base bg-bg-header-alt px-2 py-0.5 text-[11px] text-text-secondary">
                          <TagIcon size={12} />
                          <span>{t.tag}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${priorityClass(t.priority)}`}
                        >
                          <span>اولویت:</span>
                          <span>{t.priority}</span>
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col gap-1">
                        <span className="truncate text-[13px] font-semibold text-text-primary">
                          {t.title}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-text-secondary">
                          <MessageCircle size={12} />
                          <span>{t.channel}</span>
                          <span className="text-text-muted">•</span>
                          <span>{t.short_date || fmtDate(t.opened_at)}</span>
                        </span>
                        <p className="line-clamp-2 text-sm leading-relaxed text-text-secondary">
                          {t.snippet}
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle text-center">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          t.status === "در حال بررسی"
                            ? "border-yellow-300 bg-yellow-50 text-yellow-700 dark:border-yellow-700/40 dark:bg-yellow-900/20 dark:text-yellow-400"
                            : "border-green-300 bg-green-50 text-green-700 dark:border-green-700/40 dark:bg-green-900/20 dark:text-green-400"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>

                    <td
                      className="px-4 py-3 align-middle text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          href={`/support/tickets?ticket=${t.id}`}
                          title="مشاهده تیکت"
                          aria-label="مشاهده تیکت"
                          variant="primary"
                          size="icon"
                          icon={Eye}
                          className="h-8 w-8"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
