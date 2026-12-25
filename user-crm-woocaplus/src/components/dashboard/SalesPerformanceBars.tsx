"use client";

import React, { useMemo } from "react";
import WidgetChartBars from "../widgets/WidgetChartBars";
import { useDashboardLists } from "./DashboardDataContext";

const COLORS = { value: "#24543e", target: "#fdb913" };

const faWeekday = new Intl.DateTimeFormat("fa-IR", {
  weekday: "long",
  timeZone: "Asia/Tehran",
});

const dayKey = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);

  const values = Object.fromEntries(
    parts
      .filter((part) => ["year", "month", "day"].includes(part.type))
      .map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
};

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

function EmptyChartState({
  title,
  totalText,
  totalValue,
  message,
  className,
}: {
  title: string;
  totalText: string;
  totalValue: number;
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt p-5 shadow-sm",
        className,
      )}
      dir="rtl"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-4 text-sm text-text-secondary">
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: COLORS.value }}
            />
            <span>مقدار</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: COLORS.target }}
            />
            <span>هدف</span>
          </div>
        </div>

        <div className="text-right">
          <h3 className="text-lg font-bold text-text-primary">{title}</h3>
          <div className="mt-2 flex items-center justify-end gap-2">
            <span className="text-sm font-semibold text-brand">
              {totalText}
            </span>
            <span className="text-2xl font-extrabold text-text-primary">
              {totalValue.toLocaleString("fa-IR")}
            </span>
          </div>
        </div>
      </div>

      <div className="flex min-h-[19rem] flex-1 items-center justify-center rounded-2xl border border-dashed border-border-base bg-bg-panel/60 px-6 py-10 text-center">
        <div>
          <p className="text-base font-medium text-text-secondary">
            داده‌ای برای این دوره ثبت نشده است
          </p>
          <p className="mt-2 text-sm text-text-muted">{message}</p>
        </div>
      </div>
    </div>
  );
}

export default function SalesPerformanceBars({
  className,
}: {
  className?: string;
}) {
  const { orders, listsLoading, listsLoaded, listsError } = useDashboardLists();

  const { data, weeklyTotal, growthText } = useMemo(() => {
    const countByDay = new Map<string, number>();

    for (const o of orders) {
      if (!o.dateCreated) continue;
      const k = dayKey(new Date(o.dateCreated));
      countByDay.set(k, (countByDay.get(k) || 0) + 1);
    }

    const data = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const value = countByDay.get(dayKey(d)) || 0;

      let past = 0;
      for (let w = 1; w <= 4; w++) {
        const pd = new Date(d);
        pd.setDate(pd.getDate() - 7 * w);
        past += countByDay.get(dayKey(pd)) || 0;
      }
      const target = Math.round(past / 4);

      return { روز: faWeekday.format(d), مقدار: value, هدف: target };
    });

    const weeklyTotal = data.reduce((a, d) => a + d.مقدار, 0);
    const targetTotal = data.reduce((a, d) => a + d.هدف, 0);

    let growthText = "۰٪";
    if (targetTotal > 0) {
      const growth = ((weeklyTotal - targetTotal) / targetTotal) * 100;
      const sign = growth >= 0 ? "+" : "";
      growthText = `${sign}${growth.toLocaleString("fa-IR", {
        maximumFractionDigits: 1,
      })}٪`;
    } else if (weeklyTotal > 0) {
      growthText = "+۱۰۰٪";
    }

    return { data, weeklyTotal, growthText };
  }, [orders]);

  const hasActivity = data.some((item) => item.مقدار > 0 || item.هدف > 0);

  if (!listsLoading && listsLoaded && !listsError && !hasActivity) {
    return (
      <EmptyChartState
        title="عملکرد فروش هفتگی"
        totalText={growthText}
        totalValue={weeklyTotal}
        message="در ۷ روز اخیر، داده‌ای از فروش یا هدف قابل محاسبه برای نمایش ثبت نشده است."
        className={className}
      />
    );
  }

  return (
    <WidgetChartBars
      title="عملکرد فروش هفتگی"
      totalText={growthText}
      totalValue={weeklyTotal}
      data={data}
      xKey="روز"
      series={[
        { key: "مقدار", label: "مقدار", color: COLORS.value },
        { key: "هدف", label: "هدف", color: COLORS.target },
      ]}
      legendsOrder={["first", "second"]}
      loading={listsLoading || !listsLoaded}
      error={listsError}
      className={className}
    />
  );
}
