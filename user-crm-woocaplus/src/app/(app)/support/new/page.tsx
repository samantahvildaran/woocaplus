"use client";
import Button from "@/components/ui/Button";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ticketApi, DEPARTMENTS } from "@/lib/support-api";
import { getProfile } from "@/lib/auth-api";
import Notification from "@/components/ui/Notification";
import {
  ArrowRight,
  Upload,
  X,
  AlertCircle,
  HelpCircle,
  Truck,
  XCircle,
  MoreHorizontal,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Building2,
} from "lucide-react";
import Link from "next/link";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";

type Priority = "کم" | "متوسط" | "زیاد" | "فوری";
type Category =
  | "مشکل سفارش"
  | "پیگیری ارسال"
  | "لغو سفارش"
  | "پرسش عمومی"
  | "سایر";

const categoryOptions: DropdownOption[] = [
  { value: "مشکل سفارش", label: "مشکل سفارش", icon: AlertCircle },
  { value: "پیگیری ارسال", label: "پیگیری ارسال", icon: Truck },
  { value: "لغو سفارش", label: "لغو سفارش", icon: XCircle },
  { value: "پرسش عمومی", label: "پرسش عمومی", icon: HelpCircle },
  { value: "سایر", label: "سایر", icon: MoreHorizontal },
];

const departmentOptions: DropdownOption[] = DEPARTMENTS.map((d) => ({
  value: d,
  label: d,
  icon: Building2,
}));

const priorityOptions: DropdownOption[] = [
  { value: "کم", label: "کم", icon: CheckCircle2 },
  { value: "متوسط", label: "متوسط", icon: AlertTriangle },
  { value: "زیاد", label: "زیاد", icon: AlertCircle },
  { value: "فوری", label: "فوری", icon: Zap },
];

