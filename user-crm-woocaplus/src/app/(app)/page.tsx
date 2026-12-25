"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { RefreshCw } from "lucide-react";
import CustomerKPIs from "@/components/dashboard/CustomerKPIs";
import MetricsStatsCards from "@/components/dashboard/MetricsStatsCards";
import {
  DashboardDataProvider,
  ConnectionGate,
  useDashboardData,
} from "@/components/dashboard/DashboardDataContext";
import Button from "@/components/ui/Button";
import LazySection from "@/components/ui/LazySection";
import { SkeletonWidget } from "@/components/ui/Skeleton";
import { clubApi } from "@/lib/club-api";

export interface CustomerKPI {
  title: string;
  value: string;
  delta: string;
  ok: boolean;
  note?: string;
}

const toFa = (n: number) => n.toLocaleString("fa-IR");
const SYNC_COOLDOWN_MS = 2 * 60 * 1000;
const SYNC_COOLDOWN_KEY = "woocaplus_dashboard_sync_cooldown_until";
const formatCooldown = (ms: number) => { const total = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]); };

const MembershipTiersDonut = dynamic(
  () => import("@/components/dashboard/MembershipTiersDonut"),
  {
    ssr: false,
    loading: () => <SkeletonWidget />,
  },
);
const SalesMembersSummary = dynamic(
  () => import("@/components/dashboard/SalesMembersSummary"),
  { loading: () => <SkeletonWidget /> },
);
const SiteVisitsPurchasesChart = dynamic(
  () => import("@/components/dashboard/SiteVisitsPurchasesChart"),
  {
    loading: () => (
      <SkeletonWidget className="min-h-[320px] sm:min-h-[380px]" />
    ),
  },
);
const PlatformsGauge = dynamic(
  () => import("@/components/dashboard/PlatformsGauge"),
  { ssr: false, loading: () => <SkeletonWidget /> },
);
const PurchaseComparison = dynamic(
  () => import("@/components/dashboard/PurchaseComparison"),
  { ssr: false, loading: () => <SkeletonWidget /> },
);
const ProvincesAndCountriesCard = dynamic(
  () => import("@/components/dashboard/ProvincesAndCountriesCard"),
  {
    ssr: false,
    loading: () => (
      <SkeletonWidget className="min-h-[400px] sm:min-h-[450px] lg:h-full" />
    ),
  },
);
const SalesPerformanceBars = dynamic(
  () => import("@/components/dashboard/SalesPerformanceBars"),
  { ssr: false, loading: () => <SkeletonWidget /> },
);
const LatestCampaigns = dynamic(
  () => import("@/components/dashboard/LatestCampaigns"),
  { loading: () => <SkeletonWidget /> },
);
const AISalesAssistant = dynamic(
  () => import("@/components/dashboard/AISalesAssistant"),
  {
    loading: () => (
      <SkeletonWidget className="min-h-[200px] sm:min-h-[250px]" />
    ),
  },
);
const OccasionCalendar = dynamic(
  () => import("@/components/dashboard/OccasionCalendar"),
  {
    loading: () => (
      <SkeletonWidget className="min-h-[360px] sm:min-h-[420px]" />
    ),
  },
);

function PlatformsGaugeLazy() {
  const [value, setValue] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res: any = await clubApi.visitsPurchases();
        if (cancelled) return;
        setValue(Number(res?.salesPerformance?.value ?? 0));
      } catch {
        if (!cancelled) setError("دریافت عملکرد فروش ناموفق بود.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (value === null) {
    if (error) {
      return <div role="alert" className="flex min-h-[300px] items-center justify-center rounded-2xl border border-border-base bg-bg-panel-alt p-6 text-center text-sm text-danger">{error}</div>;
    }
    return <SkeletonWidget />;
  }
  return <PlatformsGauge value={value} />;
}

