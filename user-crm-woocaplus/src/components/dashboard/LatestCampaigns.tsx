"use client";

import { useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import Link from "next/link";
import { THEME_COLORS } from "@/constants/themeColors";
import { clubApi } from "@/lib/club-api";
import type { CampaignRow } from "@/data/campaigns";
import { Skeleton } from "@/components/ui/Skeleton";

interface LatestCampaignsProps {
  className?: string;
}

function getStatusColor(status: string) {
  switch (status) {
    case "فعال":
      return {
        borderColor: `${THEME_COLORS.success}40`,
        backgroundColor: `${THEME_COLORS.success}15`,
        color: THEME_COLORS.success,
      };
    case "زمان‌بندی":
      return {
        borderColor: `${THEME_COLORS.warn}40`,
        backgroundColor: `${THEME_COLORS.warn}15`,
        color: THEME_COLORS.warn,
      };
    case "تمام‌شده":
      return {
        borderColor: `${THEME_COLORS.success}40`,
        backgroundColor: `${THEME_COLORS.success}15`,
        color: THEME_COLORS.success,
      };
    case "متوقف":
      return {
        borderColor: `${THEME_COLORS.danger}40`,
        backgroundColor: `${THEME_COLORS.danger}15`,
        color: THEME_COLORS.danger,
      };
    default:
      return undefined;
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default function LatestCampaigns({ className }: LatestCampaignsProps) {
  const [displayedCampaigns, setDisplayedCampaigns] = useState<CampaignRow[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = (await clubApi.listCampaigns()) as CampaignRow[];
        if (!cancelled) setDisplayedCampaigns((rows || []).slice(0, 6));
      } catch {
        if (!cancelled) {
          setDisplayedCampaigns([]);
          setError("دریافت فهرست کمپین‌ها ناموفق بود.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      className={`
        flex h-114 flex-col rounded-2xl border border-border-base bg-bg-panel-alt p-5
        ${className || ""}
      `}
    >
      <div className="mb-6 flex flex-shrink-0 items-center justify-between">
        <h2 className="text-lg font-bold text-text-primary">آخرین کمپین‌ها</h2>
        <span
          className="inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-medium"
          style={{
            backgroundColor: `${THEME_COLORS.gold500}15`,
            color: THEME_COLORS.gold500,
          }}
        >
          زنده
        </span>
      </div>

      <div className="relative flex-1 overflow-hidden">
      {loading ? (
        <div className="space-y-3 p-1">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : error ? (
          <div role="alert" className="flex h-full items-center justify-center text-xs text-danger">{error}</div>
        ) : displayedCampaigns.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-text-muted">
            هنوز کمپینی ایجاد نشده است.
          </div>
        ) : (
          <div className="h-full space-y-3 overflow-y-auto pr-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border-base hover:scrollbar-thumb-border-panel">
            {displayedCampaigns.map((campaign) => (
              <Link
                key={campaign.id}
                href={campaign.href || `/campaigns/${campaign.id}`}
                className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border-panel bg-bg-header-alt p-3 py-4 transition-all hover:bg-bg-brand-soft"
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-border-base bg-bg-panel-hard shadow-sm transition-colors">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{
                      backgroundColor: THEME_COLORS.gold500,
                      boxShadow: `0 0 0 2px ${THEME_COLORS.gold500}33`,
                    }}
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="truncate text-sm font-semibold text-text-primary">
                      {campaign.name}
                    </h3>
                    <span
                      className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                      style={
                        getStatusColor(campaign.status) || {
                          borderColor: "#e5e7eb",
                          backgroundColor: "#f9fafb",
                          color: "#6b7280",
                        }
                      }
                    >
                      {campaign.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={12} />
                      <span>{formatDate(String(campaign.startAt))}</span>
                    </span>
                    <span>{campaign.type}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Link
        href="/campaigns/list-campaigns"
        className="mt-4 block text-center text-xs font-semibold"
        style={{ color: THEME_COLORS.brand800 }}
      >
        مشاهده همه کمپین‌ها
      </Link>
    </div>
  );
}
