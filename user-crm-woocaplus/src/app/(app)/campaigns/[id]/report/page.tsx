"use client";
import Button from "@/components/ui/Button";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import ValidationError from "@/components/ui/ValidationError";
import MetricsCircle from "@/components/ui/MetricsCircle";
import CustomerKPIs from "@/components/dashboard/CustomerKPIs";
import type { CustomerKPI } from "@/lib/woocaplus-api";
import { clubApi } from "@/lib/club-api";
import { THEME_COLORS } from "@/constants/themeColors";
import { SkeletonWidget } from "@/components/ui/Skeleton";

const toFa = (n: number) =>
  Number(n || 0).toLocaleString("fa-IR", { maximumFractionDigits: 2 });
const pct = (n: number) => `${toFa(Math.round((n || 0) * 1000) / 10)}٪`;

export default function CampaignReportPage() {
  const params = useParams();
  const id = String(params.id || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await clubApi.campaignEffectiveness(id);
      setData(res);
    } catch (e: any) {
      setError(e.message || "خطا در دریافت گزارش");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) load();
  }, [id]);

  const stats = data?.stats || {};
  const campaign = data?.campaign || {};
  const title = campaign.title || campaign.name || "گزارش کمپین";

  const kpis: CustomerKPI[] = [
    {
      title: "سفارش‌ها",
      value: toFa(stats.orderCount),
      delta: "+0",
      ok: true,
    },
    {
      title: "درآمد",
      value: `${toFa(stats.revenue)} تومان`,
      delta: "+0",
      ok: true,
    },
    {
      title: "مشتریان یکتا",
      value: toFa(stats.uniqueCustomers),
      delta: "+0",
      ok: true,
    },
    {
      title: "نرخ تبدیل",
      value: pct(stats.conversionRate),
      delta: "+0",
      ok: true,
    },
  ];

  return (
    <main className="min-h-screen space-y-4 p-4 sm:p-6">
      <PageHeader
        title={`گزارش: ${title}`}
        subtitle="اثربخشی کمپین بر اساس سفارش‌ها و عضویت در بازه کمپین"
        actions={
          <div className="flex gap-2">
            <Button type="button" onClick={load} variant="primary" hideIcon className="px-4 py-2">
              بروزرسانی
            </Button>
            <Link
              href={`/campaigns/${id}`}
              className="rounded-xl border border-border-base px-4 py-2 text-sm font-semibold"
            >
              جزئیات
            </Link>
          </div>
        }
      />

      <ValidationError
        show={!!error}
        message={error || ""}
        type="error"
        position="inline"
        onClose={() => setError(null)}
      />

      {loading ? (
        <SkeletonWidget className="h-40 min-h-0 w-full" />
      ) : (
        <>
          <CustomerKPIs loading={false} kpis={kpis} />
          <div className="grid gap-4 md:grid-cols-2">
            <MetricsCircle
              title="نرخ تبدیل"
              valueText={pct(stats.conversionRate)}
              percent={Math.round((stats.conversionRate || 0) * 100)}
              color={THEME_COLORS.brand800}
            />
            <MetricsCircle
              title="سهم اعضای باشگاه"
              valueText={`${toFa(stats.memberCustomers || 0)} نفر`}
              percent={
                stats.uniqueCustomers
                  ? Math.round(
                      (Number(stats.memberCustomers || 0) /
                        Number(stats.uniqueCustomers)) *
                        100,
                    )
                  : 0
              }
              color={THEME_COLORS.gold500}
            />
          </div>
          <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4 text-sm text-text-muted">
            اعضای جدید در بازه: {toFa(stats.newMembers)} · درآمد اعضای باشگاه:{" "}
            {toFa(stats.memberRevenue)} تومان · میانگین سفارش:{" "}
            {toFa(stats.avgOrderValue)} تومان
          </div>
        </>
      )}
    </main>
  );
}
