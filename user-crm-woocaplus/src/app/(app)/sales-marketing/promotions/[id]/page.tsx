"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit,
  Loader2,
  Package,
  Percent,
  Power,
  PowerOff,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PromotionActivationSwitch from "@/components/sales-marketing/PromotionActivationSwitch";
import ConfirmModal from "@/components/ui/ConfirmModal";
import PageHeader from "@/components/ui/PageHeader";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";
import {
  getMembershipLevelLabel,
  promotionTargetLabels,
  promotionTypeLabels,
  type Promotion,
} from "@/data/promotions";
import { clubApi } from "@/lib/club-api";
import { campaignRowToPromotion } from "@/lib/promotion-mapper";
import { formatPromotionDateTime } from "@/lib/promotion-date-time";
import { PROMOTIONS_CHANGED_EVENT } from "@/lib/promotions-storage";

const toFa = (value: number) => value.toLocaleString("fa-IR");

export default function PromotionDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = String(params?.id || "");

  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      const row = await clubApi.getCampaign(id);
      if (row.rawType !== "promotion") {
        throw new Error("این رکورد از نوع پروموشن نیست.");
      }
      setPromotion(campaignRowToPromotion(row));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "دریافت جزئیات پروموشن ناموفق بود.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const changeActivation = async (enabled: boolean) => {
    if (!promotion) return;
    if ((promotion.activationStatus === "active") === enabled) {
      return;
    }

    setStatusLoading(true);
    setError("");

    try {
      const result = await clubApi.setCampaignActivation(promotion.id, enabled);
      setPromotion(campaignRowToPromotion(result));
      window.dispatchEvent(new CustomEvent(PROMOTIONS_CHANGED_EVENT));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "تغییر وضعیت پروموشن ناموفق بود.",
      );
    } finally {
      setStatusLoading(false);
    }
  };

  const deletePromotion = async () => {
    if (!promotion) return;

    setDeleting(true);
    setError("");

    try {
      await clubApi.deleteCampaign(promotion.id);
      window.dispatchEvent(new CustomEvent(PROMOTIONS_CHANGED_EVENT));
      router.push("/sales-marketing/promotions");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "حذف پروموشن ناموفق بود.",
      );
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const active = promotion?.activationStatus === "active";

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="جزئیات پروموشن"
        subtitle="مشاهده تنظیمات، زمان‌بندی و وضعیت اجرای پروموشن"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              href="/sales-marketing/promotions"
              variant="secondary"
              hideIcon
            >
              بازگشت
            </Button>
            {promotion ? (
              <Button
                href={`/sales-marketing/promotions/${promotion.id}/edit`}
                variant="review"
                icon={Edit}
              >
                ویرایش
              </Button>
            ) : null}
          </div>
        }
      />

      <SiteConnectionGate skeleton="form">
        {loading ? (
          <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border-base bg-bg-panel">
            <Loader2 className="h-8 w-8 animate-spin text-brand" />
          </div>
        ) : error && !promotion ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/20 bg-danger/5 p-6 text-sm text-danger"
          >
            {error}
          </div>
        ) : promotion ? (
          <div className="space-y-5">
            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger"
              >
                {error}
              </div>
            ) : null}

            <section className="overflow-hidden rounded-2xl border border-border-base bg-bg-panel">
              {promotion.imageUrl ? (
                <img
                  src={promotion.imageUrl}
                  alt={promotion.name}
                  className="h-56 w-full object-cover"
                />
              ) : null}

              <div className="space-y-5 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-bold text-text-primary">
                      {promotion.name}
                    </h1>
                    <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-text-secondary">
                      {promotion.description}
                    </p>
                  </div>

                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                      active
                        ? "bg-success/10 text-success"
                        : "bg-danger/10 text-danger"
                    }`}
                  >
                    {active ? <Power size={14} /> : <PowerOff size={14} />}
                    {active ? "فعال" : "غیرفعال"}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-base bg-bg-page p-3">
                  <div className="inline-flex items-center gap-2 text-xs text-text-secondary">
                    {promotion.scheduleStatus === "scheduled" ? (
                      <Clock size={15} className="text-info" />
                    ) : promotion.scheduleStatus === "running" ? (
                      <CalendarCheck2 size={15} className="text-brand" />
                    ) : (
                      <XCircle size={15} className="text-text-muted" />
                    )}
                    {promotion.scheduleStatus === "scheduled"
                      ? "زمان‌بندی‌شده"
                      : promotion.scheduleStatus === "running"
                        ? "در بازه اجرا"
                        : promotion.scheduleStatus === "ended"
                          ? "پایان‌یافته"
                          : "منقضی‌شده"}
                  </div>

                  <PromotionActivationSwitch
                    checked={active}
                    loading={statusLoading}
                    disabled={statusLoading}
                    size="md"
                    className="mr-auto"
                    ariaLabel={`روشن یا خاموش کردن ${promotion.name}`}
                    onCheckedChange={(enabled) => {
                      void changeActivation(enabled);
                    }}
                  />
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <div className="flex items-center gap-2 text-sm text-text-muted">
                  {promotion.type === "percentage" ? (
                    <Percent size={17} className="text-violet-500" />
                  ) : (
                    <DollarSign size={17} className="text-success" />
                  )}
                  مقدار تخفیف
                </div>
                <p className="mt-3 text-xl font-bold text-text-primary">
                  {promotion.type === "percentage"
                    ? `${toFa(promotion.discountPercentage || 0)}٪`
                    : `${toFa(promotion.discountAmount || 0)} تومان`}
                </p>
              </div>

              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <div className="flex items-center gap-2 text-sm text-text-muted">
                  <Package size={17} className="text-brand" />
                  محدوده
                </div>
                <p className="mt-3 font-bold text-text-primary">
                  {promotionTargetLabels[promotion.target]}
                </p>
              </div>

              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <div className="flex items-center gap-2 text-sm text-text-muted">
                  <Users size={17} className="text-brand" />
                  تعداد استفاده
                </div>
                <p className="mt-3 font-bold text-text-primary">
                  {toFa(promotion.usageCount)}
                  {promotion.usageLimit
                    ? ` از ${toFa(promotion.usageLimit)}`
                    : ""}
                </p>
              </div>

              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <div className="flex items-center gap-2 text-sm text-text-muted">
                  <DollarSign size={17} className="text-brand" />
                  حداقل خرید
                </div>
                <p className="mt-3 font-bold text-text-primary">
                  {promotion.minPurchase
                    ? `${toFa(promotion.minPurchase)} تومان`
                    : "بدون محدودیت"}
                </p>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <h2 className="font-bold text-text-primary">زمان‌بندی</h2>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center gap-3">
                    <Calendar size={16} className="text-brand" />
                    <span className="text-text-muted">شروع:</span>
                    <span className="text-text-primary">
                      {formatPromotionDateTime(promotion.startDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar size={16} className="text-brand" />
                    <span className="text-text-muted">پایان:</span>
                    <span className="text-text-primary">
                      {formatPromotionDateTime(promotion.endDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <h2 className="font-bold text-text-primary">شرایط پروموشن</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-text-muted">نوع:</dt>
                    <dd className="font-medium text-text-primary">
                      {promotionTypeLabels[promotion.type]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-text-muted">اعضای مشمول:</dt>
                    <dd className="text-left font-medium text-text-primary">
                      {promotion.membershipLevels
                        .map((level) => getMembershipLevelLabel(level))
                        .join("، ")}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            <div className="flex justify-end">
              <Button
                variant="danger"
                icon={Trash2}
                onClick={() => setDeleteOpen(true)}
              >
                حذف پروموشن
              </Button>
            </div>
          </div>
        ) : null}
      </SiteConnectionGate>

      <ConfirmModal
        open={deleteOpen}
        title="حذف پروموشن"
        description={`پروموشن «${promotion?.name || ""}» حذف شود؟`}
        warning="این عملیات قابل بازگشت نیست."
        confirmText="بله، حذف شود"
        cancelText="انصراف"
        tone="danger"
        loading={deleting}
        onConfirm={deletePromotion}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
      />
    </div>
  );
}
