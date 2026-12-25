// components/sales-marketing/QuickBroadCastForm.tsx
"use client";

import Button from "@/components/ui/Button";
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  FileText,
  Users,
  Send,
  Loader2,
  Mail,
  MessageSquare,
} from "lucide-react";
import { JalaliDateTimePicker } from "@/components/ui/JalaliDateTimePicker";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import { SkeletonForm } from "@/components/ui/Skeleton";
import { woocaplusApi, type Customer } from "@/lib/woocaplus-api";
import { clubApi } from "@/lib/club-api";

const toFa = (n: number) => n.toLocaleString("fa-IR");

type RecipientType =
  | "club"
  | "inactive"
  | "all"
  | "diamond"
  | "gold"
  | "silver"
  | "bronze";
type NotificationType = "sms" | "email" | "both";

function normalizeTier(tier?: string | null) {
  const t = (tier || "").toLowerCase();
  if (t.includes("الماس") || t.includes("diamond")) return "diamond";
  if (t.includes("طلا") || t.includes("gold")) return "gold";
  if (t.includes("نقره") || t.includes("silver")) return "silver";
  if (t.includes("برنز") || t.includes("bronze")) return "bronze";
  return null;
}

const notificationTypeOptions: {
  value: NotificationType;
  label: string;
  icon: typeof MessageSquare;
}[] = [
  { value: "sms", label: "پیامک", icon: MessageSquare },
  { value: "email", label: "ایمیل", icon: Mail },
  { value: "both", label: "پیامک و ایمیل", icon: Bell },
];

