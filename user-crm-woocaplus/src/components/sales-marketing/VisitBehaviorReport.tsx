"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Clock3,
  CalendarDays,
  TrendingUp,
  Moon,
  Link2,
  Save,
  Loader2,
  Info,
} from "lucide-react";
import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import ValidationError from "@/components/ui/ValidationError";
import { THEME_COLORS } from "@/constants/themeColors";

type HeatLevel = "کم" | "متوسط" | "زیاد" | "خیلی زیاد";

type MonitorSettings = {
  featureName: string;
  status: "active" | "paused";
  sources: {
    session: boolean;
    productVisit: boolean;
    orderTime: boolean;
  };
  range: "7" | "30" | "90" | "custom";
  customDays: string;
  userType: "all" | "members" | "by_level";
  hourGranularity: "1h" | "3h";
};

const STORAGE_KEY = "woocaplus_peak_hours_monitor";

const DAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنج‌شنبه",
  "جمعه",
] as const;

const HOURS_3H = [
  "۰-۳",
  "۳-۶",
  "۶-۹",
  "۹-۱۲",
  "۱۲-۱۵",
  "۱۵-۱۸",
  "۱۸-۲۱",
  "۲۱-۲۴",
] as const;

/** داده نمونه نمودار حرارتی (روز × بازه ۳ ساعته) */
const HEAT_DATA: number[][] = [
  [2, 1, 5, 11, 12, 7, 14, 10], // شنبه
  [2, 1, 4, 9, 10, 6, 12, 9], // یکشنبه
  [1, 1, 5, 10, 11, 7, 13, 10], // دوشنبه
  [2, 1, 6, 11, 12, 8, 14, 11], // سه‌شنبه
  [2, 1, 5, 10, 11, 7, 15, 12], // چهارشنبه
  [3, 1, 6, 12, 13, 9, 17, 14], // پنج‌شنبه
  [2, 1, 4, 8, 9, 6, 11, 8], // جمعه
];

const defaultSettings = (): MonitorSettings => ({
  featureName: "تحلیل ساعات و روزهای پربازدید",
  status: "active",
  sources: { session: true, productVisit: true, orderTime: true },
  range: "30",
  customDays: "45",
  userType: "all",
  hourGranularity: "3h",
});

function toFa(n: number) {
  return n.toLocaleString("fa-IR");
}

function levelFromValue(v: number, max: number): HeatLevel {
  const ratio = max > 0 ? v / max : 0;
  if (ratio >= 0.85) return "خیلی زیاد";
  if (ratio >= 0.6) return "زیاد";
  if (ratio >= 0.35) return "متوسط";
  return "کم";
}

function cellBg(v: number, max: number) {
  const ratio = max > 0 ? v / max : 0;
  if (ratio >= 0.85) return "rgba(15, 76, 129, 0.95)";
  if (ratio >= 0.65) return "rgba(30, 100, 160, 0.85)";
  if (ratio >= 0.45) return "rgba(59, 130, 180, 0.7)";
  if (ratio >= 0.25) return "rgba(96, 165, 210, 0.55)";
  return "rgba(186, 220, 240, 0.55)";
}

function cellTextColor(v: number, max: number) {
  return max > 0 && v / max >= 0.45 ? "#fff" : "#1e3a5f";
}

