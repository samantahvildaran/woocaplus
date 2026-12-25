"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2, Save } from "lucide-react";
import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import ValidationError from "@/components/ui/ValidationError";
import { THEME_COLORS } from "@/constants/themeColors";

type Settings = {
  featureName: string;
  status: "active" | "paused";
  calendarSourceNote: string;
  predictionDays: string;
  dataSources: {
    lastYearSales: boolean;
    inventory: boolean;
    visitTrends: boolean;
  };
  notify: { panel: boolean; email: boolean; sms: boolean };
  sensitivity: "conservative" | "balanced" | "aggressive";
};

const STORAGE_KEY = "woocaplus_seasonal_calendar_settings";

const defaults = (): Settings => ({
  featureName: "تقویم هوشمند فصلی محصولات",
  status: "active",
  calendarSourceNote:
    "تقویم شمسی پیش‌فرض (نوروز، یلدا، محرم...) + امکان افزودن دستی",
  predictionDays: "30",
  dataSources: {
    lastYearSales: true,
    inventory: true,
    visitTrends: true,
  },
  notify: { panel: true, email: true, sms: false },
  sensitivity: "balanced",
});

export default function SeasonalCalendarSettingsForm() {
  const [form, setForm] = useState<Settings>(defaults);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setForm({ ...defaults(), ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
    const token = localStorage.getItem("accessToken") || "";
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/marketing-settings/seasonal_calendar`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null)).then((value) => { if (value) setForm({ ...defaults(), ...value }); }).catch(() => undefined);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!form.featureName.trim()) {
      setError("نام قابلیت الزامی است.");
      return;
    }
    if (!Object.values(form.dataSources).some(Boolean)) {
      setError("حداقل یک منبع داده برای تحلیل AI انتخاب کنید.");
      return;
    }
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
      const token = localStorage.getItem("accessToken") || "";
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/marketing-settings/seasonal_calendar`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ value: form }) });
      if (!response.ok) throw new Error("ذخیره تنظیمات در سرور انجام نشد");
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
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
          <CalendarDays size={20} />
        </span>
        <div>
          <h2 className="text-sm font-bold text-text-primary sm:text-base">
            فرم تنظیمات کلی (سمت ادمین)
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            پیکربندی تقویم هوشمند فصلی و منابع تحلیل AI.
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
                className={`h-11 rounded-xl border text-sm font-medium ${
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

        <div className="w-full space-y-2">
          <label className="px-1 text-[13px] font-medium text-text-primary">
            منبع تقویم مناسبت‌ها
          </label>
          <div className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-[13px] text-text-secondary">
            {form.calendarSourceNote}
          </div>
        </div>

        <InputField
          label="بازه پیش‌بینی (روز قبل از هر مناسبت)"
          type="number"
          required
          value={form.predictionDays}
          onChange={(e) => setForm({ ...form, predictionDays: e.target.value })}
          placeholder="۳۰"
          className="w-full"
        />

        <div className="w-full space-y-2">
          <label className="px-1 text-[13px] font-medium text-text-primary">
            منابع داده برای تحلیل AI
          </label>
          <div className="flex w-full flex-col gap-3 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
            <CustomCheckbox
              label="تاریخچه فروش سال قبل"
              checked={form.dataSources.lastYearSales}
              onChange={(c) =>
                setForm({
                  ...form,
                  dataSources: { ...form.dataSources, lastYearSales: c },
                })
              }
            />
            <CustomCheckbox
              label="موجودی انبار"
              checked={form.dataSources.inventory}
              onChange={(c) =>
                setForm({
                  ...form,
                  dataSources: { ...form.dataSources, inventory: c },
                })
              }
            />
            <CustomCheckbox
              label="روند بازدید سایت"
              checked={form.dataSources.visitTrends}
              onChange={(c) =>
                setForm({
                  ...form,
                  dataSources: { ...form.dataSources, visitTrends: c },
                })
              }
            />
          </div>
        </div>

        <div className="w-full space-y-2">
          <label className="px-1 text-[13px] font-medium text-text-primary">
            نحوه اطلاع‌رسانی به ادمین
          </label>
          <div className="flex w-full flex-wrap gap-4 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
            <CustomCheckbox
              label="نوتیفیکیشن پنل"
              checked={form.notify.panel}
              onChange={(c) =>
                setForm({ ...form, notify: { ...form.notify, panel: c } })
              }
            />
            <CustomCheckbox
              label="ایمیل"
              checked={form.notify.email}
              onChange={(c) =>
                setForm({ ...form, notify: { ...form.notify, email: c } })
              }
            />
            <CustomCheckbox
              label="پیامک"
              checked={form.notify.sms}
              onChange={(c) =>
                setForm({ ...form, notify: { ...form.notify, sms: c } })
              }
            />
          </div>
        </div>

        <CustomDropdown
          label="سطح حساسیت پیشنهاد"
          required
          options={[
            { value: "conservative", label: "محافظه‌کارانه" },
            { value: "balanced", label: "متعادل" },
            { value: "aggressive", label: "تهاجمی (زودتر هشدار بده)" },
          ]}
          value={form.sensitivity}
          onChange={(v) =>
            setForm({
              ...form,
              sensitivity: v as Settings["sensitivity"],
            })
          }
          placeholder="سطح حساسیت"
        />

        {error && <ValidationError message={error} show />}
        {saved && (
          <p className="text-sm font-medium text-success">
            تنظیمات تقویم هوشمند ذخیره شد.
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
  );
}
