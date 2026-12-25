"use client";

import React, { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboardLists } from "./DashboardDataContext";

const faMonth = new Intl.DateTimeFormat("fa-IR", { month: "long" });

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
        // اضافه شدن w-full و overflow-hidden برای جلوگیری از بزرگ شدن عرض کل صفحه
        "rounded-xl border border-border-base bg-bg-panel-alt p-4 w-full hidden md:flex overflow-hidden flex-col",
        className,
      )}
    >
      {children}
    </div>
  );
}

function HeaderFa({
  onRangeChange,
  total = 2834,
  growth = "۳۲٫۴۰٪",
}: {
  onRangeChange: (v: string) => void;
  total?: number;
  growth?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between" dir="rtl">
      <div className="flex items-center gap-6">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-text-muted text-xs sm:text-sm">
          <div className="flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: COLORS.muted }}
            />
            <span>مشتریان عادی</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: COLORS.primary }}
            />
            <span>مشتریان عضو باشگاه</span>
          </div>
        </div>
      </div>

      <div className="text-left shrink-0">
        <div className="text-xs text-text-muted">مشتریان عضو</div>
        <div className="mt-1 flex items-center justify-end gap-1.5 sm:gap-2">
          <span className="text-xs sm:text-sm font-semibold text-brand">
            +{growth}
          </span>
          <svg
            className="h-3 w-3 sm:h-4 sm:w-4 text-brand"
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
          <span className="text-xl sm:text-2xl font-extrabold text-text-primary">
            {formatFa(total)}
          </span>
        </div>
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
      className="
        rounded-xl border border-border-base bg-bg-panel-hard text-text-primary 
        shadow-xl shadow-brand/10 backdrop-blur-2xl
      "
      dir="rtl"
    >
      <div className="bg-bg-header-alt px-2.5 py-2 text-center text-xs font-semibold text-text-secondary rounded-t-xl">
        {label}
      </div>
      <div className="px-3 py-2 text-xs">
        {payload?.map((item: any, idx: number) => (
          <div key={idx} className="flex items-center gap-2 py-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full shrink-0"
              style={{ background: item.stroke }}
            />
            <span className="text-text-primary">
              {item.dataKey === "clubMembers"
                ? "مشتریان عضو باشگاه"
                : "مشتریان عادی"}
              :{" "}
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

export default function PatientAppointmentFaJalali({
  className,
}: {
  className?: string;
}) {
  const { customers } = useDashboardLists();

  const { chartData, total, growth } = useMemo(() => {
    // مشتریان ثبت‌شده در هر یک از ۱۲ ماه اخیر؛
    // عضو باشگاه = حداقل یک سفارش، عادی = بدون سفارش
    const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
    const club = new Map<string, number>();
    const regular = new Map<string, number>();

    for (const c of customers) {
      if (!c.date_created) continue;
      const k = monthKey(new Date(c.date_created));
      if ((c.order_count || 0) > 0) {
        club.set(k, (club.get(k) || 0) + 1);
      } else {
        regular.set(k, (regular.get(k) || 0) + 1);
      }
    }

    const chartData = Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - (11 - i));
      const k = monthKey(d);
      return {
        month: faMonth.format(d),
        clubMembers: club.get(k) || 0,
        regularCustomers: regular.get(k) || 0,
      };
    });

    const total = customers.filter((c) => (c.order_count || 0) > 0).length;

    const thisMonth = chartData[11];
    const lastMonth = chartData[10];
    const prev = lastMonth.clubMembers;
    const curr = thisMonth.clubMembers;
    const growthNum = prev > 0 ? ((curr - prev) / prev) * 100 : curr > 0 ? 100 : 0;
    const growth = `${growthNum.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪`;

    return { chartData, total, growth };
  }, [customers]);

  function handleRangeChange(v: string) {
    void v;
  }

  return (
    <Card className={cn("lg:h-[26rem]", className)}>
      <HeaderFa onRangeChange={handleRangeChange} total={total} growth={growth} />

      {/* بخش اسکرول که به درستی مدیریت شده تا والد خود را نشکند */}
      <div
        className="w-full flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar"
        dir="rtl"
      >
        {/* اعمال min-w-[700px] باعث اسکرول در موبایل می‌شود، h-full برای پر کردن فضای والد */}
        <div className="min-w-[700px] w-full h-[18rem] lg:h-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              // افزایش margin bottom به 35 برای جلوگیری از بریده شدن متن‌های محور X
              margin={{ top: 10, right: 10, left: 10, bottom: 35 }}
              className="[&_.recharts-cartesian-axis-tick-value]:text-text-muted [&_.recharts-cartesian-axis-tick-value]:text-xs"
            >
              <defs>
                <linearGradient id="gradPrimary" x1="0" y1="0" x2="0" y2="1">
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
                <linearGradient id="gradMuted" x1="0" y1="0" x2="0" y2="1">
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
                vertical={false} // معمولا در این نوع نمودارها خطوط عمودی رو حذف میکنن برای زیبایی بیشتر (اختیاری)
                className="stroke-border-panel"
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tickMargin={16}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickMargin={16}
                tickFormatter={(v) => formatFa(Number(v))}
                width={50} // ثابت کردن عرض محور Y برای جلوگیری از پرش نمودار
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
                dataKey="clubMembers"
                stroke={COLORS.primary}
                strokeWidth={3.5}
                fill="url(#gradPrimary)"
                dot={<Dot color={COLORS.primary} />}
                activeDot={<Dot color={COLORS.primary} />}
              />
              <Area
                type="monotone"
                dataKey="regularCustomers"
                stroke={COLORS.muted}
                strokeWidth={3}
                fill="url(#gradMuted)"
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
