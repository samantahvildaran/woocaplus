// components/campaigns/CampaignCharts.tsx
"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Target, Users, TrendingUp, ShoppingCart, Wallet } from "lucide-react";
import type { CampaignRow } from "@/data/campaigns";

const toFa = (n: number) => n.toLocaleString("fa-IR");
const fmtRate = (r: number) => `${(r * 100).toFixed(1)}٪`;

const CHART_COLORS = ["#10b981", "#f59e0b", "#6b7280", "#ef4444", "#3b82f6"];

interface CampaignChartsProps {
  data: CampaignRow[];
}

export default function CampaignCharts({ data }: CampaignChartsProps) {
  const chartData = useMemo(() => {
    const statusCount: Record<string, number> = {};
    const typeCount: Record<string, number> = {};
    let totalParticipants = 0;
    let totalConversion = 0;
    let totalPurchases = 0;
    let totalDiscountAmount = 0;

    data.forEach((c) => {
      statusCount[c.status] = (statusCount[c.status] || 0) + 1;
      typeCount[c.type] = (typeCount[c.type] || 0) + 1;
      totalParticipants += c.participantsTotal;
      totalConversion += c.conversionRate;
      totalPurchases += c.totalPurchases || 0;
      totalDiscountAmount += c.totalDiscountAmount || 0;
    });

    const statusData = Object.entries(statusCount).map(([name, value]) => ({
      name,
      value,
    }));
    const typeData = Object.entries(typeCount).map(([name, value]) => ({
      name,
      value,
    }));
    const participantsData = data.map((c) => ({
      name: c.name.length > 12 ? c.name.slice(0, 12) + "..." : c.name,
      شرکت‌کننده: c.participantsTotal,
      خرید: c.totalPurchases || 0,
    }));

    return {
      statusData,
      typeData,
      participantsData,
      summary: {
        total: data.length,
        participants: totalParticipants,
        avgConversion: data.length > 0 ? totalConversion / data.length : 0,
        totalPurchases,
        totalDiscountAmount,
      },
    };
  }, [data]);

  return (
    <div id="campaign-charts" className="space-y-6 p-6 bg-bg-panel-alt">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10">
              <Target size={18} className="text-brand" />
            </div>
            <span className="text-[12px] text-text-muted">تعداد کمپین</span>
          </div>
          <div className="text-xl font-bold text-text-primary">
            {toFa(chartData.summary.total)}
          </div>
        </div>
        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10">
              <Users size={18} className="text-success" />
            </div>
            <span className="text-[12px] text-text-muted">شرکت‌کنندگان</span>
          </div>
          <div className="text-xl font-bold text-text-primary">
            {toFa(chartData.summary.participants)}
          </div>
        </div>
        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-info/10">
              <TrendingUp size={18} className="text-info" />
            </div>
            <span className="text-[12px] text-text-muted">میانگین تبدیل</span>
          </div>
          <div className="text-xl font-bold text-text-primary">
            {fmtRate(chartData.summary.avgConversion)}
          </div>
        </div>
        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warn/10">
              <ShoppingCart size={18} className="text-warn" />
            </div>
            <span className="text-[12px] text-text-muted">کل خریدها</span>
          </div>
          <div className="text-xl font-bold text-text-primary">
            {toFa(chartData.summary.totalPurchases)}
          </div>
        </div>
        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-danger/10">
              <Wallet size={18} className="text-danger" />
            </div>
            <span className="text-[12px] text-text-muted">مبلغ تخفیف</span>
          </div>
          <div className="text-lg font-bold text-text-primary">
            {toFa(chartData.summary.totalDiscountAmount)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <h3 className="mb-4 text-[15px] font-semibold text-text-primary">
            توزیع بر اساس وضعیت
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} (${(percent * 100).toFixed(0)}٪)`
                  }
                  labelLine={false}
                >
                  {chartData.statusData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => toFa(value)}
                  contentStyle={{
                    fontFamily: "inherit",
                    borderRadius: "12px",
                    border: "1px solid var(--border-base)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border-base bg-bg-panel p-4">
          <h3 className="mb-4 text-[15px] font-semibold text-text-primary">
            توزیع بر اساس نوع
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.typeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} (${(percent * 100).toFixed(0)}٪)`
                  }
                  labelLine={false}
                >
                  {chartData.typeData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => toFa(value)}
                  contentStyle={{
                    fontFamily: "inherit",
                    borderRadius: "12px",
                    border: "1px solid var(--border-base)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border-base bg-bg-panel p-4 lg:col-span-2">
          <h3 className="mb-4 text-[15px] font-semibold text-text-primary">
            مقایسه شرکت‌کنندگان و خریدها
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.participantsData} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-base)"
                />
                <XAxis type="number" tickFormatter={(v) => toFa(v)} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={100}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value: number) => toFa(value)}
                  contentStyle={{
                    fontFamily: "inherit",
                    borderRadius: "12px",
                    border: "1px solid var(--border-base)",
                  }}
                />
                <Legend />
                <Bar
                  dataKey="شرکت‌کننده"
                  fill="#3b82f6"
                  radius={[0, 4, 4, 0]}
                />
                <Bar dataKey="خرید" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
