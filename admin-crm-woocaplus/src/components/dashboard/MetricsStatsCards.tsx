// components/dashboard/MetricsStatsCards.tsx
"use client";

import { useState, useEffect } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ChevronUp, ChevronDown } from "lucide-react";
import { analyticsApi } from "@/lib/api-client";
import { Loader2 } from "lucide-react";

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

function TrendingUpIcon({ className }: { className?: string }) {
  return <ChevronUp className={className} />;
}

function TrendingDownIcon({ className }: { className?: string }) {
  return <ChevronDown className={className} />;
}

function MetricCard({
  title,
  metric,
  chart,
  increased,
  value,
  children,
  className,
}: {
  title: string;
  metric: string;
  chart: React.ReactNode;
  increased: boolean;
  value: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 transition-all hover:shadow-lg hover:shadow-blue-500/5 dark:border-[#1e1e1e]/50 dark:bg-[#161616]",
        className,
      )}
    >
      <div className="flex flex-col">
        <h3 className="mb-2 text-sm font-normal text-gray-500 dark:text-gray-500">
          {title}
        </h3>
        <p className="mb-3 text-2xl font-bold text-gray-900 dark:text-white">
          {metric}
        </p>
        {children}
        <p className="flex items-center text-xs leading-none text-gray-500 dark:text-gray-500">
          <span
            className={cn(
              "ml-1.5 inline-flex items-center font-semibold",
              increased ? "text-[#10b981]" : "text-red-500",
            )}
          >
            {increased ? (
              <TrendingUpIcon className="ml-0.5 h-3.5 w-3.5" />
            ) : (
              <TrendingDownIcon className="ml-0.5 h-3.5 w-3.5" />
            )}
            {value}٪
          </span>
          <span>{increased ? "افزایش" : "کاهش"} ماه گذشته</span>
        </p>
      </div>
      <div className="h-16 w-32 flex-shrink-0">{chart}</div>
    </div>
  );
}

interface PackageStat {
  name: string;
  count: number;
  color: string;
  percent: number;
  increased: boolean;
  changeValue: string;
}

const COLORS = ["#f59e0b", "#3b82f6", "#10b981", "#8b5cf6"];

export default function MetricsStatsCards({
  className,
}: {
  className?: string;
}) {
  const [stats, setStats] = useState<PackageStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        setLoading(true);
        const result = await analyticsApi.getSummary();
        if (result.success && result.data) {
          const total =
            (result.data.pro_package || 0) +
            (result.data.standard_package || 0) +
            (result.data.demo_package || 0) +
            (result.data.no_package || 0);

          const items = [
            {
              name: "پلن حرفه‌ای",
              count: result.data.pro_package || 0,
              color: COLORS[0],
            },
            {
              name: "پنل استاندارد",
              count: result.data.standard_package || 0,
              color: COLORS[1],
            },
            {
              name: "دموی 10 روزه",
              count: result.data.demo_package || 0,
              color: COLORS[2],
            },
            {
              name: "بدون پکیج",
              count: result.data.no_package || 0,
              color: COLORS[3],
            },
          ];

          setStats(
            items.map((item) => ({
              ...item,
              percent: total > 0 ? Math.round((item.count / total) * 100) : 0,
              increased: item.count > 0,
              changeValue:
                total > 0 ? ((item.count / total) * 100).toFixed(1) : "0",
            })),
          );
        }
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const generateChartData = () =>
    Array.from({ length: 20 }, () => ({
      count: Math.floor(Math.random() * 100),
    }));

  if (loading) {
    return (
      <div
        className={cn(
          "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4",
          className,
        )}
      >
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-[140px] animate-pulse rounded-xl bg-gray-100 dark:bg-[#1e1e1e]"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4",
        className,
      )}
    >
      {stats.map((stat, index) => (
        <MetricCard
          key={stat.name}
          title={stat.name}
          metric={stat.count.toLocaleString("fa-IR")}
          increased={stat.increased}
          value={stat.changeValue}
          className="min-w-0"
          chart={
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={generateChartData()}
                margin={{ left: 0, right: 0, top: 5, bottom: 5 }}
              >
                <defs>
                  <linearGradient
                    id={`gradient-${index}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={stat.color}
                      className="[stop-opacity:0.3] dark:[stop-opacity:0.2]"
                    />
                    <stop offset="95%" stopColor={stat.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke={stat.color}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill={`url(#gradient-${index})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          }
        >
          <span className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            {stat.percent}٪ از کل مشتریان
          </span>
        </MetricCard>
      ))}
    </div>
  );
}
