"use client";

import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { clubApi } from "@/lib/club-api";
import { SkeletonWidget } from "@/components/ui/Skeleton";

const COLORS = {
  primary: "#24543e",
  muted: "#fdb913",
};

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

function formatFa(n: number) {
  return new Intl.NumberFormat("fa-IR").format(n);
}

function Card({
  children,
  className,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-xl border border-border-base bg-bg-panel-alt p-4 md:flex",
        className,
      )}
    >
      {children}
    </div>
  );
}

function HeaderFa({
  total = 0,
  growth = "۰٪",
}: {
  total?: number;
  growth?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between" dir="rtl">
      <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted sm:gap-5 sm:text-sm">
        <div className="flex items-center gap-1.5">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: COLORS.muted }}
          />
          <span>بازدید از سایت</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: COLORS.primary }}
          />
          <span>خرید</span>
        </div>
      </div>

      <div className="shrink-0 text-left">
        <div className="text-xs text-text-muted">کل خریدها</div>
        <div className="mt-1 flex items-center justify-end gap-1.5 sm:gap-2">
          <span className="text-xs font-semibold text-brand sm:text-sm">
            {growth !== "۰٪" && growth !== "0٪" && !growth.startsWith("-")
              ? "+"
              : ""}
            {growth}
          </span>
          <svg
            className="h-3 w-3 text-brand sm:h-4 sm:w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 17l6-6 4 4 7-7"
            />
            <path strokeWidth="2" strokeLinecap="round" d="M21 7h-5M21 7v5" />
          </svg>
          <span className="text-xl font-extrabold text-text-primary sm:text-2xl">
            {formatFa(total)}
          </span>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div
      className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-border-base bg-bg-panel/60 px-6 py-10 text-center"
      dir="rtl"
    >
      <div>
        <p className="text-base font-medium text-text-secondary">{title}</p>
        <p className="mt-2 text-sm text-text-muted">{message}</p>
      </div>
    </div>
  );
}

function TooltipFa({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string;
  payload?: any[];
}) {
  if (!active) return null;
  return (
    <div
      className="rounded-xl border border-border-base bg-bg-panel-hard text-text-primary shadow-xl shadow-brand/10 backdrop-blur-2xl"
      dir="rtl"
    >
      <div className="rounded-t-xl bg-bg-header-alt px-2.5 py-2 text-center text-xs font-semibold text-text-secondary">
        {label}
      </div>
      <div className="px-3 py-2 text-xs">
        {payload?.map((item: any, idx: number) => (
          <div key={idx} className="flex items-center gap-2 py-1.5">
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full"
              style={{ background: item.stroke }}
            />
            <span className="text-text-primary">
              {item.dataKey === "purchases" ? "خرید" : "بازدید از سایت"}:{" "}
              <span className="font-medium">
                {formatFa(Number(item.value))}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Dot({ cx, cy, color }: any) {
  return (
    <svg
      x={cx - 7}
      y={cy - 9}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        fill={color}
        stroke="bg-bg-panel-alt"
        strokeWidth="3"
      />
    </svg>
  );
}

type SeriesRow = {
  month: string;
  monthLabel: string;
  visits: number;
  purchases: number;
};

export default function SiteVisitsPurchasesChart({
  className,
}: {
  className?: string;
}) {
  const [chartData, setChartData] = useState<SeriesRow[]>([]);
  const [total, setTotal] = useState(0);
  const [growth, setGrowth] = useState("۰٪");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res: any = await clubApi.visitsPurchases();
        if (cancelled) return;

        const series: SeriesRow[] = (res?.series || []).map((r: any) => ({
          month: r.month,
          monthLabel: r.monthLabel,
          visits: Number(r.visits || 0),
          purchases: Number(r.purchases || 0),
        }));

        setChartData(series);
        setTotal(Number(res?.totals?.purchases || 0));
        const g = Number(res?.totals?.purchasesGrowth || 0);
        setGrowth(
          `${g.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪`,
        );
      } catch {
        if (!cancelled) {
          setChartData([]);
          setTotal(0);
          setGrowth("۰٪");
          setError("دریافت آمار بازدید و خرید ناموفق بود.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <Card className={cn("lg:h-[26rem]", className)}>
        <SkeletonWidget className="min-h-[280px]" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={cn("lg:h-[26rem]", className)}>
        <HeaderFa total={total} growth={growth} />
        <EmptyState
          title="داده‌ای برای این دوره در دسترس نیست"
          message={error}
        />
      </Card>
    );
  }

  const hasActivity = chartData.some(
    (row) => row.visits > 0 || row.purchases > 0,
  );

  if (!hasActivity) {
    return (
      <Card className={cn("lg:h-[26rem]", className)}>
        <HeaderFa total={total} growth={growth} />
        <EmptyState
          title="داده‌ای برای این دوره ثبت نشده است"
          message="هنوز آماری از بازدید سایت یا خریدها برای نمایش وجود ندارد."
        />
      </Card>
    );
  }

  return (
    <Card className={cn("lg:h-[26rem]", className)}>
      <HeaderFa total={total} growth={growth} />

      <div
        className="custom-scrollbar w-full flex-1 overflow-x-auto overflow-y-hidden"
        dir="rtl"
      >
        <div className="h-[18rem] w-full min-w-[700px] pt-4 lg:h-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 10, bottom: 35 }}
              className="[&_.recharts-cartesian-axis-tick-value]:text-xs [&_.recharts-cartesian-axis-tick-value]:text-text-muted"
            >
              <defs>
                <linearGradient id="gradPurchases" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={COLORS.primary}
                    stopOpacity={0.18}
                  />
                  <stop
                    offset="100%"
                    stopColor={COLORS.primary}
                    stopOpacity={0.03}
                  />
                </linearGradient>
                <linearGradient id="gradVisits" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={COLORS.muted}
                    stopOpacity={0.16}
                  />
                  <stop
                    offset="100%"
                    stopColor={COLORS.muted}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="8 10"
                strokeOpacity={0.38}
                vertical={false}
                className="stroke-border-panel"
              />
              <XAxis
                dataKey="monthLabel"
                axisLine={false}
                tickLine={false}
                tickMargin={16}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickMargin={16}
                tickFormatter={(v) => formatFa(Number(v))}
                width={50}
              />
              <Tooltip
                content={<TooltipFa />}
                cursor={{
                  stroke: "rgba(255,255,255,0.1)",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
              />

              <Area
                type="monotone"
                dataKey="purchases"
                stroke={COLORS.primary}
                strokeWidth={3.5}
                fill="url(#gradPurchases)"
                dot={<Dot color={COLORS.primary} />}
                activeDot={<Dot color={COLORS.primary} />}
              />
              <Area
                type="monotone"
                dataKey="visits"
                stroke={COLORS.muted}
                strokeWidth={3}
                fill="url(#gradVisits)"
                dot={<Dot color={COLORS.muted} />}
                activeDot={<Dot color={COLORS.muted} />}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