export default function VisitBehaviorReport() {
  const [settings, setSettings] = useState<MonitorSettings>(defaultSettings);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showLabels, setShowLabels] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSettings({ ...defaultSettings(), ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);

  const maxVal = useMemo(
    () => Math.max(...HEAT_DATA.flatMap((row) => row)),
    [],
  );

  const summary = useMemo(() => {
    let best = { day: 0, hour: 0, value: -1 };
    let weak = { day: 0, hour: 0, value: Infinity };
    let total = 0;

    HEAT_DATA.forEach((row, di) => {
      row.forEach((v, hi) => {
        total += v;
        if (v > best.value) best = { day: di, hour: hi, value: v };
        if (v < weak.value) weak = { day: di, hour: hi, value: v };
      });
    });

    const bestShare = total > 0 ? Math.round((best.value / total) * 100) : 0;

    return {
      bestHour: HOURS_3H[best.hour],
      bestDay: DAYS[best.day],
      bestShare,
      weakHour: HOURS_3H[weak.hour],
      suggestionShort: `${DAYS[best.day]} — بازه ${HOURS_3H[best.hour]}`,
    };
  }, []);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!settings.featureName.trim()) {
      setError("نام قابلیت الزامی است.");
      return;
    }
    if (!Object.values(settings.sources).some(Boolean)) {
      setError("حداقل یک منبع داده را انتخاب کنید.");
      return;
    }
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const campaignHref = `/campaigns/new-campaigns?title=${encodeURIComponent(
    `کمپین پیک بازدید — ${summary.suggestionShort}`,
  )}`;

  return (
    <div className="space-y-6">
      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "بهترین ساعت روز",
            value: summary.bestHour.replace("-", "–"),
            icon: Clock3,
          },
          {
            label: "بهترین روز هفته",
            value: summary.bestDay,
            icon: CalendarDays,
          },
          {
            label: "سهم بهترین بازه",
            value: `${toFa(summary.bestShare)}٪`,
            icon: TrendingUp,
          },
          {
            label: "ضعیف‌ترین بازه",
            value: `${summary.weakHour.replace("-", "–")} صبح`,
            icon: Moon,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-border-base bg-bg-panel p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs text-text-muted">{card.label}</p>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${THEME_COLORS.brand800}15`,
                    color: THEME_COLORS.brand800,
                  }}
                >
                  <Icon size={16} />
                </span>
              </div>
              <p className="text-xl font-bold text-text-primary">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* کارت خلاصه متنی */}
      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <h2 className="mb-4 text-sm font-bold text-text-primary">
          کارت خلاصه
        </h2>
        <div className="divide-y divide-border-base rounded-xl border border-border-base bg-bg-panel">
          {[
            {
              section: "بهترین ساعت روز",
              content: `«۲۰:۰۰ تا ۲۲:۰۰ — ${toFa(summary.bestShare)}٪ کل بازدیدهای روزانه»`,
            },
            {
              section: "بهترین روز هفته",
              content: `«${summary.bestDay}»`,
            },
            {
              section: "ضعیف‌ترین بازه",
              content: "«۳:۰۰ تا ۶:۰۰ صبح»",
            },
            {
              section: "پیشنهاد خودکار",
              content: `«بهترین زمان برای ارسال پیامک/کمپین: ${summary.bestDay} ساعت ۲۰:۰۰»`,
            },
          ].map((row) => (
            <div
              key={row.section}
              className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4"
            >
              <span className="text-[13px] font-semibold text-text-primary">
                {row.section}
              </span>
              <span className="text-[13px] text-text-secondary">
                {row.content}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Heatmap */}
      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              نمودار حرارتی روز × ساعت
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              شدت بازدید بر اساس روز هفته و بازه زمانی
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="rounded-xl border border-border-base bg-bg-panel px-3 py-2 text-xs font-medium text-text-secondary"
          >
            {showLabels ? "نمایش عدد" : "نمایش برچسب کم/زیاد"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div
              className="mb-2 grid gap-1.5"
              style={{
                gridTemplateColumns: `5.5rem repeat(${HOURS_3H.length}, minmax(3.5rem, 1fr))`,
              }}
            >
              <div />
              {HOURS_3H.map((h) => (
                <div
                  key={h}
                  className="text-center text-[11px] font-medium text-text-muted"
                >
                  {h}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              {DAYS.map((day, di) => (
                <div
                  key={day}
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `5.5rem repeat(${HOURS_3H.length}, minmax(3.5rem, 1fr))`,
                  }}
                >
                  <div className="flex items-center justify-end pe-2 text-[12px] font-medium text-text-secondary">
                    {day}
                  </div>
                  {HEAT_DATA[di].map((v, hi) => (
                    <div
                      key={`${day}-${hi}`}
                      title={`${day} ${HOURS_3H[hi]}: ${toFa(v)}`}
                      className="flex h-10 items-center justify-center rounded-lg text-[11px] font-bold"
                      style={{
                        backgroundColor: cellBg(v, maxVal),
                        color: cellTextColor(v, maxVal),
                      }}
                    >
                      {showLabels ? levelFromValue(v, maxVal) : toFa(v)}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2 text-[11px] text-text-muted">
              <span>کم</span>
              <div className="flex gap-1">
                {[0.1, 0.3, 0.5, 0.7, 0.9].map((r) => (
                  <span
                    key={r}
                    className="h-3 w-6 rounded"
                    style={{
                      backgroundColor: cellBg(r * maxVal, maxVal),
                    }}
                  />
                ))}
              </div>
              <span>زیاد</span>
            </div>
          </div>
        </div>
      </div>

      {/* تنظیمات پایش */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6"
      >
        <h2 className="mb-1 text-sm font-bold text-text-primary">
          فرم تنظیمات پایش (سمت ادمین)
        </h2>
        <p className="mb-5 text-xs text-text-muted">
          پیکربندی منبع داده و بازه گزارش تحلیل ساعات پربازدید
        </p>

        <div className="space-y-5">
          <InputField
            label="نام قابلیت"
            required
            value={settings.featureName}
            onChange={(e) =>
              setSettings({ ...settings, featureName: e.target.value })
            }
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
                  onClick={() =>
                    setSettings({ ...settings, status: opt.id })
                  }
                  className={`h-11 rounded-xl border text-sm font-medium ${
                    settings.status === opt.id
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
              منبع داده
            </label>
            <div className="flex w-full flex-col gap-3 rounded-xl border border-border-base bg-bg-panel px-4 py-3 sm:flex-row sm:flex-wrap">
              <CustomCheckbox
                label="ورود به سایت (Session)"
                checked={settings.sources.session}
                onChange={(c) =>
                  setSettings({
                    ...settings,
                    sources: { ...settings.sources, session: c },
                  })
                }
              />
              <CustomCheckbox
                label="بازدید صفحه محصول"
                checked={settings.sources.productVisit}
                onChange={(c) =>
                  setSettings({
                    ...settings,
                    sources: { ...settings.sources, productVisit: c },
                  })
                }
              />
              <CustomCheckbox
                label="زمان ثبت سفارش"
                checked={settings.sources.orderTime}
                onChange={(c) =>
                  setSettings({
                    ...settings,
                    sources: { ...settings.sources, orderTime: c },
                  })
                }
              />
            </div>
          </div>

          <CustomDropdown
            label="بازه زمانی گزارش"
            required
            options={[
              { value: "7", label: "۷ روز اخیر" },
              { value: "30", label: "۳۰ روز اخیر" },
              { value: "90", label: "۹۰ روز اخیر" },
              { value: "custom", label: "سفارشی" },
            ]}
            value={settings.range}
            onChange={(v) =>
              setSettings({
                ...settings,
                range: v as MonitorSettings["range"],
              })
            }
            placeholder="بازه زمانی"
          />

          {settings.range === "custom" && (
            <InputField
              label="تعداد روز سفارشی"
              type="number"
              value={settings.customDays}
              onChange={(e) =>
                setSettings({ ...settings, customDays: e.target.value })
              }
              className="w-full"
            />
          )}

          <CustomDropdown
            label="نوع کاربر مورد بررسی"
            required
            options={[
              { value: "all", label: "همه کاربران" },
              { value: "members", label: "فقط اعضای باشگاه" },
              { value: "by_level", label: "تفکیک بر اساس سطح" },
            ]}
            value={settings.userType}
            onChange={(v) =>
              setSettings({
                ...settings,
                userType: v as MonitorSettings["userType"],
              })
            }
            placeholder="نوع کاربر"
          />

          <CustomDropdown
            label="گرانولاریتی ساعت"
            required
            options={[
              { value: "1h", label: "بازه‌های ۱ ساعته" },
              {
                value: "3h",
                label: "بازه‌های ۳ ساعته (صبح، ظهر، عصر، شب)",
              },
            ]}
            value={settings.hourGranularity}
            onChange={(v) =>
              setSettings({
                ...settings,
                hourGranularity: v as MonitorSettings["hourGranularity"],
              })
            }
            placeholder="گرانولاریتی"
          />

          {error && <ValidationError message={error} show />}
          {saved && (
            <p className="text-sm font-medium text-success">
              تنظیمات پایش ذخیره شد.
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

      {/* داده‌های تکمیلی */}
      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <h2 className="mb-4 text-sm font-bold text-text-primary">
          داده‌های مرتبط قابل افزودن (تکمیلی)
        </h2>
        <div className="divide-y divide-border-base rounded-xl border border-border-base bg-bg-panel">
          {[
            {
              metric: "نرخ تبدیل بر اساس ساعت",
              use: "نه فقط بازدید؛ کدام ساعت بیشترین خرید واقعی انجام می‌شود",
            },
            {
              metric: "میانگین زمان حضور در سایت به تفکیک ساعت",
              use: "تشخیص کیفیت بازدید",
            },
            {
              metric: "مقایسه با هفته/ماه قبل",
              use: "نمایش روند صعودی یا نزولی",
            },
          ].map((row) => (
            <div
              key={row.metric}
              className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-2"
            >
              <span className="text-[13px] font-semibold text-text-primary">
                {row.metric}
              </span>
              <span className="text-[13px] text-text-secondary">{row.use}</span>
            </div>
          ))}
        </div>
      </div>

      {/* اتصال خودکارسازی */}
      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Link2 size={18} style={{ color: THEME_COLORS.brand800 }} />
          <h2 className="text-sm font-bold text-text-primary">
            اتصال به بخش‌های دیگر (خودکارسازی)
          </h2>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-border-base bg-bg-panel p-4">
            <p className="text-[13px] font-semibold text-text-primary">
              زمان‌بندی کمپین (بازاریابی مبتنی بر قصد خرید)
            </p>
            <p className="mt-1 text-xs leading-6 text-text-secondary">
              پیشنهاد خودکار: «ارسال پیامک‌ها رو برای ۲۰:۰۰ پنج‌شنبه زمان‌بندی
              کن»
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                href="/sales-marketing/intent-marketing"
                variant="secondary"
                size="sm"
                hideIcon
              >
                رفتن به قصد خرید
              </Button>
              <Button href={campaignHref} variant="primary" size="sm" hideIcon>
                ساخت کمپین در این ساعت
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border-base bg-bg-panel p-4">
            <p className="text-[13px] font-semibold text-text-primary">
              تقویم هوشمند فصلی
            </p>
            <p className="mt-1 text-xs leading-6 text-text-secondary">
              ترکیب دو داده: «نزدیک یلدا هست + ساعت پیک بازدید ۲۰:۰۰ است، پس
              کمپین رو این ساعت شروع کن»
            </p>
            <div className="mt-3">
              <Button
                href="/sales-marketing/seasonal-calendar/ai-suggestions"
                variant="secondary"
                size="sm"
                hideIcon
              >
                پیشنهادات AI تقویم
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm leading-7 text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            این گزارش باید به نرخ تبدیل هم وصل باشد، نه فقط تعداد بازدید —
            چون ساعت پربازدید لزوماً ساعت پرفروش نیست (مثلاً شب مرور، صبح
            خرید). بدون این تفکیک، زمان‌بندی کمپین ممکن است اشتباه شود.
          </p>
        </div>
      </div>
    </div>
  );
}
