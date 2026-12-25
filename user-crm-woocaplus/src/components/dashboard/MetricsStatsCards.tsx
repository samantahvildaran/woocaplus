"use client";

import { useDashboardData } from "./DashboardDataContext";
import { SkeletonKpiRow } from "@/components/ui/Skeleton";

const toFa = (n: number) => n.toLocaleString("fa-IR");

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

interface MetricCardProps {
  title: string;
  metric: string;
  children?: React.ReactNode;
  className?: string;
}

function MetricCard({
  title,
  metric,
  children,
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-xl border border-border-base bg-bg-panel-alt p-5 transition-all hover:shadow-lg hover:shadow-brand/5",
        className,
      )}
    >
      <div className="flex flex-col">
        <h3 className="mb-2 text-sm font-normal text-text-secondary">
          {title}
        </h3>
        <p className="mb-3 text-2xl font-bold text-text-primary">{metric}</p>
        {children}
      </div>
    </div>
  );
}

interface MetricsStatsCardsProps {
  className?: string;
}

export default function MetricsStatsCards({
  className,
}: MetricsStatsCardsProps) {
  const { stats, loading } = useDashboardData();

  if (loading) {
    return <SkeletonKpiRow count={4} />;
  }

  const cards = [
    { title: "مشتریان عادی", value: toFa(stats?.ordinary_customers ?? 0) },
    { title: "اعضای باشگاه", value: toFa(stats?.club_members ?? 0) },
    { title: "میانگین ارزش سفارش", value: `${toFa(stats?.average_order_value ?? 0)} تومان` },
    { title: "نرخ لغو و مرجوعی", value: `${toFa(stats?.cancellation_rate ?? 0)}٪` },
  ];

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4",
        className,
      )}
    >
      {cards.map((card) => (
        <MetricCard key={card.title} title={card.title} metric={card.value} />
      ))}
    </div>
  );
}
