"use client";

import { useEffect, useState } from "react";
import { Crosshair, Loader2, Save, Trash2, Pencil, Search } from "lucide-react";
import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import ValidationError from "@/components/ui/ValidationError";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { THEME_COLORS } from "@/constants/themeColors";
import { clubApi } from "@/lib/club-api";

export type IntentRule = {
  id: string;
  name: string;
  status: "active" | "paused";
  signals: {
    repeatVisit: boolean;
    cartAbandoned: boolean;
    wishlist: boolean;
    compareSimilar: boolean;
  };
  thresholdVisits: string;
  thresholdHours: string;
  autoAction: string;
  rewardType: string;
  rewardAmount: string;
  sendTiming: string;
  sendDelayHours: string;
  channels: { sms: boolean; notification: boolean; email: boolean };
  frequencyCap: string;
  offerExpiryHours: string;
  createdAt: string;
};

const emptyRule = (): Omit<IntentRule, "id" | "createdAt"> => ({
  name: "بازدید مکرر بدون خرید",
  status: "active",
  signals: {
    repeatVisit: true,
    cartAbandoned: false,
    wishlist: false,
    compareSimilar: false,
  },
  thresholdVisits: "3",
  thresholdHours: "72",
  autoAction: "send_discount",
  rewardType: "product_percent",
  rewardAmount: "10",
  sendTiming: "delayed",
  sendDelayHours: "2",
  channels: { sms: true, notification: true, email: false },
  frequencyCap: "1_per_week",
  offerExpiryHours: "48",
});