export default function NewTicketPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    title: "",
    category: "پرسش عمومی" as Category,
    department: "عمومی" as (typeof DEPARTMENTS)[number],
    priority: "متوسط" as Priority,
    description: "",
  });

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);

  const [attachments, setAttachments] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [notif, setNotif] = useState<{
    show: boolean;
    title: string;
    message: string;
    type: "success" | "danger" | "warning" | "info";
  }>({ show: false, title: "", message: "", type: "success" });

  const showNotif = (
    title: string,
    message: string,
    type: "success" | "danger" | "warning" | "info" = "success"
  ) => setNotif({ show: true, title, message, type });

  // بارگذاری اطلاعات کاربر از پروفایل بکند یوزر (NestJS)
  useEffect(() => {
    async function fetchProfile() {
      try {
        const user = await getProfile();
        const name =
          [user?.firstName, user?.familyName].filter(Boolean).join(" ").trim() ||
          user?.username ||
          "";
        const email = user?.email || "";
        const mobile = user?.mobile || "";
        setCustomerName(name);
        setCustomerEmail(email);
        setCustomerMobile(mobile);
      } catch {
        // اگر پروفایل در دسترس نبود، کاربر باید دوباره وارد شود
      } finally {
        setProfileLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const valid = files.filter((f) => ALLOWED_FILE_TYPES.includes(f.type));

      if (valid.length < files.length) {
        showNotif(
          "فرمت نامعتبر",
          "فقط فایل‌های JPG، PNG و PDF قابل ارسال هستند",
          "danger",
        );
      }

      if (valid.length > 0) {
        setAttachments((prev) => [...prev, ...valid]);
      }

      e.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showNotif("خطا", "لطفاً عنوان تیکت را وارد کنید", "danger");
      return;
    }
    if (!form.description.trim()) {
      showNotif("خطا", "لطفاً توضیحات را وارد کنید", "danger");
      return;
    }
    // شناسه کاربر: ایمیل در صورت وجود، در غیر این صورت موبایل
    const identifier = customerEmail.trim() || customerMobile.trim();
    if (!customerName.trim() || !identifier) {
      showNotif("خطا", "اطلاعات کاربری شما یافت نشد. لطفاً دوباره وارد شوید.", "danger");
      return;
    }

    try {
      setSubmitting(true);
      await ticketApi.create({
        title: form.title,
        customer_name: customerName,
        customer_email: identifier,
        tag: form.category,
        department: form.department,
        priority: form.priority,
        body: form.description,
        attachments,
      });
      showNotif("تیکت ثبت شد", "تیکت شما با موفقیت ثبت شد و به زودی بررسی می‌شود", "success");
      setTimeout(() => router.push("/support/tickets"), 1800);
    } catch (err: any) {
      showNotif(
        "خطا در ثبت تیکت",
        err?.message || "لطفاً اتصال اینترنت خود را بررسی کنید",
        "danger"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      dir="rtl"
      className="bg-bg-page p-4 text-right text-text-primary sm:p-6"
    >
      <Notification
        show={notif.show}
        title={notif.title}
        message={notif.message}
        type={notif.type}
        onClose={() => setNotif((n) => ({ ...n, show: false }))}
      />

      <section className="mx-auto max-w-3xl overflow-visible rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
        <div className="flex items-center justify-between border-b border-border-base px-5 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/support/tickets"
              className="rounded-xl p-2 text-text-secondary transition-colors hover:bg-bg-brand-soft hover:text-brand"
            >
              <ArrowRight size={20} />
            </Link>
            <h1 className="text-lg font-semibold text-text-primary">
              ایجاد تیکت جدید
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-6">
          {/* نمایش اطلاعات کاربر (فقط نمایشی، غیرقابل ویرایش) */}
          {!profileLoading && (
            <div className="rounded-xl border border-border-base bg-bg-header-alt px-4 py-3 text-sm text-text-secondary">
              <span className="font-medium text-text-primary">{customerName}</span>
              {customerEmail && (
                <span className="mr-2 text-text-muted">— {customerEmail}</span>
              )}
              {customerMobile && (
                <span className="mr-2 text-text-muted">— {customerMobile}</span>
              )}
            </div>
          )}

          <label className="block text-right">
            <span className="mb-2 block text-sm font-medium text-text-secondary">
              عنوان تیکت <span className="text-danger">*</span>
            </span>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-10 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="عنوان مختصر مشکل یا درخواست"
              required
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="block text-right">
              <CustomDropdown
                label="دپارتمان"
                options={departmentOptions}
                value={form.department}
                onChange={(val) =>
                  setForm({ ...form, department: val as (typeof DEPARTMENTS)[number] })
                }
                placeholder="انتخاب کنید"
              />
            </div>

            <div className="block text-right">
              <CustomDropdown
                label="دسته‌بندی"
                options={categoryOptions}
                value={form.category}
                onChange={(val) => setForm({ ...form, category: val as Category })}
                placeholder="انتخاب کنید"
              />
            </div>

            <div className="block text-right">
              <CustomDropdown
                label="اولویت"
                options={priorityOptions}
                value={form.priority}
                onChange={(val) => setForm({ ...form, priority: val as Priority })}
                placeholder="انتخاب کنید"
              />
            </div>
          </div>

          <label className="block text-right">
            <span className="mb-2 block text-sm font-medium text-text-secondary">
              توضیحات کامل <span className="text-danger">*</span>
            </span>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-[140px] w-full rounded-xl border border-border-base bg-bg-panel px-3 py-2 text-sm text-text-primary leading-relaxed outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="شرح کامل مشکل یا درخواست خود را بنویسید..."
              required
            />
          </label>

          <div className="block text-right">
            <span className="mb-2 block text-sm font-medium text-text-secondary">
              پیوست فایل (اختیاری)
            </span>

            <label className="flex h-24 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border-base bg-bg-header-alt transition-all hover:border-brand hover:bg-bg-brand-soft">
              <Upload size={28} className="text-text-subtle" />
              <span className="mt-2 text-sm text-text-muted">
                کلیک کنید یا فایل را بکشید
              </span>
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
                accept=".jpg,.jpeg,.png,.pdf"
              />
            </label>

            {attachments.length > 0 && (
              <ul className="mt-3 space-y-2">
                {attachments.map((file, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-border-base bg-bg-panel px-3 py-2 text-sm"
                  >
                    <span className="truncate text-text-secondary">{file.name}</span>
                    <Button type="button" onClick={() => removeFile(idx)} aria-label="حذف فایل" variant="danger" size="icon" hideIcon className="p-1">
                      <X size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Link
              href="/support/tickets"
              className="rounded-xl border border-border-base bg-bg-panel px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-bg-brand-soft"
            >
              انصراف
            </Link>

            <Button type="submit" disabled={submitting || profileLoading} variant="primary" size="lg" hideIcon className="px-6 py-2">
              {submitting ? "در حال ثبت..." : "ثبت تیکت"}
            </Button>
          </div>
        </form>
      </section>
    </main>
  );
}
