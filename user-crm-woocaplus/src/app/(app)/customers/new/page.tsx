"use client";
import Button from "@/components/ui/Button";

import { useState, type FormEvent, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  User,
  Smartphone,
  Mail,
  Lock,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { woocaplusApi } from "@/lib/woocaplus-api";
import Notification from "@/components/ui/Notification";
import { SkeletonForm } from "@/components/ui/Skeleton";
import InputField from "@/components/ui/InputField";

interface CustomerFormState {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
}

type NotificationState = {
  show: boolean;
  title: string;
  message: string;
  type: "success" | "info" | "warning" | "danger";
};

const initialFormState: CustomerFormState = {
  fullName: "",
  mobile: "",
  email: "",
  password: "",
};

const initialNotificationState: NotificationState = {
  show: false,
  title: "",
  message: "",
  type: "success",
};

export default function NewCustomerPage() {
  const router = useRouter();

  const [form, setForm] = useState<CustomerFormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSite, setIsCheckingSite] = useState(true);
  const [siteRegistered, setSiteRegistered] = useState(true);
  const [siteCheckMessage, setSiteCheckMessage] = useState("");

  const [notification, setNotification] = useState<NotificationState>(
    initialNotificationState,
  );

  const showNotification = useCallback(
    (
      title: string,
      message: string,
      type: "success" | "info" | "warning" | "danger" = "success",
    ) => {
      setNotification({
        show: true,
        title,
        message,
        type,
      });
    },
    [],
  );

  const closeNotification = useCallback(() => {
    setNotification((prev) => ({
      ...prev,
      show: false,
    }));
  }, []);

  const checkSiteConnection = useCallback(async () => {
    try {
      setIsCheckingSite(true);

      const result = await woocaplusApi.checkSiteConnection();
      const hasRegisteredSite = !!result?.siteUrl;

      setSiteRegistered(hasRegisteredSite);
      setSiteCheckMessage(
        hasRegisteredSite
          ? ""
          : result?.message ||
              "سایتی ثبت نشده است. ابتدا سایت خود را ثبت کنید.",
      );

      return hasRegisteredSite;
    } catch (error: any) {
      setSiteRegistered(false);
      setSiteCheckMessage(
        error?.message || "سایتی ثبت نشده است. ابتدا سایت خود را ثبت کنید.",
      );
      return false;
    } finally {
      setIsCheckingSite(false);
    }
  }, []);

  useEffect(() => {
    checkSiteConnection();
  }, [checkSiteConnection]);

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/\D/g, "");

    if (value.length <= 11) {
      setForm((prev) => ({ ...prev, mobile: value }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!siteRegistered) {
      showNotification(
        "سایت ثبت نشده است",
        "برای ثبت مشتری، ابتدا باید سایت خود را ثبت و متصل کنید.",
        "warning",
      );
      return;
    }

    if (!form.fullName.trim()) {
      showNotification(
        "خطای اعتبارسنجی",
        "نام و نام خانوادگی اجباری است.",
        "warning",
      );
      return;
    }

    if (!/^09\d{9}$/.test(form.mobile)) {
      showNotification(
        "خطای اعتبارسنجی",
        "شماره موبایل باید ۱۱ رقم و با 09 شروع شود.",
        "warning",
      );
      return;
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      showNotification(
        "خطای اعتبارسنجی",
        "فرمت ایمیل واردشده معتبر نیست.",
        "warning",
      );
      return;
    }

    if (!form.password.trim()) {
      showNotification("خطای اعتبارسنجی", "رمز عبور اجباری است.", "warning");
      return;
    }

    if (form.password.length < 6) {
      showNotification(
        "خطای اعتبارسنجی",
        "رمز عبور باید حداقل ۶ کاراکتر باشد.",
        "warning",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        full_name: form.fullName.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim() || undefined,
        password: form.password,
      };

      const res = await woocaplusApi.createCustomer(payload);

      if (res.success) {
        showNotification(
          "ثبت موفق",
          res.message || "مشتری با موفقیت در سایت ثبت شد.",
          "success",
        );

        setForm(initialFormState);

        setTimeout(() => {
          router.push("/customers/all");
        }, 1200);
      } else {
        showNotification(
          "خطا در ثبت مشتری",
          res.message || "ثبت مشتری انجام نشد.",
          "danger",
        );
      }
    } catch (err: any) {
      showNotification(
        "خطا در ثبت مشتری",
        err?.message || "خطا در ارتباط با سرور.",
        "danger",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingSite) {
    return (
      <>
        <Notification
          show={notification.show}
          onClose={closeNotification}
          title={notification.title}
          message={notification.message}
          type={notification.type}
          duration={5000}
        />

        <main className="min-h-screen bg-bg-page p-4 sm:p-6">
          <div className="mx-auto max-w-[1080px]">
            <SkeletonForm fields={5} />
          </div>
        </main>
      </>
    );
  }

  if (!siteRegistered) {
    return (
      <>
        <Notification
          show={notification.show}
          onClose={closeNotification}
          title={notification.title}
          message={notification.message}
          type={notification.type}
          duration={5000}
        />

        <main className="min-h-screen bg-bg-page p-4 sm:p-6">
          <div className="mx-auto max-w-[1080px]">
            <div className="overflow-visible rounded-2xl border border-border-base bg-bg-panel-alt">
              <div className="flex items-center justify-between border-b border-border-base px-6 py-5">
                <div className="flex items-center gap-3">
                  <Link
                    href="/customers/all"
                    className="rounded-xl p-2 text-text-muted transition-colors hover:bg-bg-brand-soft hover:text-brand"
                  >
                    <ArrowRight size={20} />
                  </Link>

                  <h1 className="text-xl font-bold text-text-primary">
                    افزودن مشتری جدید
                  </h1>
                </div>
              </div>

              <div className="p-6">
                <section className="rounded-xl border border-danger/30 bg-danger/5 p-6">
                  <div className="flex items-start gap-4" dir="rtl">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger/10 text-danger">
                      <AlertTriangle size={22} />
                    </div>

                    <div className="flex-1">
                      <h3 className="text-base font-bold text-danger">
                        سایتی ثبت نشده است
                      </h3>

                      <p className="mt-2 text-sm leading-7 text-text-secondary">
                        {siteCheckMessage ||
                          "برای ثبت مشتری جدید، ابتدا باید سایت خود را ثبت و متصل کنید."}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <Button href="/server-connection" variant="primary" hideIcon>
                          ثبت سایت
                        </Button>

                        <Button type="button" variant="secondary" hideIcon className="inline-flex items-center justify-center gap-2 px-4 py-2.5" onClick={() => checkSiteConnection()}>
                          <RefreshCw size={14} />
                          بررسی مجدد اتصال
                        </Button>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Notification
        show={notification.show}
        onClose={closeNotification}
        title={notification.title}
        message={notification.message}
        type={notification.type}
        duration={5000}
      />

      <main className="min-h-screen bg-bg-page p-4 sm:p-6">
        <div className="mx-auto max-w-[1080px]">
          <div className="overflow-visible rounded-2xl border border-border-base bg-bg-panel-alt">
            <div className="flex items-center justify-between border-b border-border-base px-6 py-5">
              <div className="flex items-center gap-3">
                <Link
                  href="/customers/all"
                  className="rounded-xl p-2 text-text-muted transition-colors hover:bg-bg-brand-soft hover:text-brand"
                >
                  <ArrowRight size={20} />
                </Link>

                <h1 className="text-xl font-bold text-text-primary">
                  افزودن مشتری جدید
                </h1>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6" dir="rtl" noValidate>
              <div>
                <label className="mb-2 block text-sm font-semibold text-text-secondary">
                  نام و نام خانوادگی <span className="text-danger">*</span>
                </label>

                <div className="relative">
                  <User
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                    size={18}
                  />

                  <input
                    type="text"
                    name="customer-full-name"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fullName: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-border-base bg-bg-panel py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                    placeholder="مثال: علی احمدی"
                    disabled={isSubmitting}
                    autoComplete="off"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-text-secondary">
                    شماره موبایل <span className="text-danger">*</span>
                  </label>

                  <div className="relative">
                    <Smartphone
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                      size={18}
                    />

                    <input
                      type="tel"
                      name="customer-mobile"
                      value={form.mobile}
                      onChange={handleMobileChange}
                      className="w-full rounded-xl border border-border-base bg-bg-panel py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                      placeholder="09xxxxxxxxx"
                      disabled={isSubmitting}
                      autoComplete="off"
                      required
                    />
                  </div>

                  <p className="mt-1 text-xs text-text-muted">
                    {form.mobile.length}/۱۱ رقم
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-text-secondary">
                    ایمیل <span className="text-text-muted">(اختیاری)</span>
                  </label>

                  <div className="relative">
                    <Mail
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                      size={18}
                    />

                    <input
                      type="email"
                      name="customer-email"
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-border-base bg-bg-panel py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                      placeholder="example@domain.com"
                      disabled={isSubmitting}
                      autoComplete="off"
                    />
                  </div>
                </div>
              </div>

              <InputField
                label="رمز عبور"
                type="password"
                name="customer-password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="حداقل ۶ کاراکتر"
                disabled={isSubmitting}
                autoComplete="new-password"
                required
                rightIcon={<Lock size={18} />}
                dir="ltr"
              />

              <div className="flex items-center justify-end gap-3 pt-4">
                <Button type="submit" disabled={isSubmitting} variant="primary" size="lg" hideIcon className="inline-flex items-center gap-2 px-6 py-3">
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "در حال ثبت..." : "ثبت مشتری"}
                </Button>

                <Button href="/customers/all" variant="secondary" size="lg" hideIcon onClick={() => {
                  setForm(initialFormState);
                  setNotification(initialNotificationState);
                }}>
                  انصراف
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
