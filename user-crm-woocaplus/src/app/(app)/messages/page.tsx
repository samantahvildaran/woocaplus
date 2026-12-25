"use client";
import Button from "@/components/ui/Button";

import { useMemo, useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import { SkeletonList } from "@/components/ui/Skeleton";
import { Mail, Clock, Eye, Trash2, Search } from "lucide-react";
import { messagesData, type MessageItem } from "@/data/messages";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const getTimeAgo = (hours: number) => {
  if (hours < 1) return "چند دقیقه پیش";
  if (hours < 24) return `${toFa(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  return `${toFa(days)} روز پیش`;
};

type SortKey = "name" | "sendTime" | "unRead";

export default function MessagesPage() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("sendTime");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    setIsSearching(true);
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setIsSearching(false);
    }, 500);
    return () => clearTimeout(t);
  }, [q]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const displayData = useMemo(() => {
    const qn = debouncedQ.trim().toLowerCase();
    const filtered = messagesData.filter((msg) => {
      if (!qn) return true;
      const hay = `${msg.name} ${msg.message} ${msg.fullBody}`.toLowerCase();
      return hay.includes(qn);
    });

    return filtered.sort((a, b) => {
      let result = 0;

      if (sortKey === "name") {
        result = a.name.localeCompare(b.name, "fa");
      } else if (sortKey === "sendTime") {
        result = a.sendTime - b.sendTime;
      } else if (sortKey === "unRead") {
        const aVal = a.unRead ? 1 : 0;
        const bVal = b.unRead ? 1 : 0;
        result = aVal - bVal;
      }

      return sortDir === "asc" ? result : -result;
    });
  }, [debouncedQ, sortKey, sortDir]);

  return (
    <main className="min-h-screen bg-bg-base p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <header>
          <PageHeader
            title="پیام‌های دریافتی"
            subtitle="مشاهده و مدیریت پیام‌های دریافتی شما"
          />

          <div className="mb-6 flex items-center gap-4">
            <div className="relative flex-1">
              <Search
                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted"
                size={18}
              />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجو در پیام‌ها..."
                className="h-12 w-full rounded-2xl border border-border-base bg-bg-panel pr-12 text-sm text-text-primary outline-none transition focus:border-brand"
              />
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-border-base bg-bg-panel px-4 py-3">
              <Mail className="text-brand" size={20} />
              <div className="text-xs">
                <div className="text-text-muted">تعداد پیام</div>
                <div className="font-bold text-text-primary">
                  {toFa(displayData.length)}
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="relative flex flex-col rounded-2xl border border-border-base bg-bg-panel-alt shadow-sm">
          {isSearching && (
            <div className="absolute inset-0 z-10 rounded-2xl bg-white/70 p-4 backdrop-blur-sm dark:bg-black/40">
              <SkeletonList rows={6} />
            </div>
          )}

          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border-base bg-bg-header-alt text-[13px]">
                  <th
                    onClick={() => handleSort("name")}
                    className="cursor-pointer px-6 py-4 text-right font-medium text-text-secondary hover:bg-bg-brand-soft"
                  >
                    فرستنده
                  </th>
                  <th className="px-6 py-4 text-right font-medium text-text-secondary">
                    پیام
                  </th>
                  <th
                    onClick={() => handleSort("sendTime")}
                    className="cursor-pointer px-6 py-4 text-right font-medium text-text-secondary hover:bg-bg-brand-soft"
                  >
                    زمان ارسال
                  </th>
                  <th
                    onClick={() => handleSort("unRead")}
                    className="cursor-pointer px-6 py-4 text-right font-medium text-text-secondary hover:bg-bg-brand-soft"
                  >
                    وضعیت
                  </th>
                  <th className="px-6 py-4 text-right font-medium text-text-secondary">
                    عملیات
                  </th>
                </tr>
              </thead>

              <tbody>
                {displayData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-sm text-text-muted"
                    >
                      پیامی یافت نشد
                    </td>
                  </tr>
                ) : (
                  displayData.map((msg) => (
                    <tr
                      key={msg.id}
                      className="border-b border-border-row hover:bg-bg-brand-soft"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={msg.avatar}
                            alt={msg.name}
                            className="h-10 w-10 rounded-full ring-2 ring-brand/20"
                          />
                          <div className="flex flex-col">
                            <span className="font-medium text-text-primary">
                              {msg.name}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="max-w-md">
                          <p className="truncate text-sm text-text-primary">
                            {msg.message}
                          </p>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-[13px] text-text-muted">
                          <Clock size={14} />
                          {getTimeAgo(msg.sendTime)}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {msg.unRead ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-2.5 py-1 text-[12px] font-medium text-brand">
                            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                            خوانده نشده
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-text-muted/40 bg-text-muted/10 px-2.5 py-1 text-[12px] font-medium text-text-muted">
                            <span className="h-1.5 w-1.5 rounded-full bg-text-muted" />
                            خوانده شده
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <Button
                            href={`/messages/${msg.id}`}
                            title="مشاهده پیام"
                            aria-label="مشاهده پیام"
                            variant="primary"
                            size="icon"
                            icon={Eye}
                          />
                          <Button
                            type="button"
                            title="حذف پیام"
                            aria-label="حذف پیام"
                            variant="danger"
                            size="icon"
                            icon={Trash2}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
