"use client";

import type React from "react";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Rocket, BadgeCheck, LoaderCircle, TrendingUp } from "lucide-react";
import { useTheme } from "@/theme/ThemeContext";
import { cn } from "@/lib/utils";
import { clubApi } from "@/lib/club-api";
import { Skeleton, SkeletonKpiRow } from "@/components/ui/Skeleton";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

const toFa = (n: number) => n.toLocaleString("fa-IR");

function KPISkeleton() {
  return <SkeletonKpiRow count={2} />;
}

function ChartsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} className="h-40 w-full" />
      ))}
    </div>
  );
}

const CampaignKPIs = dynamic(
  () => import("@/components/campaigns/CampaignKPIs"),
  {
    loading: () => <KPISkeleton />,
    ssr: false,
  },
);

const CampaignChartsGrid = dynamic(
  () => import("@/components/campaigns/CampaignChartsGrid"),
  {
    loading: () => <ChartsGridSkeleton />,
    ssr: false,
  },
);

function IconCard({
  title,
  valueText,
  bgClass = "bg-bg-brand-soft",
  textClass = "text-brand",
  Icon,
}: {
  title: string;
  valueText: string;
  bgClass?: string;
  textClass?: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="flex flex-row-reverse items-center gap-3 rounded-xl border border-border-base bg-bg-panel-hard p-4 text-[13px] shadow-sm transition-all hover:shadow-lg sm:text-[14px]">
      <div
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full",
          bgClass,
          textClass,
        )}
      >
        <Icon size={18} />
      </div>

      <div className="min-w-0 flex-1 text-end">
        <div className="text-[12px] text-text-muted sm:text-[13px]">
          {title}
        </div>
        <div className="mt-1 truncate text-[18px] font-bold text-text-primary sm:text-[20px]">
          {valueText}
        </div>
      </div>
    </div>
  );
}

function ReportBody() {
  const [top, setTop] = useState({
    active: 0,
    finished: 0,
    running: 0,
    highROI: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = (await clubApi.campaignsOverview()) as any;
        if (!cancelled && data?.top) setTop(data.top);
      } catch (e: any) {
        if (!cancelled) setError(e.message || "خطا در دریافت گزارش کمپین");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {error && (
        <div className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}
      <section className="mb-4">
        <h2 className="mb-3 text-[15px] font-semibold text-text-primary sm:text-[16px]">
          تعداد کل
        </h2>

        {loading ? (
          <SkeletonKpiRow count={4} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <IconCard
              title="کمپین‌های فعال"
              valueText={toFa(top.active)}
              Icon={Rocket}
              bgClass="bg-bg-brand-soft"
              textClass="text-brand"
            />
            <IconCard
              title="کمپین‌ها تمام شده"
              valueText={toFa(top.finished)}
              Icon={BadgeCheck}
              bgClass="bg-bg-panel-alt"
              textClass="text-text-muted"
            />
            <IconCard
              title="در حال اجرا"
              valueText={toFa(top.running)}
              Icon={LoaderCircle}
              bgClass="bg-bg-gold-soft"
              textClass="text-warn"
            />
            <IconCard
              title="کمپین‌های پر بازده"
              valueText={toFa(top.highROI)}
              Icon={TrendingUp}
              bgClass="bg-bg-gold-soft"
              textClass="text-warn"
            />
          </div>
        )}
      </section>

      <section className="rounded-xl">
        <div className="py-5">
          <h2 className="mb-4 text-[15px] font-semibold text-text-primary sm:text-[16px]">
            تعداد کل فروش در کمپین‌ها
          </h2>
          <CampaignKPIs />
        </div>
      </section>

      <section className="mt-4">
        <h2 className="mb-3 text-[15px] font-semibold text-text-primary sm:text-[16px]">
          گزارش کلی کمپین‌ها
        </h2>
        <CampaignChartsGrid />
      </section>
    </>
  );
}

export default function CampaignsFullReport() {
  useTheme();

  return (
    <main className="p-4 text-[13px] text-text-primary sm:p-6 sm:text-[14px]">
      <SiteConnectionGate skeleton="form">
        <ReportBody />
      </SiteConnectionGate>
    </main>
  );
}
