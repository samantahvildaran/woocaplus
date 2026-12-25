"use client";

import { useEffect, useState } from "react";
import OverviewCardRe from "@/components/reports/OverviewCardRe";
import { clubApi } from "@/lib/club-api";
import { Skeleton } from "@/components/ui/Skeleton";

type ChartPoint = { name: string; value: number };

function toChartPoints(
  rows: Array<{ label?: string; name?: string; value: number }> | undefined,
): ChartPoint[] {
  if (!rows?.length) return [{ name: "بدون داده", value: 0 }];
  const sourceRaw = String(rows[0].name || rows[0].label || "");
  const formatName = (raw: string) => /^\d{4}-\d{2}/.test(raw)
    ? new Intl.DateTimeFormat("fa-IR", { month: "short", year: "2-digit" }).format(new Date(`${raw}-01`))
    : raw;
  const points = rows.map((r) => ({
    name: formatName(String(r.name || r.label || "")),
    value: Number(r.value || 0),
  }));
  // A single campaign/month is still real data, but a one-point chart has no
  // line or distance to read. Pad the visible timeline with empty periods so
  // the user can see where that value sits.
  if (points.length === 1) {
    const source = points[0];
    const parsed = /^\d{4}-\d{2}/.test(sourceRaw) ? new Date(`${sourceRaw}-01`) : new Date();
    const formatter = new Intl.DateTimeFormat("fa-IR", { month: "short", year: "2-digit" });
    const padded = Array.from({ length: 5 }, (_, i) => {
      const d = new Date(parsed);
      d.setMonth(d.getMonth() - (5 - i));
      return { name: formatter.format(d), value: 0 };
    });
    return [...padded, { ...source, name: formatter.format(parsed) }];
  }
  return points;
}

export default function CampaignChartsGrid() {
  const [series, setSeries] = useState<{
    inventory: ChartPoint[];
    customer: ChartPoint[];
    profit: ChartPoint[];
    sales: ChartPoint[];
  }>({
    inventory: [],
    customer: [],
    profit: [],
    sales: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = (await clubApi.campaignsOverview()) as any;
        if (!cancelled && data?.series) {
          setSeries({
            inventory: toChartPoints(data.series.inventory),
            customer: toChartPoints(data.series.customer),
            profit: toChartPoints(data.series.profit),
            sales: toChartPoints(data.series.sales),
          });
        }
      } catch {
        /* empty */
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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <OverviewCardRe
        title="سفارش‌ها"
        color="#3b82f6"
        fill="rgba(59, 130, 246, 0.15)"
        data={series.inventory}
      />
      <OverviewCardRe
        title="مشتریان"
        color="#8b5cf6"
        fill="rgba(139, 92, 246, 0.15)"
        data={series.customer}
      />
      <OverviewCardRe
        title="درآمد"
        color="#059669"
        fill="rgba(5, 150, 105, 0.15)"
        data={series.profit}
      />
      <OverviewCardRe
        title="فروش"
        color="#f59e0b"
        fill="rgba(245, 158, 11, 0.15)"
        data={series.sales}
      />
    </div>
  );
}
