"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgePercent, Save, Loader2, Eye } from "lucide-react";
import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import ValidationError from "@/components/ui/ValidationError";
import { THEME_COLORS } from "@/constants/themeColors";

export type PermanentDiscountSettings = {
  featureName: string;
  status: "active" | "paused";
  grantType: "auto_level" | "manual_admin" | "paid_membership";
  targetLevels: {
    bronze: boolean;
    silver: boolean;
    gold: boolean;
    diamond: boolean;
  };
  discountByLevel: {
    bronze: string;
    silver: string;
    gold: string;
    diamond: string;
  };
  applyMethod: "auto_cart" | "activation_code";
  categoryScope: "all" | "exclude_sale";
  combinable: boolean;
  validityNote: string;
  reviewMonths: string;
};

const STORAGE_KEY = "woocaplus_permanent_discount";

const defaultSettings = (): PermanentDiscountSettings => ({
  featureName: "تخفیف دائمی اعضای ویژه",
  status: "active",
  grantType: "auto_level",
  targetLevels: {
    bronze: false,
    silver: false,
    gold: true,
    diamond: true,
  },
  discountByLevel: {
    bronze: "2",
    silver: "3",
    gold: "5",
    diamond: "10",
  },
  applyMethod: "auto_cart",
  categoryScope: "all",
  combinable: false,
  validityNote: "نامحدود تا زمانی که سطح کاربر حفظ شود",
  reviewMonths: "3",
});

function loadSettings(): PermanentDiscountSettings {
  if (typeof window === "undefined") return defaultSettings();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings();
    return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch {
    return defaultSettings();
  }
}

const LEVEL_LABELS: Record<keyof PermanentDiscountSettings["targetLevels"], string> =
  {
    bronze: "برنزی",
    silver: "نقره‌ای",
    gold: "طلایی",
    diamond: "الماسی",
  };

