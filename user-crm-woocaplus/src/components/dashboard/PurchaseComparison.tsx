"use client";

import { useState, useCallback, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from "recharts";
import { useDashboardLists } from "./DashboardDataContext";
import { SkeletonWidget } from "@/components/ui/Skeleton";

// برچسب فارسی وضعیت سفارش‌ها
const STATUS_LABELS: Record<string, string> = {
  completed: "تکمیل‌شده",
  processing: "در حال پردازش",
  "on-hold": "در انتظار",
  pending: "در انتظار پرداخت",
  cancelled: "لغوشده",
  refunded: "مرجوعی",
  failed: "ناموفق",
};

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

const COLORS = ["#24543e", "#fdb913", "#e3d46f", "#9ca3af"];

const SHADOW_SOFT = "rgba(107,114,128,0.25)"; 
const SHADOW_SLICE = "rgba(107,114,128,0.22)";

function WidgetCard({
  title,
  titleClassName,
  headerClassName,
  className,
  children,
}: {
  title: string;
  titleClassName?: string;
  headerClassName?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-base bg-bg-panel-alt p-5",
        className
      )}
    >
      <div
        className={cn(
          "mb-4 flex items-center justify-between",
          headerClassName
        )}
      >
        <h2
          className={cn(
            "text-base font-semibold text-text-primary",
            titleClassName
          )}
        >
          {title}
        </h2>
      </div>
      {children}
    </div>
  );
}

function Detail({
  color,
  value,
  text,
}: {
  color: string;
  value: number;
  text: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border-row py-3 last:border-b-0">
      <div className="flex items-center gap-1.5">
        <span style={{ background: color }} className="block h-3 w-3 rounded" />
        <p className="text-sm text-text-muted">{text}</p>
      </div>
      <div
        style={{ borderColor: color }}
        className="flex h-6 w-9 flex-shrink-0 items-center justify-center rounded-full border-2"
      >
        <span className="text-xs font-semibold text-text-primary">
          {value}٪
        </span>
      </div>
    </div>
  );
}

const renderActiveShape = (props: any) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, outerRadius, startAngle, endAngle, midAngle } = props;
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius - 100) * cos;
  const sy = cy + (outerRadius - 100) * sin;

  return (
    <Sector
      cx={sx}
      cy={sy}
      cornerRadius={5}
      innerRadius={50}
      outerRadius={120}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={props.fill}
    />
  );
};

export default function PurchaseComparison({
  className,
}: {
  className?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const { orders, listsLoading, listsLoaded, listsError } = useDashboardLists();

  const { chartData, totalOrders } = useMemo(() => {
    const counts = new Map<string, number>();

    for (const o of orders) {
      const label = STATUS_LABELS[o.status || ""] || "سایر";
      counts.set(label, (counts.get(label) || 0) + 1);
    }

    const total = orders.length;

    // درصد هر وضعیت از کل سفارش‌ها (۴ وضعیت پرتکرار)
    const chartData = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({
        name,
        value: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

    return { chartData, totalOrders: total };
  }, [orders]);

  const onMouseOver = useCallback((_: any, index: number) => {
    setActiveIndex(index);
  }, []);

  const onMouseLeave = useCallback(() => {
    setActiveIndex(0);
  }, []);

  if (listsLoading || !listsLoaded) return <SkeletonWidget className={className} />;
  if (listsError) return <WidgetCard title="مقایسه خریدها" className={className}><p role="alert" className="text-center text-sm text-danger">{listsError}</p></WidgetCard>;
  if (chartData.length === 0) return <WidgetCard title="مقایسه خریدها" className={className}><p className="text-center text-sm text-text-muted">اطلاعاتی برای نمایش یافت نشد.</p></WidgetCard>;

  return (
    <WidgetCard
      title="مقایسه خریدها"
      titleClassName="text-gray-800 sm:text-lg font-inter"
      headerClassName="items-center"
      className={cn("@container h-full", className)}
    >
      <div className="h-full items-center gap-4 @sm:flex">
        <div className="relative h-[300px] w-full @sm:w-3/5 @sm:py-3">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-[220px] w-[220px] rounded-full bg-border-panel/60 blur-xl" />
          </div>

          <div className="absolute inset-1/2 h-20 w-20 translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed bg-bg-panel-alt shadow-inner border-border-base" />

          <ResponsiveContainer width="100%" height="100%">
            <PieChart className="relative z-10 [&_.recharts-layer:focus]:outline-none [&_.recharts-sector:focus]:outline-none">
              <Pie
                activeIndex={activeIndex}
                data={chartData}
                cornerRadius={10}
                innerRadius={55}
                outerRadius={100}
                paddingAngle={5}
                stroke="rgba(0,0,0,0)"
                dataKey="value"
                activeShape={renderActiveShape}
                onMouseOver={onMouseOver}
                onMouseLeave={onMouseLeave}
                style={{
                  filter: `drop-shadow(0 10px 18px ${SHADOW_SOFT})`,
                }}
              >
                {chartData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                    style={{
                      filter: `drop-shadow(0 6px 10px ${SHADOW_SLICE})`,
                    }}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="@sm:w-2/5 @sm:ps-2">
          <div className="mb-4 mt-1">
            <div className="mb-1.5 text-sm text-text-muted">کل سفارش‌ها</div>
            <h2 className="text-2xl font-bold text-text-primary">
              {totalOrders.toLocaleString("fa-IR")}
            </h2>
          </div>

          <div>
            {chartData.map((item, index) => (
              <Detail
                key={item.name}
                color={COLORS[index % COLORS.length]}
                value={item.value}
                text={item.name}
              />
            ))}
          </div>
        </div>
      </div>
    </WidgetCard>
  );
}