export default function QuickBroadCastForm() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [recipients, setRecipients] = useState<RecipientType[]>([]);
  const [notificationType, setNotificationType] =
    useState<NotificationType>("sms");
  const [scheduleDateTime, setScheduleDateTime] = useState("");
  const [isScheduled, setIsScheduled] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingCounts(true);
      try {
        const res = await woocaplusApi.getCustomers(1, 200);
        if (cancelled) return;
        setCustomers(Array.isArray(res?.data) ? res.data : []);
      } catch {
        if (!cancelled) setCustomers([]);
      } finally {
        if (!cancelled) setLoadingCounts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const recipientOptions = useMemo(() => {
    const active = customers.filter((c) => (c as any).status !== "inactive");
    const inactive = customers.filter((c) => (c as any).status === "inactive");
    const club = customers.filter((c) => c.isMember);
    const byTier = (key: string) =>
      customers.filter((c) => normalizeTier(c.loyaltyTier) === key).length;

    return [
      { value: "all" as const, label: "ارسال به همه", count: customers.length },
      { value: "club" as const, label: "اعضای باشگاه", count: club.length },
      { value: "diamond" as const, label: "مشتریان الماس", count: byTier("diamond") },
      { value: "gold" as const, label: "مشتریان طلایی", count: byTier("gold") },
      { value: "silver" as const, label: "مشتریان نقره‌ای", count: byTier("silver") },
      { value: "bronze" as const, label: "مشتریان برنزی", count: byTier("bronze") },
      {
        value: "inactive" as const,
        label: "مشتریان غیرفعال",
        count: inactive.length || Math.max(0, customers.length - active.length),
      },
    ];
  }, [customers]);

  const handleRecipientToggle = (value: RecipientType) => {
    if (value === "all") {
      setRecipients(["all"]);
    } else {
      const next = recipients.filter((r) => r !== "all");
      if (next.includes(value)) {
        setRecipients(next.filter((r) => r !== value));
      } else {
        setRecipients([...next, value]);
      }
    }
  };

  const getTotalRecipients = () => {
    if (recipients.includes("all")) return customers.length;
    return recipients.reduce((sum, key) => {
      const opt = recipientOptions.find((o) => o.value === key);
      return sum + (opt?.count || 0);
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title || !message || recipients.length === 0) {
      setFeedback("لطفاً تمام فیلدهای ضروری را پر کنید.");
      return;
    }
    if (isScheduled && !scheduleDateTime) {
      setFeedback("لطفاً تاریخ و زمان ارسال را مشخص کنید.");
      return;
    }
    if (getTotalRecipients() === 0) {
      setFeedback("گیرنده‌ای برای ارسال یافت نشد.");
      return;
    }

    setIsSubmitting(true);
    try {
      const audienceFilter: Record<string, any> = {};
      if (recipients.includes("club")) audienceFilter.membersOnly = true;
      const tier = ["diamond", "gold", "silver", "bronze"].find((value) =>
        recipients.includes(value as RecipientType),
      );
      if (tier) audienceFilter.loyaltyTier = tier;
      const preview = await clubApi.messagePreview(audienceFilter) as { recipientCount?: number };
      const recipientCount = Number(preview.recipientCount || 0);
      if (!recipientCount) throw new Error("پس از حذف اعضای انصراف‌داده، گیرنده‌ای باقی نمانده است.");
      const draft: any = await clubApi.createMessageDraft({
        title: title.trim(),
        body: message.trim(),
        audienceFilter: { ...audienceFilter, notificationType, recipients },
        scheduledAt: isScheduled ? scheduleDateTime : undefined,
        idempotencyKey: `broadcast:${title.trim()}:${message.trim()}:${scheduleDateTime || "now"}`,
      });
      if (!isScheduled && draft?.id) await clubApi.dispatchMessageCampaign(String(draft.id));
      setFeedback(
        isScheduled
          ? `پیش‌نویس زمان‌بندی‌شده برای ${toFa(recipientCount)} نفر ذخیره شد.`
          : `اطلاع‌رسانی برای ${toFa(recipientCount)} نفر در backend ثبت شد.`,
      );
      setTitle("");
      setMessage("");
      setRecipients([]);
      setNotificationType("sms");
      setScheduleDateTime("");
      setIsScheduled(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearForm = () => {
    setTitle("");
    setMessage("");
    setRecipients([]);
    setNotificationType("sms");
    setScheduleDateTime("");
    setIsScheduled(false);
    setFeedback(null);
  };

  if (loadingCounts) {
    return <SkeletonForm fields={6} />;
  }

  return (
    <div className="mx-auto max-w-4xl rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10">
          <Bell size={20} className="text-brand" />
        </div>
        <h2 className="text-lg font-bold text-text-primary">
          ارسال اطلاع‌رسانی جدید
        </h2>
      </div>

      {feedback && (
        <div className="mb-4 rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-text-primary">
          {feedback}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            نوع اطلاع‌رسانی <span className="text-danger">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {notificationTypeOptions.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setNotificationType(option.value)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                    notificationType === option.value
                      ? "bg-brand text-white shadow-lg shadow-brand/30"
                      : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand"
                  }`}
                >
                  <Icon size={16} />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            عنوان پیام <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <FileText
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
              size={18}
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="مثال: اطلاع‌رسانی محصول جدید"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            متن پیام <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <FileText className="absolute right-3 top-3 text-text-subtle" size={18} />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[120px] w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="متن پیام خود را بنویسید..."
              required
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
            <span>{toFa(message.length)} کاراکتر</span>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            گیرندگان <span className="text-danger">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {recipientOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleRecipientToggle(option.value)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                  recipients.includes(option.value)
                    ? "bg-brand text-white shadow-lg shadow-brand/30"
                    : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand"
                }`}
              >
                <Users size={16} />
                <span>{option.label}</span>
                <span className="text-xs opacity-80">({toFa(option.count)})</span>
              </button>
            ))}
          </div>
          {recipients.length > 0 && (
            <div className="mt-3 rounded-xl border border-brand/30 bg-brand/5 px-4 py-2.5">
              <p className="text-sm text-text-primary">
                <span className="font-semibold">تعداد گیرندگان:</span>{" "}
                <span className="font-bold text-brand">
                  {toFa(getTotalRecipients())} نفر
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border-base bg-bg-page p-4">
          <div className="mb-3">
            <CustomCheckbox
              checked={isScheduled}
              onChange={setIsScheduled}
              label="زمان‌بندی ارسال"
            />
          </div>
          {isScheduled && (
            <JalaliDateTimePicker
              value={scheduleDateTime}
              onChange={setScheduleDateTime}
              placeholder="انتخاب تاریخ و زمان"
              label="تاریخ و زمان ارسال"
              required={isScheduled}
            />
          )}
        </div>

        <div className="flex items-center justify-start gap-3 border-t border-border-base pt-5">
          <Button
            type="submit"
            disabled={isSubmitting}
            variant="primary"
            size="lg"
            hideIcon
            className="flex items-center gap-2 px-5 py-2.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                در حال ذخیره...
              </>
            ) : (
              <>
                <Send size={18} />
                {isScheduled ? "زمان‌بندی ارسال" : "ثبت در صف ارسال"}
              </>
            )}
          </Button>
          <Button
            type="button"
            onClick={handleClearForm}
            variant="secondary"
            size="lg"
            hideIcon
            className="px-5 py-2.5"
          >
            پاک کردن فرم
          </Button>
        </div>
      </form>
    </div>
  );
}
