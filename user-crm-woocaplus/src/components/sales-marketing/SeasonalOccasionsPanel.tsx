"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2, Save, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import JalaliDatePicker from "@/components/ui/JalaliDatePicker";
import ValidationError from "@/components/ui/ValidationError";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { THEME_COLORS } from "@/constants/themeColors";
import { clubApi } from "@/lib/club-api";

export type OccasionItem = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  annualRepeat: boolean;
  categoriesMode: "manual" | "auto_learn";
  categoriesText: string;
  presaleDays: string;
  priority: "high" | "medium" | "low";
};

const emptyOccasion = (): Omit<OccasionItem, "id"> => ({
  name: "یلدا",
  startDate: "",
  endDate: "",
  annualRepeat: true,
  categoriesMode: "manual",
  categoriesText: "آجیل، میوه، دکور",
  presaleDays: "20",
  priority: "high",
});

const PRIORITY_LABEL: Record<OccasionItem["priority"], string> = {
  high: "بالا",
  medium: "متوسط",
  low: "پایین",
};

export default function SeasonalOccasionsPanel() {
  const [form, setForm] = useState(emptyOccasion);
  const [items, setItems] = useState<OccasionItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (clubApi.listOccasions() as Promise<any[]>).then((rows) => {
      if (cancelled) return;
      setItems((rows || []).filter((row) => !row.isSystem).map((row) => ({
        id: row.id,
        name: row.title,
        startDate: row.metadata?.startDate || "",
        endDate: row.metadata?.endDate || "",
        annualRepeat: row.metadata?.annualRepeat !== false,
        categoriesMode: row.metadata?.categoriesMode || "manual",
        categoriesText: row.metadata?.categoriesText || "",
        presaleDays: String(row.metadata?.presaleDays || "20"),
        priority: row.metadata?.priority || "medium",
      })));
    }).catch(() => setError("دریافت مناسبت‌ها ناموفق بود."));
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("نام مناسبت الزامی است.");
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError("تاریخ شروع و پایان را مشخص کنید.");
      return;
    }
    setSaving(true);
    try {
      const dateParts = form.startDate.split(/[\/-]/).map(Number);
      if (dateParts.length < 3 || !dateParts[1] || !dateParts[2]) {
        throw new Error("تاریخ شروع جلالی نامعتبر است.");
      }
      const created = await clubApi.createOccasion({
        title: form.name.trim(), month: dateParts[1], day: dateParts[2],
        metadata: { ...form },
      }) as any;
      setItems((prev) => [{ ...form, id: created.id }, ...prev]);
      setForm(emptyOccasion());
    } catch (err: any) {
      setError(err?.message || "ذخیره مناسبت ناموفق بود.");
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
            <CalendarDays size={20} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-text-primary sm:text-base">
              تعریف مناسبت / فصل
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              هر آیتم تقویم برای پایش AI و پیشنهاد کمپین استفاده می‌شود.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <InputField
            label="نام مناسبت"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="مثلاً: یلدا"
            className="w-full"
          />

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <JalaliDatePicker
              label="تاریخ شروع"
              required
              value={form.startDate}
              onChange={(v) => setForm({ ...form, startDate: v })}
              placeholder="انتخاب تاریخ"
            />
            <JalaliDatePicker
              label="تاریخ پایان"
              required
              value={form.endDate}
              onChange={(v) => setForm({ ...form, endDate: v })}
              placeholder="انتخاب تاریخ"
            />
          </div>

          <div className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3">
            <CustomCheckbox
              label="تکرار خودکار سالانه"
              checked={form.annualRepeat}
              onChange={(c) => setForm({ ...form, annualRepeat: c })}
            />
          </div>

          <CustomDropdown
            label="دسته‌بندی‌های مرتبط"
            required
            options={[
              { value: "manual", label: "انتخاب دستی دسته‌بندی‌ها" },
              {
                value: "auto_learn",
                label: "یادگیری خودکار از فروش سال قبل",
              },
            ]}
            value={form.categoriesMode}
            onChange={(v) =>
              setForm({
                ...form,
                categoriesMode: v as OccasionItem["categoriesMode"],
              })
            }
            placeholder="نحوه انتخاب دسته"
          />

          {form.categoriesMode === "manual" && (
            <InputField
              label="دسته‌بندی‌ها (با کاما جدا کنید)"
              value={form.categoriesText}
              onChange={(e) =>
                setForm({ ...form, categoriesText: e.target.value })
              }
              placeholder="آجیل، میوه، دکور"
              className="w-full"
            />
          )}

          <InputField
            label="بازه پیشنهاد پیش‌فروش (روز قبل از مناسبت)"
            type="number"
            value={form.presaleDays}
            onChange={(e) => setForm({ ...form, presaleDays: e.target.value })}
            placeholder="۲۰"
            className="w-full"
          />

          <CustomDropdown
            label="اولویت (برای مرتب‌سازی هشدارها)"
            required
            options={[
              { value: "high", label: "بالا" },
              { value: "medium", label: "متوسط" },
              { value: "low", label: "پایین" },
            ]}
            value={form.priority}
            onChange={(v) =>
              setForm({ ...form, priority: v as OccasionItem["priority"] })
            }
            placeholder="اولویت"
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
            ذخیره مناسبت
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <h3 className="mb-4 text-sm font-bold text-text-primary">
          مناسبت‌های ثبت‌شده
        </h3>
        {items.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            هنوز مناسبتی ثبت نشده است.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-border-base bg-bg-panel px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    {item.startDate} تا {item.endDate} — اولویت:{" "}
                    {PRIORITY_LABEL[item.priority]}
                    {item.annualRepeat ? " — تکرار سالانه" : ""}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  hideIcon
                  className="inline-flex items-center gap-1 self-start px-3"
                  onClick={() => setDeleteId(item.id)}
                >
                  <Trash2 size={14} />
                  حذف
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmModal
        open={!!deleteId}
        title="حذف مناسبت"
        description="آیا از حذف این مناسبت اطمینان دارید؟"
        confirmText="بله، حذف شود"
        cancelText="انصراف"
        tone="danger"
        onConfirm={async () => {
          if (!deleteId) return;
          try {
            await clubApi.deleteOccasion(deleteId);
            setItems((prev) => prev.filter((i) => i.id !== deleteId));
          } catch (err: any) {
            setError(err?.message || "حذف مناسبت ناموفق بود.");
          }
          setDeleteId(null);
        }}
        onClose={() => setDeleteId(null)}
      />
    </div>
  );
}