function DashboardContent() {
  const {
    loading,
    syncing,
    connected,
    connectionState,
    stats,
    refreshDashboard,
  } = useDashboardData();
  const [cooldownLeftMs, setCooldownLeftMs] = useState(0);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setCooldownLeftMs(Math.max(0, Number(localStorage.getItem(SYNC_COOLDOWN_KEY) || 0) - Date.now()));
    read(); const id = window.setInterval(read, 1000); return () => window.clearInterval(id);
  }, []);
  const handleManualSync = useCallback(async () => {
    if (syncing || cooldownLeftMs > 0) return;
    setSyncError(null);
    try {
      await refreshDashboard();
      localStorage.setItem(SYNC_COOLDOWN_KEY, String(Date.now() + SYNC_COOLDOWN_MS));
      setCooldownLeftMs(SYNC_COOLDOWN_MS);
    } catch (error: any) {
      setSyncError(error?.message || "همگام‌سازی انجام نشد");
    }
  }, [cooldownLeftMs, refreshDashboard, syncing]);

  const syncDisabled = syncing || cooldownLeftMs > 0;
  const syncButtonLabel = syncing
    ? "در حال همگام‌سازی..."
    : cooldownLeftMs > 0 ? formatCooldown(cooldownLeftMs) : "بروزرسانی داده";

  const kpis: CustomerKPI[] = [
    {
      title: "کل مشتریان",
      value: toFa(stats?.total_customers ?? 0),
      delta: `${(stats?.customer_growth_percent ?? 0) >= 0 ? "+" : "-"}${Math.abs(stats?.customer_growth_percent ?? 0)}`,
      ok: connected,
    },
    {
      title: "کل سفارشات",
      value: toFa(stats?.total_orders ?? 0),
      delta: `${(stats?.order_growth_percent ?? 0) >= 0 ? "+" : "-"}${Math.abs(stats?.order_growth_percent ?? 0)}`,
      ok: connected,
    },
    {
      title: "سفارشات این ماه",
      value: toFa(stats?.orders_this_month ?? 0),
      delta: `${(stats?.monthly_order_growth_percent ?? 0) >= 0 ? "+" : "-"}${Math.abs(stats?.monthly_order_growth_percent ?? 0)}`,
      ok: connected,
      note: "این ماه",
    },
    {
      title: "کل فروش",
      value: toFa(stats?.total_revenue ?? 0) + " تومان",
      delta: `${(stats?.revenue_growth_percent ?? 0) >= 0 ? "+" : "-"}${Math.abs(stats?.revenue_growth_percent ?? 0)}`,
      ok: connected,
    },
  ];

  return (
    <main className="w-full max-w-[100vw] space-y-4 overflow-x-hidden p-3 sm:p-4 lg:p-6">
      {!loading && connectionState === "disconnected" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-warn/30 bg-warn/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-bold text-warn">
            وب‌سایت شما متصل نیست. برای نمایش آمار واقعی، سایت وردپرس را متصل
            کنید.
          </p>
          <Button
            href="/server-connection"
            variant="pending"
            size="sm"
            hideIcon
            className="shrink-0 !bg-warn !text-white hover:!bg-warn/90"
          >
            اتصال سایت
          </Button>
        </div>
      )}
      {!loading && connectionState === "connected" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-success/30 bg-success/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-bold text-success">
            برای بروزرسانی داده‌ها روی دکمه روبه‌رو کلیک کنید.
          </p>
          <Button
            type="button"
            onClick={handleManualSync}
            disabled={syncDisabled}
            loading={syncing}
            variant="success"
            size="sm"
            icon={RefreshCw}
            hideIcon={syncing || cooldownLeftMs > 0}
            className="shrink-0 min-w-[8.5rem] !bg-success !text-white hover:!bg-success/90 disabled:!bg-success/60 disabled:!opacity-80"
          >
            {syncButtonLabel}
          </Button>
        </div>
      )}
      {syncError && <div className="rounded-2xl border border-danger/30 bg-danger/5 px-5 py-3 text-sm font-bold text-danger">{syncError}</div>}
      {!loading && connectionState === "connection_error" && (
        <div className="rounded-2xl border border-warn/30 bg-warn/5 px-5 py-4 text-sm font-bold text-warn">
          اطلاعات آخرین اتصال نمایش داده می‌شود؛ بررسی آنلاین سایت موقتاً ممکن
          نیست.
        </div>
      )}

      <ConnectionGate>
        <CustomerKPIs kpis={kpis} loading={loading} />
      </ConnectionGate>
      <ConnectionGate>
        <MetricsStatsCards />
      </ConnectionGate>
      <LazySection skeletonClassName="min-h-[200px] sm:min-h-[250px]">
        <ConnectionGate>
          <AISalesAssistant />
        </ConnectionGate>
      </LazySection>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <LazySection className="h-full">
            <ConnectionGate>
              <MembershipTiersDonut />
            </ConnectionGate>
          </LazySection>
        </div>
        <div className="lg:col-span-2">
          <LazySection className="h-full">
            <ConnectionGate>
              <SalesMembersSummary />
            </ConnectionGate>
          </LazySection>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="order-2 lg:order-1 lg:col-span-2">
          <LazySection
            className="h-full"
            skeletonClassName="min-h-[320px] sm:min-h-[380px]"
          >
            <ConnectionGate>
              <SiteVisitsPurchasesChart />
            </ConnectionGate>
          </LazySection>
        </div>
        <div className="order-1 lg:order-2 lg:col-span-1">
          <LazySection className="h-full">
            <ConnectionGate>
              <PlatformsGaugeLazy />
            </ConnectionGate>
          </LazySection>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="order-2 lg:order-1 lg:col-span-1">
          <LazySection className="h-full">
            <ConnectionGate>
              <PurchaseComparison />
            </ConnectionGate>
          </LazySection>
        </div>
        <div className="order-1 lg:order-2 lg:col-span-2">
          <LazySection
            className="h-full"
            skeletonClassName="min-h-[400px] sm:min-h-[450px] lg:h-full"
          >
            <ConnectionGate>
              <ProvincesAndCountriesCard />
            </ConnectionGate>
          </LazySection>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="order-2 lg:order-1 lg:col-span-2">
          <LazySection className="h-full">
            <ConnectionGate>
              <SalesPerformanceBars />
            </ConnectionGate>
          </LazySection>
        </div>
        <div className="order-1 lg:order-2 lg:col-span-1">
          <LazySection className="h-full">
            <ConnectionGate>
              <LatestCampaigns />
            </ConnectionGate>
          </LazySection>
        </div>
      </div>

      <LazySection skeletonClassName="min-h-[360px] sm:min-h-[420px]">
        <ConnectionGate>
          <OccasionCalendar />
        </ConnectionGate>
      </LazySection>
    </main>
  );
}

export default function Page() {
  return (
    <DashboardDataProvider>
      <DashboardContent />
    </DashboardDataProvider>
  );
}
