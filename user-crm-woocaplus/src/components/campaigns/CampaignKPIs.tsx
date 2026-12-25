"use client";

import { useEffect, useState } from "react";
import MetricsCircle from "@/components/ui/MetricsCircle";
import { clubApi } from "@/lib/club-api";
import { THEME_COLORS } from "@/constants/themeColors";
import { SkeletonKpiRow } from "@/components/ui/Skeleton";

const toFa = (n: number) => n.toLocaleString("fa-IR");

export default function CampaignKPIs() {
  const [stats, setStats] = useState({
    ordersCount: 0,
    totalAmount: 0,
    ordersPercent: 0,
    amountPercent: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = (await clubApi.campaignsOverview()) as any;
        if (!cancelled && data?.stats) setStats(data.stats);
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
    return <SkeletonKpiRow count={2} />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <MetricsCircle
        title="تعداد کل سفارشات"
        valueText={toFa(stats.ordersCount)}
        percent={Number(stats.ordersPercent || 0)}
        color={THEME_COLORS.brand800}
        track={`${THEME_COLORS.brand800}22`}
      />
      <MetricsCircle
        title="مبلغ کل"
        valueText={`${toFa(stats.totalAmount)} تومان`}
        percent={Number(stats.amountPercent || 0)}
        color={THEME_COLORS.gold500}
        track={`${THEME_COLORS.gold500}22`}
      />
    </div>
  );
}
