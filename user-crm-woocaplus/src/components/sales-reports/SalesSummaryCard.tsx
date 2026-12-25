"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Package,
  Truck,
  XCircle,
  RotateCcw,
  Trophy,
  Clock,
  CalendarRange,
} from "lucide-react";
import {
  periodLabels,
  periodDays,
  type PeriodType,
  type SalesSummary,
} from "@/data/sales-summary";
import { THEME_COLORS } from "@/constants/themeColors";
import { clubApi } from "@/lib/club-api";
import CustomerKPIs from "@/components/dashboard/CustomerKPIs";
import type { CustomerKPI } from "@/lib/woocaplus-api";
import CustomDropdown from "@/components/ui/CustomDropdown";
import ValidationError from "@/components/ui/ValidationError";
import PageHeader from "@/components/ui/PageHeader";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const formatCurrency = (amount: number) => {
  if (amount >= 1000000000) {
    return `${toFa(Math.round(amount / 1000000000))} میلیارد`;
  }
  if (amount >= 1000000) {
    return `${toFa(Math.round(amount / 1000000))} میلیون`;
  }
  return toFa(Math.round(amount || 0));
};

function emptySummary(): SalesSummary {
  return {
    kpi: {
      totalSales: 0,
      ordersCount: 0,
      averageOrderValue: 0,
      growthRate: 0,
      growthPositive: true,
      cancelRate: 0,
    },
    orderStatus: { processing: 0, shipped: 0, cancelled: 0, returned: 0 },
    topProducts: [],
  };
}

function OrderStatusCard({ data }: { data: SalesSummary["orderStatus"] }) {
  const total = data.processing + data.shipped + data.cancelled + data.returned;
  const items = [
    {
      label: "در حال پردازش",
      value: data.processing,
      icon: Clock,
      color: THEME_COLORS.info,
    },
    {
      label: "تکمیل‌شده",
      value: data.shipped,
      icon: Truck,
      color: THEME_COLORS.success,
    },
    {
      label: "لغو شده",
      value: data.cancelled,
      icon: XCircle,
      color: THEME_COLORS.danger,
    },
    {
      label: "مرجوعی",
      value: data.returned,
      icon: RotateCcw,
      color: THEME_COLORS.warn,
    },
  ];

  return (
    <div className="rounded-xl border border-border-base bg-bg-panel-alt p-5">
      <div className="mb-4 flex items-center gap-2">
        <Package size={20} style={{ color: THEME_COLORS.brand800 }} />
        <h3 className="text-[15px] font-semibold text-text-primary">
          وضعیت سفارش‌ها
        </h3>
        <span
          className="rounded-full px-2 py-0.5 text-xs font-bold"
          style={{
            backgroundColor: `${THEME_COLORS.brand800}15`,
            color: THEME_COLORS.brand800,
          }}
        >
          {toFa(total)}
        </span>
      </div>

      <div className="space-y-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: `${item.color}15`,
                      color: item.color,
                    }}
                  >
                    <Icon size={16} />
                  </div>
                  <span className="text-[13px] text-text-secondary">
                    {item.label}
                  </span>
                </div>
                <span className="text-[14px] font-bold text-text-primary">
                  {toFa(item.value)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-bg-page">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${total > 0 ? (item.value / total) * 100 : 0}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TopProductsCard({
  products,
}: {
  products: SalesSummary["topProducts"];
}) {
  const colors = [
    THEME_COLORS.brand800,
    THEME_COLORS.gold500,
    THEME_COLORS.info,
    THEME_COLORS.success,
    THEME_COLORS.warn,
  ];

  return (
    <div className="rounded-xl border border-border-base bg-bg-panel-alt p-5">
      <div className="mb-4 flex items-center gap-2">
        <Trophy size={20} style={{ color: THEME_COLORS.gold500 }} />
        <h3 className="text-[15px] font-semibold text-text-primary">
          محصولات برتر
        </h3>
      </div>

      {!products?.length ? (
        <p className="text-sm text-text-muted">
          در این بازه فروشی برای نمایش وجود ندارد.
        </p>
      ) : (
        <div className="space-y-3">
          {products.map((product, index) => {
            const color = colors[index % colors.length];
            return (
              <div
                key={product.id || `product-${index}`}
                className="rounded-xl border border-border-base bg-bg-page p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {toFa(index + 1)}
                    </span>
                    <span className="truncate text-[13px] font-medium text-text-primary">
                      {product.name}
                    </span>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold"
                    style={{
                      backgroundColor: `${THEME_COLORS.brand800}15`,
                      color: THEME_COLORS.brand800,
                    }}
                  >
                    {toFa(product.percentage)}٪
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg-panel">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(product.percentage) || 0))}%`,
                        background: color,
                      }}
                    />
                  </div>
                  <span className="mr-3 text-[12px] text-text-muted">
                    {formatCurrency(Number(product.sales) || 0)} تومان
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SalesSummaryCard() {
  const [activePeriod, setActivePeriod] = useState<PeriodType>("monthly");
  const [data, setData] = useState<SalesSummary>(emptySummary());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const days = periodDays[activePeriod];
        const to = new Date();
        const from = new Date(to.getTime() - days * 86400000);
        const res = (await clubApi.salesSummary({
          from: from.toISOString(),
          to: to.toISOString(),
        })) as SalesSummary;
        if (!cancelled) setData(res);
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "خطا در دریافت خلاصه فروش");
          setData(emptySummary());
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activePeriod]);

  const kpis: CustomerKPI[] = useMemo(() => {
    const growth = data.kpi.growthRate || 0;
    const sign = growth >= 0 ? "+" : "-";
    return [
      {
        title: "کل فروش",
        value: `${formatCurrency(data.kpi.totalSales)} تومان`,
        delta: `${sign}${Math.abs(growth)}`,
        ok: data.kpi.growthPositive,
        note: periodLabels[activePeriod],
      },
      {
        title: "کل سفارشات",
        value: `${toFa(data.kpi.ordersCount)} سفارش`,
        delta: "+0",
        ok: true,
      },
      {
        title: "میانگین هر سفارش",
        value: `${formatCurrency(data.kpi.averageOrderValue)} تومان`,
        delta: "+0",
        ok: true,
      },
      {
        title: "نرخ لغو سفارش",
        value: `${toFa(data.kpi.cancelRate)}٪`,
        delta: data.kpi.cancelRate > 5 ? `-${data.kpi.cancelRate}` : "+0",
        ok: data.kpi.cancelRate <= 5,
      },
    ];
  }, [data, activePeriod]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="خلاصه گزارش فروش"
        subtitle="نمای کلی عملکرد فروش بر اساس داده واقعی فروشگاه"
        actions={
          <div className="w-44">
            <CustomDropdown
              label=""
              placeholder="بازه زمانی"
              value={activePeriod}
              onChange={(v) => setActivePeriod(v as PeriodType)}
              options={[
                {
                  value: "weekly",
                  label: periodLabels.weekly,
                  icon: CalendarRange,
                },
                {
                  value: "monthly",
                  label: periodLabels.monthly,
                  icon: CalendarRange,
                },
                {
                  value: "quarterly",
                  label: periodLabels.quarterly,
                  icon: CalendarRange,
                },
              ]}
            />
          </div>
        }
      />

      <ValidationError
        show={!!error}
        message={error || ""}
        type="error"
        position="inline"
        onClose={() => setError(null)}
      />

      <CustomerKPIs kpis={kpis} loading={loading} />

      {!loading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <OrderStatusCard data={data.orderStatus} />
          <TopProductsCard products={data.topProducts} />
        </div>
      )}
    </div>
  );
}
