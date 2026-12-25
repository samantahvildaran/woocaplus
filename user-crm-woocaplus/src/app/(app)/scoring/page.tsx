"use client";
import Button from "@/components/ui/Button";

import React, { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import { SkeletonForm } from "@/components/ui/Skeleton";
import {
  AlertTriangle,
  Calculator,
  Loader2,
  Power,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import {
  loyaltyApi,
  type PointRate,
  type PointRateSummary,
} from "@/lib/loyalty-api";

function cn(...inputs: Array<string | undefined | null | false>) {
  return inputs.filter(Boolean).join(" ");
}

function toFa(value: number) {
  return Number(value || 0).toLocaleString("fa-IR");
}

function formatMoney(value: number) {
  return `${toFa(Math.floor(Number(value || 0)))} تومان`;
}

function cleanNumeric(value: string) {
  return value.replace(/,/g, "").replace(/\D/g, "");
}

function formatInputNumber(value: string) {
  const cleaned = cleanNumeric(value);
  return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function calculateMoneyValue(
  points: number,
  pointsUnit: number,
  amountPerUnit: number,
) {
  const safePoints = Math.max(0, Math.floor(Number(points || 0)));
  const safeUnit = Math.max(1, Math.floor(Number(pointsUnit || 1)));
  const safeAmount = Math.max(0, Number(amountPerUnit || 0));

  return Math.floor(safePoints / safeUnit) * safeAmount;
}

function calculateConvertiblePoints(points: number, pointsUnit: number) {
  const safePoints = Math.max(0, Math.floor(Number(points || 0)));
  const safeUnit = Math.max(1, Math.floor(Number(pointsUnit || 1)));

  return Math.floor(safePoints / safeUnit) * safeUnit;
}

interface StatCardProps {
  title: string;
  value: string;
  description?: string;
  tone?: "brand" | "success" | "warning" | "danger";
}

function StatCard({
  title,
  value,
  description,
  tone = "brand",
}: StatCardProps) {
  const toneClass = {
    brand: "text-brand bg-bg-brand-soft",
    success: "text-success bg-success/10",
    warning: "text-warning bg-warning/10",
    danger: "text-danger bg-danger/10",
  }[tone];

  return (
    <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-5 transition-all hover:shadow-lg hover:shadow-brand/5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-text-secondary">{title}</h3>
        <span className={cn("rounded-full px-3 py-1 text-xs", toneClass)}>
          آمار
        </span>
      </div>

      <p className="text-2xl font-bold text-text-primary">{value}</p>

      {description ? (
        <p className="mt-2 text-xs leading-6 text-text-muted">{description}</p>
      ) : null}
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  warning?: string;
  confirmText: string;
  confirmVariant?: "primary" | "success" | "pending" | "danger";
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

function ConfirmModal({
  open,
  title,
  description,
  warning,
  confirmText,
  confirmVariant = "primary",
  loading,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-2xl"
        dir="rtl"
      >
        <div className="bg-gradient-brand px-6 py-4">
          <h3 className="text-base font-bold text-text-inverse">{title}</h3>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm leading-7 text-text-secondary">{description}</p>

          {warning ? (
            <div className="flex gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm leading-7 text-danger">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
              <span>{warning}</span>
            </div>
          ) : null}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              variant={confirmVariant}
              size="lg"
              hideIcon
              loading={loading}
              className="flex-1"
            >
              {loading ? "در حال انجام..." : confirmText}
            </Button>

            <Button
              type="button"
              disabled={loading}
              onClick={onClose}
              variant="secondary"
              size="lg"
              hideIcon
              className="flex-1"
            >
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ScoringPage() {
  const [rate, setRate] = useState<PointRate | null>(null);
  const [summary, setSummary] = useState<PointRateSummary>({
    clubMembersCount: 0,
    totalUsablePoints: 0,
    totalMoneyValue: 0,
  });

  const [pointsUnit, setPointsUnit] = useState("");
  const [amountPerUnit, setAmountPerUnit] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [nextActiveState, setNextActiveState] = useState(true);

  const numericPointsUnit = Number(cleanNumeric(pointsUnit) || 0);
  const numericAmountPerUnit = Number(cleanNumeric(amountPerUnit) || 0);

  const currentStoredMoney = useMemo(() => {
    return Number(summary.totalMoneyValue || 0);
  }, [summary.totalMoneyValue]);

  const liveMoney = useMemo(() => {
    return calculateMoneyValue(
      summary.totalUsablePoints,
      numericPointsUnit,
      numericAmountPerUnit,
    );
  }, [summary.totalUsablePoints, numericPointsUnit, numericAmountPerUnit]);

  const convertiblePoints = useMemo(() => {
    return calculateConvertiblePoints(
      summary.totalUsablePoints,
      numericPointsUnit,
    );
  }, [summary.totalUsablePoints, numericPointsUnit]);

  const remainingPoints = useMemo(() => {
    return Math.max(0, summary.totalUsablePoints - convertiblePoints);
  }, [summary.totalUsablePoints, convertiblePoints]);

  const rateIsDeleted = !!rate?.deletedAt;
  const rateIsConfigured = rate?.configured === true;

  const rateStatusLabel = rateIsDeleted
    ? "حذف شده"
    : rateIsConfigured && rate?.isActive
      ? "فعال"
      : "غیرفعال";

  const rateStatusClass = rateIsDeleted
    ? "bg-danger/10 text-danger"
    : rateIsConfigured && rate?.isActive
      ? "bg-success/10 text-success"
      : "bg-warning/10 text-warning";

  async function loadData() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await loyaltyApi.getPointRate();

      setRate(result.rate);
      setSummary(result.summary);

      setPointsUnit(result.rate.configured ? String(result.rate.pointsUnit) : "");
      setAmountPerUnit(result.rate.configured ? String(result.rate.amountPerUnit) : "");
    } catch (err: any) {
      setError(err?.message || "خطا در دریافت اطلاعات نرخ امتیاز");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function validateForm() {
    if (!numericPointsUnit || numericPointsUnit < 1) {
      setError("مقدار امتیاز باید حداقل ۱ باشد.");
      return false;
    }

    if (!numericAmountPerUnit || numericAmountPerUnit < 1) {
      setError("ارزش تومانی باید یک عدد صحیحِ بیشتر از صفر باشد.");
      return false;
    }

    return true;
  }

  async function handleSave() {
    setError("");
    setMessage("");

    if (!validateForm()) return;

    setActionLoading(true);

    try {
      const result = await loyaltyApi.updatePointRate({
        pointsUnit: numericPointsUnit,
        amountPerUnit: numericAmountPerUnit,
        currency: "IRT",
      });

      setRate(result.rate);
      setSummary(result.summary);
      setMessage("نرخ تبدیل امتیاز با موفقیت ذخیره شد.");
    } catch (err: any) {
      setError(err?.message || "خطا در ذخیره نرخ تبدیل امتیاز");
    } finally {
      setActionLoading(false);
    }
  }

  function requestToggle() {
    const next = !(rate?.isActive !== false);
    setNextActiveState(next);
    setToggleModalOpen(true);
  }

  async function confirmToggle() {
    setError("");
    setMessage("");
    setActionLoading(true);

    try {
      const result = await loyaltyApi.togglePointRate(nextActiveState);

      setRate(result.rate);
      setSummary(result.summary);
      setToggleModalOpen(false);

      setMessage(
        nextActiveState
          ? "نرخ امتیاز فعال شد."
          : "نرخ امتیاز غیرفعال شد. امتیازهای قبلی باقی می‌مانند و قابل استفاده هستند، اما امتیاز جدید داده نمی‌شود.",
      );
    } catch (err: any) {
      setError(err?.message || "خطا در تغییر وضعیت نرخ امتیاز");
    } finally {
      setActionLoading(false);
    }
  }

  async function confirmDelete() {
    setError("");
    setMessage("");
    setActionLoading(true);

    try {
      const result = await loyaltyApi.deletePointRate();

      setDeleteModalOpen(false);
      setMessage(
        `${result.message} تعداد کاربران تحت تاثیر: ${toFa(
          result.affectedCustomers,
        )}`,
      );

      await loadData();
    } catch (err: any) {
      setError(err?.message || "خطا در حذف نرخ امتیاز");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="space-y-6 p-4 sm:p-6" dir="rtl">
        <SkeletonForm fields={5} />
      </main>
    );
  }

  return (
    <main className="space-y-6" dir="rtl">
      <PageHeader
        title="نرخ امتیاز"
        subtitle="مدیریت نرخ تبدیل امتیاز کاربران باشگاه به تخفیف تومانی"
      />

      {error ? (
        <div className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
          {message}
        </div>
      ) : null}

      {!rateIsConfigured && !rateIsDeleted ? (
        <div className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm leading-7 text-warning">
          هنوز نرخ تبدیل امتیاز تعریف نشده است. تا زمان ذخیره یک نرخ معتبر، هیچ امتیاز یا ارزش تومانی محاسبه نمی‌شود.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <StatCard
          title="کل کاربران باشگاه"
          value={toFa(summary.clubMembersCount)}
          description="تعداد مشتریانی که عضو باشگاه مشتریان هستند."
          tone="brand"
        />

        <StatCard
          title="کل امتیاز کاربران"
          value={toFa(summary.totalUsablePoints)}
          description="مجموع امتیازهای قابل استفاده کاربران باشگاه."
          tone="warning"
        />

        <StatCard
          title="ارزش فعلی امتیازها"
          value={formatMoney(currentStoredMoney)}
          description="این مبلغ بر اساس آخرین نرخ ذخیره‌شده شما محاسبه شده است."
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="xl:col-span-2">
          <div className="w-full overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-brand px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-text-inverse">
                  تنظیم نرخ تبدیل امتیاز
                </h2>
                <p className="mt-1 text-xs text-text-inverse/80">
                  مثال: ۳ امتیاز برابر با ۵۰۰۰ تومان
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-bold",
                    rateStatusClass,
                  )}
                >
                  {rateStatusLabel}
                </span>

                <Button
                  type="button"
                  disabled={actionLoading || !rateIsConfigured}
                  onClick={loadData}
                  variant="primary"
                  size="sm"
                  hideIcon
                  className="inline-flex items-center justify-center gap-2 px-4 py-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  بروزرسانی
                </Button>

                <Button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setDeleteModalOpen(true)}
                  variant="danger"
                  size="sm"
                  hideIcon
                  className="inline-flex items-center justify-center gap-2 px-4 py-2"
                >
                  <Trash2 className="h-4 w-4" />
                  حذف نرخ امتیاز
                </Button>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-text-secondary">
                    تعداد امتیاز قابل تبدیل
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="مثال: 3"
                    value={formatInputNumber(pointsUnit)}
                    disabled={actionLoading}
                    onChange={(e) => {
                      setPointsUnit(cleanNumeric(e.target.value));
                      setError("");
                      setMessage("");
                    }}
                    className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-text-secondary">
                    ارزش هر واحد
                  </label>

                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="مثال: 5,000"
                      value={formatInputNumber(amountPerUnit)}
                      disabled={actionLoading}
                      onChange={(e) => {
                        setAmountPerUnit(cleanNumeric(e.target.value));
                        setError("");
                        setMessage("");
                      }}
                      className="flex-1 rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:opacity-60"
                    />

                    <span className="min-w-[55px] text-sm font-medium text-text-secondary">
                      تومان
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border-base bg-bg-panel p-5">
                <div className="flex items-start gap-3">
                  <Calculator className="mt-1 h-5 w-5 flex-shrink-0 text-brand" />

                  <div className="space-y-2 text-sm leading-7 text-text-secondary">
                    <p>
                      نرخ در حال ویرایش: هر{" "}
                      <strong className="font-bold text-text-primary">
                        {toFa(numericPointsUnit || 0)}
                      </strong>{" "}
                      امتیاز برابر با{" "}
                      <strong className="font-bold text-text-primary">
                        {formatMoney(numericAmountPerUnit || 0)}
                      </strong>
                    </p>

                    <p>
                      ارزش فعلی امتیازهای کاربران:{" "}
                      <strong className="font-bold text-success">
                        {formatMoney(currentStoredMoney)}
                      </strong>
                    </p>

                    <p className="text-xs text-text-muted">
                      تومان واحد این تنظیم است؛ مقدار پول باید عدد صحیح باشد. اگر اعداد این فرم را تغییر دهید، نتیجه تقریبی آن در بخش «محاسبه در لحظه» نمایش داده می‌شود.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleSave}
                  variant="primary"
                  size="lg"
                  hideIcon
                  className="inline-flex items-center justify-center gap-2 px-5 py-3"
                >
                  {actionLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  ذخیره نرخ امتیاز
                </Button>

                <Button
                  type="button"
                  disabled={actionLoading || rateIsDeleted || !rateIsConfigured}
                  onClick={requestToggle}
                  variant={rate?.isActive ? "pending" : "success"}
                  size="lg"
                  icon={Power}
                >
                  {rate?.isActive ? "غیرفعال کردن" : "فعال کردن"}
                </Button>
              </div>
            </div>
          </div>
        </section>

        <aside className="w-full overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
          <div className="bg-gradient-brand px-6 py-4">
            <h2 className="text-lg font-bold text-text-inverse">
              محاسبه در لحظه
            </h2>
          </div>

          <div className="space-y-5 p-6">
            <div className="rounded-2xl border border-success/30 bg-success/10 p-5">
              <p className="text-sm font-semibold text-success">
                میزان تخفیف های کل باشگاه
              </p>

              <p className="mt-3 text-2xl font-bold text-success">
                {formatMoney(liveMoney)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border-base bg-bg-panel p-4">
                <p className="text-xs text-text-muted">امتیاز قابل تبدیل</p>
                <p className="mt-2 text-lg font-bold text-text-primary">
                  {toFa(convertiblePoints)}
                </p>
              </div>

              <div className="rounded-xl border border-border-base bg-bg-panel p-4">
                <p className="text-xs text-text-muted">باقی‌مانده</p>
                <p className="mt-2 text-lg font-bold text-text-primary">
                  {toFa(remainingPoints)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border-base bg-bg-panel p-4 text-xs leading-6 text-text-muted">
              این بخش نشان می‌دهد اگر نرخ جدید را ذخیره کنید، امتیازهای کاربران
              تقریباً چه ارزشی خواهند داشت.
            </div>

            <div className="rounded-xl border border-border-base bg-bg-panel p-4 text-xs leading-6 text-text-muted">
              مثال: اگر کل امتیاز کاربران ۵۰ باشد و نرخ تبدیل ۳ امتیاز برابر
              ۵۰۰۰ تومان باشد، ۴۸ امتیاز قابل تبدیل است و جمع تومانی ۸۰,۰۰۰
              تومان خواهد شد.
            </div>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={toggleModalOpen}
        loading={actionLoading}
        title={
          nextActiveState ? "فعال کردن نرخ امتیاز" : "غیرفعال کردن نرخ امتیاز"
        }
        description={
          nextActiveState
            ? "با فعال کردن نرخ امتیاز، کاربران دوباره می‌توانند امتیاز جدید دریافت کنند و امتیازهای قبلی نیز قابل استفاده است."
            : "با غیرفعال کردن نرخ امتیاز، امتیازهای قبلی کاربران باقی می‌ماند و قابل استفاده است، اما امکان دریافت امتیاز جدید وجود ندارد."
        }
        warning={
          nextActiveState
            ? undefined
            : "پس از غیرفعال‌سازی، امتیازهای قبلی باقی می‌مانند اما امتیاز جدید به کاربران تعلق نمی‌گیرد."
        }
        confirmText={
          nextActiveState ? "تایید و فعال کردن" : "تایید و غیرفعال کردن"
        }
        confirmVariant={nextActiveState ? "success" : "pending"}
        onConfirm={confirmToggle}
        onClose={() => setToggleModalOpen(false)}
      />

      <ConfirmModal
        open={deleteModalOpen}
        loading={actionLoading}
        title="حذف نرخ امتیاز"
        description="با حذف نرخ امتیاز، کل امتیاز کاربران باشگاه صفر خواهد شد. این عملیات قابل بازگشت نیست."
        warning="هشدار مهم: پس از تایید، امتیاز تمام کاربران باشگاه صفر می‌شود."
        confirmText="تایید حذف و صفر کردن امتیازها"
        confirmVariant="danger"
        onConfirm={confirmDelete}
        onClose={() => setDeleteModalOpen(false)}
      />
    </main>
  );
}
