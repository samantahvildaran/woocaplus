"use client";
import Button from "@/components/ui/Button";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type CampaignRow } from "@/data/campaigns";
import { clubApi } from "@/lib/club-api";
import PageHeader from "@/components/ui/PageHeader";
import ValidationError from "@/components/ui/ValidationError";
import CustomerKPIs from "@/components/dashboard/CustomerKPIs";
import type { CustomerKPI } from "@/lib/woocaplus-api";
import { THEME_COLORS } from "@/constants/themeColors";
import { SkeletonPage } from "@/components/ui/Skeleton";
import ConfirmModal from "@/components/ui/ConfirmModal";

const toFa = (n: number) => Number(n || 0).toLocaleString("fa-IR");
const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fa-IR") : "—";
const fmtRate = (r: number) => `${((r || 0) * 100).toFixed(1)}٪`;

const getDaysRemaining = (endAt?: string) => {
  if (!endAt) return 0;
  const diff = new Date(endAt).getTime() - Date.now();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days > 0 ? days : 0;
};

export default function CampaignDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = String(params.id || "");

  const [campaign, setCampaign] = useState<CampaignRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const load = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const c = (await clubApi.getCampaign(campaignId)) as CampaignRow;
      setCampaign({
        ...c,
        benefits: c.benefits || [],
        howToEarnSteps: c.howToEarnSteps || [],
        conditions: c.conditions || [],
        products: c.products || [],
        categories: c.categories || [],
      });
    } catch (e: any) {
      setCampaign(null);
      setError(e.message || "کمپین پیدا نشد");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (campaignId) load();
  }, [campaignId]);

  const toggleStatus = async () => {
    if (!campaign) return;
    try {
      setBusy(true);
      const next =
        campaign.rawStatus === "active" || campaign.status === "فعال"
          ? "paused"
          : "active";
      await clubApi.updateCampaign(campaign.id, { status: next });
      await load();
    } catch (e: any) {
      setError(e.message || "تغییر وضعیت ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!campaign) return;
    try {
      setBusy(true);
      await clubApi.deleteCampaign(campaign.id);
      setDeleteOpen(false);
      router.push("/campaigns/list-campaigns");
    } catch (e: any) {
      setError(e.message || "حذف ناموفق بود");
      setBusy(false);
    }
  };

  if (isLoading) {
    return <SkeletonPage showKpis showTable={false} />;
  }

  if (!campaign) {
    return (
      <div className="space-y-4 p-6">
        <ValidationError
          show
          message={error || "کمپین پیدا نشد"}
          type="error"
          position="inline"
        />
        <Button href="/campaigns/list-campaigns" variant="primary" size="lg" hideIcon>
          بازگشت به لیست
        </Button>
      </div>
    );
  }

  const daysLeft = getDaysRemaining(campaign.endAt);
  const isActive =
    campaign.status === "فعال" || campaign.rawStatus === "active";

  const kpis: CustomerKPI[] = [
    {
      title: "شرکت‌کنندگان",
      value: toFa(campaign.participantsTotal),
      delta: "+0",
      ok: true,
    },
    {
      title: "تعداد خریدها",
      value: toFa(campaign.totalPurchases ?? 0),
      delta: "+0",
      ok: true,
    },
    {
      title: "میانگین سفارش",
      value: `${toFa(campaign.amountPerUser ?? 0)} تومان`,
      delta: "+0",
      ok: true,
    },
    {
      title: "نرخ تبدیل",
      value: fmtRate(campaign.conversionRate),
      delta: "+0",
      ok: true,
    },
  ];

  return (
    <div className="min-h-screen space-y-4 bg-bg-page p-4 sm:p-6">
      <PageHeader
        title={campaign.name}
        subtitle={campaign.subtitle || campaign.description || "جزئیات کمپین"}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button href={`/campaigns/${campaign.id}/edit`} variant="secondary" hideIcon>
              ویرایش
            </Button>
            <Button href={`/campaigns/${campaign.id}/report`} variant="secondary" hideIcon>
              گزارش اثربخشی
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={toggleStatus}
              variant={isActive ? "pending" : "success"}
              hideIcon
            >
              {isActive ? "توقف" : "فعال‌سازی"}
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => setDeleteOpen(true)}
              variant="danger"
              hideIcon
            >
              حذف
            </Button>
          </div>
        }
      />

      <ConfirmModal
        open={deleteOpen}
        title="حذف کمپین"
        description={`آیا از حذف کمپین «${campaign.name}» اطمینان دارید؟`}
        warning="این عملیات قابل بازگشت نیست و داده‌های مرتبط با کمپین حذف می‌شود."
        confirmText="بله، حذف شود"
        cancelText="انصراف"
        tone="danger"
        loading={busy}
        onConfirm={remove}
        onClose={() => {
          if (!busy) setDeleteOpen(false);
        }}
      />

      <ValidationError
        show={!!error}
        message={error || ""}
        type="error"
        position="inline"
        onClose={() => setError(null)}
      />

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rounded-lg bg-bg-brand-soft px-3 py-1 font-medium text-brand">
          {campaign.status}
        </span>
        <span className="rounded-lg border border-border-base px-3 py-1">
          {campaign.type}
        </span>
        <span className="rounded-lg border border-border-base px-3 py-1">
          {fmtDate(campaign.startAt)} تا {fmtDate(campaign.endAt)}
        </span>
        {daysLeft > 0 && (
          <span className="rounded-lg border border-border-base px-3 py-1">
            {toFa(daysLeft)} روز باقی‌مانده
          </span>
        )}
      </div>

      <CustomerKPIs loading={false} kpis={kpis} />

      <section className="rounded-2xl border border-border-panel bg-bg-panel p-6">
        <h2 className="mb-3 text-lg font-bold text-text-primary">توضیحات</h2>
        <p className="leading-8 text-text-secondary">
          {campaign.description || "توضیحی ثبت نشده است."}
        </p>
      </section>

      {(campaign.benefits.length > 0 ||
        campaign.howToEarnSteps.length > 0 ||
        campaign.conditions.length > 0) && (
        <div className="grid gap-4 md:grid-cols-3">
          {campaign.benefits.length > 0 && (
            <section className="rounded-2xl border border-border-panel bg-bg-panel p-5">
              <h3 className="mb-3 font-bold">مزایا</h3>
              <ul className="space-y-2 text-sm text-text-secondary">
                {campaign.benefits.map((b, i) => (
                  <li key={i}>• {b}</li>
                ))}
              </ul>
            </section>
          )}
          {campaign.howToEarnSteps.length > 0 && (
            <section className="rounded-2xl border border-border-panel bg-bg-panel p-5">
              <h3 className="mb-3 font-bold">چگونگی کسب امتیاز</h3>
              <ol className="space-y-2 text-sm text-text-secondary">
                {campaign.howToEarnSteps.map((s, i) => (
                  <li key={i}>
                    {toFa(i + 1)}. {s}
                  </li>
                ))}
              </ol>
            </section>
          )}
          {campaign.conditions.length > 0 && (
            <section className="rounded-2xl border border-border-panel bg-bg-panel p-5">
              <h3 className="mb-3 font-bold">شرایط</h3>
              <ul className="space-y-2 text-sm text-text-secondary">
                {campaign.conditions.map((c, i) => (
                  <li key={i}>• {c}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {(campaign.products.length > 0 || campaign.categories.length > 0) && (
        <section className="rounded-2xl border border-border-panel bg-bg-panel p-6">
          <div className="grid gap-4 md:grid-cols-2">
            {campaign.products.length > 0 && (
              <div>
                <h3 className="mb-2 font-bold">محصولات مشمول</h3>
                <div className="flex flex-wrap gap-2">
                  {campaign.products.map((p, i) => (
                    <span
                      key={i}
                      className="rounded-lg bg-bg-brand-soft px-3 py-1 text-sm"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {campaign.categories.length > 0 && (
              <div>
                <h3 className="mb-2 font-bold">دسته‌بندی‌ها</h3>
                <div className="flex flex-wrap gap-2">
                  {campaign.categories.map((c, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-border-base px-3 py-1 text-sm"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {campaign.termsLink && (
        <a
          href={campaign.termsLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex text-sm font-medium text-brand"
        >
          لینک صفحه فرود
        </a>
      )}

      <Link
        href="/campaigns/list-campaigns"
        className="inline-flex rounded-xl border border-border-base px-4 py-2 text-sm"
      >
        بازگشت به لیست کمپین‌ها
      </Link>
    </div>
  );
}
