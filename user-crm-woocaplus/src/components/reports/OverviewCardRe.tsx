"use client";
import Button from "@/components/ui/Button";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { SlidersHorizontal } from "lucide-react";

type Pt = { name: string; value: number };

const toFa = (n: number) =>
  Number(n || 0).toLocaleString("fa-IR", { maximumFractionDigits: 2 });

export default function OverviewCardRe({
  title,
  color = "#3b82f6",
  data,
}: {
  title: string;
  color?: string;
  fill?: string;
  data: Pt[];
}) {
  const gradId = `grad-${title.replace(/\s+/g, "-")}`;
  const total = data.reduce((s, d) => s + Number(d.value || 0), 0);
  const last = Number(data[data.length - 1]?.value || 0);
  const prev = Number(data[data.length - 2]?.value || 0);
  const change =
    prev > 0 ? ((last - prev) / prev) * 100 : last > 0 ? 100 : 0;
  const maxY = Math.max(...data.map((d) => Number(d.value || 0)), 1);

  return (
    <div className="min-h-[250px] rounded-2xl border border-border-base bg-bg-panel p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-base font-bold text-text-primary">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
          {title}
        </div>
        <Button type="button" aria-label={`فیلتر ${title}`} variant="secondary" size="icon" hideIcon className="h-9 w-9 rounded-xl p-1.5">
          <SlidersHorizontal size={16} />
        </Button>
      </div>

      <div className="mb-2 text-center text-xs text-text-muted">
        مجموع دوره{" "}<span className="font-semibold text-text-primary">{toFa(total)}</span>
        {data.length > 1 && (
          <>
            {" · "}
            تغییر آخر{" "}
            <span
              className="font-semibold"
              style={{ color: change >= 0 ? "#10b981" : "#dc2626" }}
            >
              {toFa(Math.round(change * 10) / 10)}٪
            </span>
          </>
        )}
      </div>

      {total === 0 ? (
        <div className="flex h-[170px] items-center justify-center rounded-xl border border-dashed border-border-base bg-bg-panel-hard text-xs text-text-muted">
          داده‌ای برای این دوره ثبت نشده است
        </div>
      ) : <div className="h-[170px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>

            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#a7b7b0" }}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#a7b7b0" }}
              domain={[0, Math.ceil(maxY * 1.1) || 1]}
            />

            <Tooltip
              contentStyle={{
                fontSize: 12,
                borderRadius: "12px",
                border: "1px solid var(--token-border-base)",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                backgroundColor: "var(--p-tooltip-bg)",
                color: "var(--token-text-primary)",
              }}
              cursor={{ stroke: color, strokeDasharray: "3 3" }}
              formatter={(value: number) => [toFa(value), title]}
            />

            <CartesianGrid vertical={false} stroke="var(--token-border-base)" strokeDasharray="4 4" opacity={0.35} />

            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              fill={`url(#${gradId})`}
              strokeWidth={3}
              dot={{ r: 4, fill: color, stroke: "#14251f", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: color, stroke: "#ffffff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>}
    </div>
  );
}