export default function PermanentDiscountForm() {
  const [form, setForm] = useState<PermanentDiscountSettings>(defaultSettings);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(loadSettings());
    const token = localStorage.getItem("accessToken") || "";
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/marketing-settings/permanent_discount`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null)).then((value) => { if (value) setForm({ ...defaultSettings(), ...value }); }).catch(() => undefined);
  }, []);

  const previewLevel = useMemo(() => {
    const order: (keyof PermanentDiscountSettings["targetLevels"])[] = [
      "diamond",
      "gold",
      "silver",
      "bronze",
    ];
    return order.find((k) => form.targetLevels[k]) || "gold";
  }, [form.targetLevels]);

  const previewPercent = form.discountByLevel[previewLevel] || "5";
  const previewLabel = LEVEL_LABELS[previewLevel];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (!form.featureName.trim()) {
      setError("نام قابلیت الزامی است.");
      return;
    }
    const hasLevel = Object.values(form.targetLevels).some(Boolean);
    if (!hasLevel) {
      setError("حداقل یک سطح هدف را انتخاب کنید.");
      return;
    }
    const invalidLevel = Object.entries(form.discountByLevel).find(([level, value]) =>
      form.targetLevels[level as keyof PermanentDiscountSettings["targetLevels"]] &&
      (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100),
    );
    if (invalidLevel) {
      setError("درصد تخفیف هر سطح باید بین ۰ تا ۱۰۰ باشد.");
      return;
    }

    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
      const token = localStorage.getItem("accessToken") || "";
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/marketing-settings/permanent_discount`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ value: form }) });
      if (!response.ok) throw new Error("ذخیره در سرور انجام نشد");
      const syncResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/sync-now`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!syncResponse.ok) throw new Error("همگام‌سازی با افزونه انجام نشد");
      const syncResult = await syncResponse.json().catch(() => null);
      if (!syncResult?.success) throw new Error(syncResult?.message || "همگام‌سازی با افزونه انجام نشد");
      // برای نمایش در افزونه وردپرس هم ذخیره می‌شود (همگام‌سازی بعدی از پنل)
      localStorage.setItem(
        "woocaplus_permanent_discount_sync",
        JSON.stringify({
          ...form,
          updatedAt: new Date().toISOString(),
        }),
      );
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره‌سازی انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6"
      >
        <div className="mb-5 flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `${THEME_COLORS.brand800}15`,
              color: THEME_COLORS.brand800,
            }}
          >
            <BadgePercent size={20} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-text-primary sm:text-base">
              تنظیمات ادمین — تخفیف دائمی
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              تخفیف همیشگی بر اساس سطح عضویت باشگاه، بدون نیاز به کد تخفیف.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <InputField
            label="نام قابلیت"
            required
            value={form.featureName}
            onChange={(e) => setForm({ ...form, featureName: e.target.value })}
            className="w-full"
          />

          <div className="w-full space-y-2">
            <label className="px-1 text-[13px] font-medium text-text-primary">
              وضعیت
            </label>
            <div className="grid w-full grid-cols-2 gap-2">
              {(
                [
                  { id: "active", label: "فعال" },
                  { id: "paused", label: "غیرفعال" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setForm({ ...form, status: opt.id })}
                  className={`h-11 rounded-xl border text-sm font-medium transition-colors ${
                    form.status === opt.id
                      ? "border-brand-700 bg-bg-brand-soft text-brand-900"
                      : "border-border-base bg-bg-panel text-text-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <CustomDropdown
            label="نوع اعطا"
            required
            options={[
              { value: "auto_level", label: "خودکار بر اساس سطح کاربر" },
              { value: "manual_admin", label: "دستی توسط ادمین" },
              { value: "paid_membership", label: "مشروط به عضویت پولی" },
            ]}
            value={form.grantType}
            onChange={(v) =>
              setForm({
                ...form,
                grantType: v as PermanentDiscountSettings["grantType"],
              })
            }
            placeholder="نوع اعطا"
          />

          <div className="w-full space-y-2">
            <label className="px-1 text-[13px] font-medium text-text-primary">
              گروه هدف (سطح)
            </label>
            <div className="flex w-full flex-wrap gap-4 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
              {(
                Object.keys(LEVEL_LABELS) as Array<
                  keyof PermanentDiscountSettings["targetLevels"]
                >
              ).map((key) => (
                <CustomCheckbox
                  key={key}
                  label={LEVEL_LABELS[key]}
                  checked={form.targetLevels[key]}
                  onChange={(checked) =>
                    setForm({
                      ...form,
                      targetLevels: {
                        ...form.targetLevels,
                        [key]: checked,
                      },
                    })
                  }
                />
              ))}
            </div>
          </div>

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              Object.keys(LEVEL_LABELS) as Array<
                keyof PermanentDiscountSettings["discountByLevel"]
              >
            )
              .filter((key) => form.targetLevels[key])
              .map((key) => (
                <InputField
                  key={key}
                  label={`درصد تخفیف دائمی — ${LEVEL_LABELS[key]}`}
                  type="number"
                  value={form.discountByLevel[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      discountByLevel: {
                        ...form.discountByLevel,
                        [key]: e.target.value,
                      },
                    })
                  }
                  placeholder="۵"
                  className="w-full"
                />
              ))}
          </div>

          <CustomDropdown
            label="نحوه اعمال"
            required
            options={[
              { value: "auto_cart", label: "خودکار در سبد خرید" },
              { value: "activation_code", label: "نیاز به کد فعال‌سازی" },
            ]}
            value={form.applyMethod}
            onChange={(v) =>
              setForm({
                ...form,
                applyMethod: v as PermanentDiscountSettings["applyMethod"],
              })
            }
            placeholder="نحوه اعمال"
          />

          <CustomDropdown
            label="دسته‌بندی‌های مشمول"
            required
            options={[
              { value: "all", label: "همه محصولات" },
              {
                value: "exclude_sale",
                label: "استثنا کردن دسته خاص (مثلاً کالای حراجی)",
              },
            ]}
            value={form.categoryScope}
            onChange={(v) =>
              setForm({
                ...form,
                categoryScope: v as PermanentDiscountSettings["categoryScope"],
              })
            }
            placeholder="محدوده محصولات"
          />

          <div className="w-full space-y-2">
            <label className="px-1 text-[13px] font-medium text-text-primary">
              قابلیت ترکیب با سایر تخفیف‌ها
            </label>
            <div className="grid w-full grid-cols-2 gap-2">
              {(
                [
                  { id: true, label: "بله" },
                  { id: false, label: "خیر" },
                ] as const
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => setForm({ ...form, combinable: opt.id })}
                  className={`h-11 rounded-xl border text-sm font-medium transition-colors ${
                    form.combinable === opt.id
                      ? "border-brand-700 bg-bg-brand-soft text-brand-900"
                      : "border-border-base bg-bg-panel text-text-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <InputField
            label="مدت اعتبار"
            value={form.validityNote}
            onChange={(e) =>
              setForm({ ...form, validityNote: e.target.value })
            }
            className="w-full"
          />

          <InputField
            label="شرط تمدید/حذف — بازبینی سطح (ماه)"
            type="number"
            value={form.reviewMonths}
            onChange={(e) =>
              setForm({ ...form, reviewMonths: e.target.value })
            }
            placeholder="۳"
            className="w-full"
          />

          {error && <ValidationError message={error} show />}
          {saved && (
            <p className="text-sm font-medium text-success">
              تنظیمات تخفیف دائمی ذخیره شد.
            </p>
          )}

          <Button
            type="submit"
            disabled={saving}
            variant="primary"
            size="lg"
            hideIcon
            className="inline-flex items-center gap-2 px-5 py-2.5"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            ذخیره تنظیمات
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Eye size={18} style={{ color: THEME_COLORS.brand800 }} />
          <h3 className="text-sm font-bold text-text-primary">
            نمایش برای کاربر (پروفایل / صفحه مزایا)
          </h3>
        </div>
        <div className="space-y-4 rounded-xl border border-border-base bg-bg-panel p-4">
          <div>
            <p className="text-xs text-text-muted">عنوان</p>
            <p className="mt-1 text-sm font-bold text-text-primary">
              تخفیف همیشگی شما
            </p>
          </div>
          <div>
            <p className="text-xs text-text-muted">توضیح</p>
            <p className="mt-1 text-sm leading-7 text-text-secondary">
              «به عنوان عضو {previewLabel}، همیشه {previewPercent}٪ از قیمت هر
              خرید رو کمتر پرداخت می‌کنی — بدون نیاز به کد تخفیف»
            </p>
          </div>
          <div>
            <p className="text-xs text-text-muted">نمایش در سبد خرید</p>
            <p className="mt-1 text-sm text-text-secondary">
              خط جداگانه: «تخفیف عضویت {previewLabel}: −{previewPercent}٪» به‌صورت
              خودکار
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs text-text-muted">
              نوار پیشرفت به سطح بعد
            </p>
            <p className="mb-2 text-sm text-text-secondary">
              ۲ خرید دیگه تا رسیدن به سطح الماسی و تخفیف ۱۰٪
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-bg-page">
              <div
                className="h-full rounded-full"
                style={{
                  width: "66%",
                  backgroundColor: THEME_COLORS.brand800,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
