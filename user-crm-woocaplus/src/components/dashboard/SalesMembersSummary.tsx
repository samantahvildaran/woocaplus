"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, CalendarRange } from "lucide-react";
import WidgetChartBars from "../widgets/WidgetChartBars";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import { useDashboardLists } from "./DashboardDataContext";

const COLORS = { members: "#24543e", sales: "#fdb913" };

type PeriodType = "daily" | "monthly";

const periodOptions: DropdownOption[] = [
  { value: "daily", label: "روزانه", icon: CalendarDays },
  { value: "monthly", label: "ماهانه", icon: CalendarRange },
];

const tehranFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fa-IR", {
    ...options,
    timeZone: "Asia/Tehran",
  });

const faWeekday = tehranFormat({ weekday: "long" });
const faMonth = tehranFormat({ month: "long" });

const tehranKey = (d: Date, fields: Array<"year" | "month" | "day">) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);

  const values = Object.fromEntries(
    parts
      .filter((part) => fields.includes(part.type as "year" | "month" | "day"))
      .map((part) => [part.type, part.value]),
  );

  return fields.map((field) => values[field]).join("-");
};

const dayKey = (d: Date) => tehranKey(d, ["year", "month", "day"]);

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

function DropdownAction({
  value,
  onChange,
}: {
  value: PeriodType;
  onChange: (val: PeriodType) => void;
}) {
  return (
    <div className="w-36">
      <CustomDropdown
        options={periodOptions}
        value={value}
        onChange={(val) => onChange(val as PeriodType)}
        placeholder="بازه زمانی"
      />
    </div>
  );
}

function EmptyChartState({
  title,
  totalText,
  totalValue,
  dropdown,
  legends,
  message,
  className,
}: {
  title: string;
  totalText: string;
  totalValue: number;
  dropdown?: React.ReactNode;
  legends: Array<{ label: string; color: string }>;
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
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="order-2 flex flex-wrap items-center gap-4 text-sm text-text-secondary lg:order-1">
            {legends.map((legend) => (
              <div key={legend.label} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: legend.color }}
                />
                <span>{legend.label}</span>
              </div>
            ))}
          </div>

          <div className="order-1 text-right lg:order-2">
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

        <div className="shrink-0">{dropdown}</div>
      </div>

      <div className="flex min-h-[19rem] flex-1 items-center justify-center rounded-2xl border border-dashed border-border-base bg-bg-panel/60 px-6 py-10 text-center">
        <div>
          <p className="text-base font-medium text-text-secondary">
            داده‌ای برای این بازه ثبت نشده است
          </p>
          <p className="mt-2 text-sm text-text-muted">{message}</p>
        </div>
      </div>
    </div>
  );
}

export default function SalesMembersSummary({
  className,
}: {
  className?: string;
}) {
  const [period, setPeriod] = useState<PeriodType>("daily");
  const { customers, orders, listsLoading, listsLoaded, listsError } =
    useDashboardLists();

  const { dailyData, monthlyData } = useMemo(() => {
    const ordersByDay = new Map<string, number>();
    const membersByDay = new Map<string, number>();
    const ordersByMonth = new Map<string, number>();
    const membersByMonth = new Map<string, number>();

    const monthKey = (d: Date) => tehranKey(d, ["year", "month"]);

    for (const o of orders) {
      if (!o.dateCreated) continue;
      const d = new Date(o.dateCreated);
      ordersByDay.set(dayKey(d), (ordersByDay.get(dayKey(d)) || 0) + 1);
      ordersByMonth.set(monthKey(d), (ordersByMonth.get(monthKey(d)) || 0) + 1);
    }

    for (const c of customers) {
      if (!c.date_created) continue;
      const d = new Date(c.date_created);
      membersByDay.set(dayKey(d), (membersByDay.get(dayKey(d)) || 0) + 1);
      membersByMonth.set(
        monthKey(d),
        (membersByMonth.get(monthKey(d)) || 0) + 1,
      );
    }

    const dailyData = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        label: faWeekday.format(d),
        members: membersByDay.get(dayKey(d)) || 0,
        sales: ordersByDay.get(dayKey(d)) || 0,
      };
    });

    const monthlyData = Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - (11 - i));
      return {
        label: faMonth.format(d),
        members: membersByMonth.get(monthKey(d)) || 0,
        sales: ordersByMonth.get(monthKey(d)) || 0,
      };
    });

    return { dailyData, monthlyData };
  }, [customers, orders]);

  const currentData = period === "daily" ? dailyData : monthlyData;
  const totalSales = currentData.reduce((acc, d) => acc + d.sales, 0);
  const totalMembers = currentData.reduce((acc, d) => acc + d.members, 0);

  const growthPercentage = useMemo(() => {
    const half = Math.floor(currentData.length / 2);
    const firstHalf = currentData
      .slice(0, half)
      .reduce((acc, d) => acc + d.sales, 0);
    const secondHalf = currentData
      .slice(half)
      .reduce((acc, d) => acc + d.sales, 0);

    if (firstHalf === 0) return secondHalf > 0 ? "+۱۰۰٪" : "۰٪";

    const growth = ((secondHalf - firstHalf) / firstHalf) * 100;
    const sign = growth >= 0 ? "+" : "";
    return `${sign}${growth.toLocaleString("fa-IR", {
      maximumFractionDigits: 1,
    })}٪`;
  }, [currentData]);

  const hasActivity = currentData.some(
    (item) => item.members > 0 || item.sales > 0,
  );

  if (!listsLoading && listsLoaded && !listsError && !hasActivity) {
    return (
      <EmptyChartState
        title="خلاصه آمار فروش و اعضا"
        totalText={growthPercentage}
        totalValue={totalSales + totalMembers}
        dropdown={<DropdownAction value={period} onChange={setPeriod} />}
        legends={[
          { label: "تعداد اعضا باشگاه", color: COLORS.members },
          { label: "تعداد فروش", color: COLORS.sales },
        ]}
        message={
          period === "daily"
            ? "در ۷ روز اخیر، فروش یا عضو جدیدی برای نمایش ثبت نشده است."
            : "در ۱۲ ماه اخیر، فروش یا عضو جدیدی برای نمایش ثبت نشده است."
        }
        className={className}
      />
    );
  }

  return (
    <WidgetChartBars
      title="خلاصه آمار فروش و اعضا"
      totalText={growthPercentage}
      totalValue={totalSales + totalMembers}
      data={currentData}
      xKey="label"
      series={[
        { key: "members", label: "تعداد اعضا باشگاه", color: COLORS.members },
        { key: "sales", label: "تعداد فروش", color: COLORS.sales },
      ]}
      legendsOrder={["first", "second"]}
      dropdown={<DropdownAction value={period} onChange={setPeriod} />}
      loading={listsLoading || !listsLoaded}
      error={listsError}
      className={className}
    />
  );
}