export default function IntentMarketingForm() {
  const [form, setForm] = useState(emptyRule);
  const [rules, setRules] = useState<IntentRule[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [effectiveness, setEffectiveness] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ruleSearch, setRuleSearch] = useState("");

  useEffect(() => {
    (clubApi.intentRules() as Promise<any[]>).then((rows) => setRules((rows || []).map((row) => ({
      id: row.id, name: row.name, status: row.status, signals: row.signals,
      ...row.configuration, createdAt: row.createdAt,
    })))).catch(() => setError("دریافت قوانین ناموفق بود."));
    (clubApi.intentEffectiveness() as Promise<any>).then(setEffectiveness).catch(() => undefined);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("نام قانون الزامی است.");
      return;
    }
    if (!Object.values(form.signals).some(Boolean)) {
      setError("حداقل یک نوع سیگنال را انتخاب کنید.");
      return;
    }
    if (!Object.values(form.channels).some(Boolean)) {
      setError("حداقل یک کانال ارسال را انتخاب کنید.");
      return;
    }
    for (const [key, min, max] of [["thresholdVisits", 1, 100000], ["thresholdHours", 1, 8760], ["sendDelayHours", 0, 720], ["offerExpiryHours", 1, 720]] as const) {
      const value = Number((form as any)[key]);
      if (!Number.isInteger(value) || value < min || value > max) { setError(`${key} مقدار نامعتبر دارد.`); return; }
    }
    if (!Number.isFinite(Number(form.rewardAmount)) || Number(form.rewardAmount) < 0 || Number(form.rewardAmount) > 100) { setError("مقدار پاداش باید بین ۰ تا ۱۰۰ باشد."); return; }
    if (form.sendTiming === "delayed" && Number(form.sendDelayHours) < 1) { setError("تأخیر ارسال باید حداقل یک ساعت باشد."); return; }

    setSaving(true);
    try {
      const { id: _id, createdAt: _createdAt, signals, status, name, ...configuration } = form as IntentRule;
      const saved = editingId ? await clubApi.updateIntentRule(editingId, { name, status, signals, configuration }) as any : await clubApi.createIntentRule({ name, status, signals, configuration }) as any;
      setRules((prev) => editingId ? prev.map((r) => r.id === editingId ? { ...form, id: editingId, createdAt: r.createdAt } : r) : [{ ...form, id: saved.id, createdAt: saved.createdAt }, ...prev]);
      setEditingId(null);
      setForm(emptyRule());
    } catch (err: any) {
      setError(err?.message || "ذخیره قانون ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const editRule = (rule: IntentRule) => { setForm({ ...rule }); setEditingId(rule.id); setError(null); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await clubApi.deleteIntentRule(deleteId);
      setRules((prev) => prev.filter((r) => r.id !== deleteId));
    } catch (err: any) {
      setError(err?.message || "حذف قانون ناموفق بود.");
    }
    setDeleteId(null);
  };

  const visibleRules = rules.filter((r) => {
    const q = ruleSearch.trim().toLowerCase();
    if (!q) return true;
    return [r.name, r.status, r.autoAction, r.rewardType, r.sendTiming].some((value) => String(value || "").toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6">
      {effectiveness && <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">{[["کل", "total"], ["در انتظار", "pending"], ["بازخرید", "redeemed"], ["منقضی", "expired"], ["لغوشده", "cancelled"], ["نرخ بازخرید", "redemptionRate"]].map(([label, key]) => <div key={key} className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 text-center"><p className="text-xs text-text-muted">{label}</p><p className="mt-2 text-lg font-bold text-text-primary">{key === "redemptionRate" ? `${(Number(effectiveness[key] || 0) * 100).toLocaleString("fa-IR")}٪` : Number(effectiveness[key] || 0).toLocaleString("fa-IR")}</p></div>)}</div>}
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
            <Crosshair size={20} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-text-primary sm:text-base">
              تعریف «سیگنال قصد خرید»
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              قانون خودکار برای بازاریابی بر اساس رفتار کاربر قبل از خرید.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <InputField
            label="نام قانون (Rule)"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="مثلاً: بازدید مکرر بدون خرید"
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
              نوع سیگنال
            </label>
            <div className="flex w-full flex-col gap-3 rounded-xl border border-border-base bg-bg-panel px-4 py-3 sm:flex-row sm:flex-wrap">
              <CustomCheckbox
                label="بازدید مکرر از محصول"
                checked={form.signals.repeatVisit}
                onChange={(c) =>
                  setForm({
                    ...form,
                    signals: { ...form.signals, repeatVisit: c },
                  })
                }
              />
              <CustomCheckbox
                label="افزودن به سبد بدون خرید"
                checked={form.signals.cartAbandoned}
                onChange={(c) =>
                  setForm({
                    ...form,
                    signals: { ...form.signals, cartAbandoned: c },
                  })
                }
              />
              <CustomCheckbox
                label="افزودن به علاقه‌مندی‌ها"
                checked={form.signals.wishlist}
                onChange={(c) =>
                  setForm({
                    ...form,
                    signals: { ...form.signals, wishlist: c },
                  })
                }
              />
              <CustomCheckbox
                label="مقایسه چند محصول مشابه"
                checked={form.signals.compareSimilar}
                onChange={(c) =>
                  setForm({
                    ...form,
                    signals: { ...form.signals, compareSimilar: c },
                  })
                }
              />
            </div>
          </div>

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="آستانه فعال‌سازی — تعداد بازدید"
              type="number"
              value={form.thresholdVisits}
              onChange={(e) =>
                setForm({ ...form, thresholdVisits: e.target.value })
              }
              placeholder="۳"
              className="w-full"
            />
            <InputField
              label="آستانه فعال‌سازی — بازه زمانی (ساعت)"
              type="number"
              value={form.thresholdHours}
              onChange={(e) =>
                setForm({ ...form, thresholdHours: e.target.value })
              }
              placeholder="۷۲"
              className="w-full"
            />
          </div>

          <CustomDropdown
            label="اقدام خودکار"
            required
            options={[
              { value: "send_discount", label: "ارسال کد تخفیف" },
              { value: "send_reminder", label: "ارسال یادآوری" },
              { value: "show_banner", label: "نمایش بنر شخصی‌سازی‌شده" },
            ]}
            value={form.autoAction}
            onChange={(v) => setForm({ ...form, autoAction: v })}
            placeholder="اقدام خودکار"
          />

          <CustomDropdown
            label="نوع پاداش"
            required
            options={[
              {
                value: "product_percent",
                label: "درصد تخفیف مخصوص همان محصول",
              },
              { value: "bonus_points", label: "امتیاز اضافه" },
            ]}
            value={form.rewardType}
            onChange={(v) => setForm({ ...form, rewardType: v })}
            placeholder="نوع پاداش"
          />

          <InputField
            label={
              form.rewardType === "bonus_points"
                ? "مقدار پاداش (امتیاز)"
                : "مقدار پاداش (٪ روی همان محصول)"
            }
            type="number"
            value={form.rewardAmount}
            onChange={(e) => setForm({ ...form, rewardAmount: e.target.value })}
            placeholder="۱۰"
            className="w-full"
          />

          <CustomDropdown
            label="زمان ارسال"
            required
            options={[
              { value: "immediate", label: "بلافاصله" },
              { value: "delayed", label: "با تأخیر" },
            ]}
            value={form.sendTiming}
            onChange={(v) => setForm({ ...form, sendTiming: v })}
            placeholder="زمان ارسال"
          />

          {form.sendTiming === "delayed" && (
            <InputField
              label="تأخیر ارسال (ساعت)"
              type="number"
              value={form.sendDelayHours}
              onChange={(e) =>
                setForm({ ...form, sendDelayHours: e.target.value })
              }
              placeholder="۲"
              className="w-full"
            />
          )}

          <div className="w-full space-y-2">
            <label className="px-1 text-[13px] font-medium text-text-primary">
              کانال ارسال
            </label>
            <div className="flex w-full flex-wrap gap-4 rounded-xl border border-border-base bg-bg-panel px-4 py-3">
              <CustomCheckbox
                label="پیامک"
                checked={form.channels.sms}
                onChange={(c) =>
                  setForm({ ...form, channels: { ...form.channels, sms: c } })
                }
              />
              <CustomCheckbox
                label="نوتیفیکیشن"
                checked={form.channels.notification}
                onChange={(c) =>
                  setForm({
                    ...form,
                    channels: { ...form.channels, notification: c },
                  })
                }
              />
              <CustomCheckbox
                label="ایمیل"
                checked={form.channels.email}
                onChange={(c) =>
                  setForm({ ...form, channels: { ...form.channels, email: c } })
                }
              />
            </div>
          </div>

          <CustomDropdown
            label="سقف تکرار (جلوگیری از آزار کاربر)"
            required
            options={[
              { value: "1_per_week", label: "حداکثر یک‌بار در هفته برای هر کاربر" },
              { value: "1_per_day", label: "حداکثر یک‌بار در روز" },
              { value: "3_per_month", label: "حداکثر ۳ بار در ماه" },
            ]}
            value={form.frequencyCap}
            onChange={(v) => setForm({ ...form, frequencyCap: v })}
            placeholder="سقف تکرار"
          />

          <InputField
            label="انقضای پیشنهاد (ساعت)"
            type="number"
            value={form.offerExpiryHours}
            onChange={(e) =>
              setForm({ ...form, offerExpiryHours: e.target.value })
            }
            placeholder="۴۸"
            className="w-full"
          />

          {error && <ValidationError message={error} show />}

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
            {editingId ? "به‌روزرسانی قانون" : "ذخیره قانون"}
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-text-primary">قوانین ذخیره‌شده</h3>
          <div className="flex items-center gap-2 rounded-xl border border-border-base bg-bg-panel px-3 py-2 sm:w-80"><Search size={15} className="text-text-muted" /><input value={ruleSearch} onChange={(e) => setRuleSearch(e.target.value)} placeholder="جستجو در قوانین..." className="w-full bg-transparent text-xs outline-none" /></div>
        </div>
        {rules.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            هنوز قانونی تعریف نشده است.
          </p>
        ) : visibleRules.length === 0 ? <p className="py-8 text-center text-xs text-text-muted">نتیجه‌ای پیدا نشد.</p> : (
          <div className="overflow-x-auto rounded-xl border border-border-base"><table className="min-w-full text-right text-xs"><thead className="bg-bg-header-alt text-text-secondary"><tr><th className="px-3 py-3">نام</th><th className="px-3 py-3">سیگنال</th><th className="px-3 py-3">وضعیت</th><th className="px-3 py-3">کانال</th><th className="px-3 py-3">تأخیر</th><th className="px-3 py-3">انقضا</th><th className="px-3 py-3">پاداش</th><th className="px-3 py-3">تاریخ</th><th className="px-3 py-3">عملیات</th></tr></thead><tbody>
            {visibleRules.map((r) => (
              <tr
                key={r.id}
                className="border-t border-border-base bg-bg-panel"
              >
                <td className="px-3 py-3 font-semibold text-text-primary">{r.name}</td><td className="px-3 py-3 text-text-secondary">{Object.entries(r.signals || {}).filter(([, value]) => value).map(([key]) => key).join("، ") || "—"}</td><td className="px-3 py-3">{r.status === "active" ? "فعال" : "غیرفعال"}</td><td className="px-3 py-3">{Object.entries(r.channels || {}).filter(([, value]) => value).map(([key]) => key).join("، ") || "—"}</td><td className="px-3 py-3">{r.sendTiming === "immediate" ? "فوری" : `${r.sendDelayHours} ساعت`}</td><td className="px-3 py-3">{r.offerExpiryHours} ساعت</td><td className="px-3 py-3">{r.rewardAmount}٪</td><td className="px-3 py-3 text-text-muted">{r.createdAt ? new Date(r.createdAt).toLocaleDateString("fa-IR") : "—"}</td><td className="px-3 py-3"><div className="flex gap-2"><Button
                  type="button"
                  variant="primary"
                  size="sm"
                  hideIcon
                  className="ml-2 inline-flex items-center gap-1 px-3"
                  onClick={() => editRule(r)}
                ><Pencil size={14} /> ویرایش</Button><Button
                  type="button"
                  variant="danger"
                  size="sm"
                  hideIcon
                  className="inline-flex items-center gap-1 self-start px-3"
                  onClick={() => setDeleteId(r.id)}
                ><Trash2 size={14} /> حذف</Button></div></td>
              </tr>
            ))}</tbody></table></div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteId}
        title="حذف قانون"
        description="آیا از حذف این قانون قصد خرید اطمینان دارید؟"
        warning="این عملیات قابل بازگشت نیست."
        confirmText="بله، حذف شود"
        cancelText="انصراف"
        tone="danger"
        onConfirm={confirmDelete}
        onClose={() => setDeleteId(null)}
      />
    </div>
  );
}
