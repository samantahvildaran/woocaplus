"use client";
import Button from "@/components/ui/Button";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import InputField from "@/components/ui/InputField";
import {
  registerUser,
  sendOtp,
  checkRegisterAvailability,
} from "@/lib/auth-api";

const step1Image =
  "https://cdn.imgurl.ir/uploads/t3411_generated_image_3f5dd29e-4608-48db-be11-0d95a009030e.webp";
const step2Image =
  "https://cdn.imgurl.ir/uploads/q286089_generated_image_5a337350-1796-4b75-a6ee-db9c0d1124e1.webp";

type Step = 1 | 2;

export default function RegisterPage() {
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // مرحله ۱: اطلاعات کاربر
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");

  // مرحله ۲: کد تایید
  const [otp, setOtp] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const otpDeadlineKey = (value: string) => `woocaplus_otp_register_${value}`;

  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setTimeout(() => setOtpTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [otpTimer]);

  const parseFullName = (name: string) => {
    const cleaned = name.trim().replace(/\s+/g, " ");
    const parts = cleaned.split(" ").filter(Boolean);
    const firstName = parts[0] || "";
    const familyName = parts.slice(1).join(" ");
    return { cleaned, firstName, familyName };
  };

  /** هم‌راستا با MinLength بک‌اند: نام و نام‌خانوادگی هرکدام حداقل ۲ کاراکتر */
  const validateStep1Fields = (): string | null => {
    const { cleaned, firstName, familyName } = parseFullName(fullName);

    if (!cleaned) {
      return "نام و نام خانوادگی الزامی است.";
    }
    if (!familyName) {
      return "لطفاً نام و نام خانوادگی را با فاصله وارد کنید (مثال: یوسف شاکر).";
    }
    if (firstName.length < 2) {
      return "نام باید حداقل ۲ کاراکتر باشد.";
    }
    if (familyName.length < 2) {
      return "نام خانوادگی باید حداقل ۲ کاراکتر باشد.";
    }
    if (cleaned.length > 100) {
      return "نام و نام خانوادگی باید حداکثر ۱۰۰ کاراکتر باشد.";
    }
    if (!mobile || !/^09[0-9]{9}$/.test(mobile)) {
      return "شماره موبایل معتبر نیست.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "ایمیل معتبر نیست.";
    }
    if (!password || password.length < 6) {
      return "رمز عبور باید حداقل ۶ کاراکتر باشد.";
    }
    return null;
  };

  const checkDuplicates = async () => {
    const result = await checkRegisterAvailability({
      mobile,
      email: email.trim() || undefined,
    });

    if (result?.exists === true) {
      throw new Error("شماره موبایل یا ایمیل قبلاً ثبت شده است.");
    }
  };

  const handleStep1Next = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const validationError = validateStep1Fields();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setLoading(true);
    try {
      await checkDuplicates();
      const existingDeadline = Number(localStorage.getItem(otpDeadlineKey(mobile)) || 0);
      if (existingDeadline > Date.now()) {
        setOtpTimer(Math.ceil((existingDeadline - Date.now()) / 1000));
      } else {
        const result = await sendOtp(mobile, "register");
        const seconds = Number(result?.expiresIn || 180);
        localStorage.setItem(otpDeadlineKey(mobile), String(Date.now() + seconds * 1000));
        setOtpTimer(seconds);
      }
      setStep(2);
      setSuccessMessage("کد تایید به شماره موبایل شما ارسال شد");
    } catch (error: any) {
      setErrorMessage(error?.message || "خطا در ارسال کد تایید");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const validationError = validateStep1Fields();
    if (validationError) {
      setErrorMessage(validationError);
      setStep(1);
      return;
    }

    if (!otp || otp.length !== 4) {
      setErrorMessage("کد تایید ۴ رقمی الزامی است.");
      return;
    }

    setLoading(true);
    try {
      await checkDuplicates();

      const { cleaned, firstName, familyName } = parseFullName(fullName);

      await registerUser({
        fullName: cleaned,
        firstName,
        familyName,
        mobile,
        password,
        email: email.trim() || undefined,
        otp,
        planSlug: "demo-10-days",
        billingCycle: "monthly",
      } as any);

      setSuccessMessage("ثبت نام با موفقیت انجام شد! در حال انتقال...");
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
    } catch (error: any) {
      setErrorMessage(error?.message || "خطا در ثبت نام.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await checkDuplicates();
      const result = await sendOtp(mobile, "register");
      const seconds = Number(result?.expiresIn || 180);
      localStorage.setItem(otpDeadlineKey(mobile), String(Date.now() + seconds * 1000));
      setOtpTimer(seconds);
      setSuccessMessage("کد تایید مجدداً ارسال شد");
    } catch (error: any) {
      setErrorMessage(error?.message || "خطا در ارسال مجدد کد");
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2 }).format(mins) + ":" + new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2 }).format(secs);
  };

  const toEnglishDigits = (value: string) =>
    value
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

  const inputBase =
    "w-full rounded-xl border px-3 py-3 text-sm font-semibold outline-none transition-all";
  const inputTheme =
    "border-[var(--color-border-base)] bg-[var(--color-bg-panel-alt)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-subtle)] focus:border-[var(--color-brand-700)] focus:ring-4 focus:ring-[var(--color-brand-700)]/10";

  const getTitle = () =>
    step === 1 ? "به پنل ما خوش‌آمدید" : "تایید شماره موبایل";

  const getSubtitle = () =>
    step === 1
      ? "لطفا اطلاعات خود را وارد کنید."
      : `کد تایید برای شماره ${mobile || "ثبت‌شده"} ارسال شده است.`;

  const getStepImage = () => (step === 1 ? step1Image : step2Image);

  const getStepText = () =>
    step === 1
      ? {
          top: "برات مدیریت وفاداری داریم!",
          topSub: "با کامل کردن اطلاعات حساب خود به پاداش دریافت کنید.",
          bottom: "قابلیت‌های پشتیبانی مشتریان",
          bottomSub:
            "با استفاده از اطلاعات شخصی مشتریان، برای کارمندهای اختصاصی‌تان تجربه کنید.",
        }
      : {
          top: "تایید هویت",
          topSub: "کد تایید به شماره موبایل شما ارسال شد.",
          bottom: "چند دقیقه دیگر آماده شروع هستید",
          bottomSub: "بعد از تایید می‌توانید از تمام امکانات استفاده کنید.",
        };

  const stepImage = getStepImage();
  const stepText = getStepText();

  return (
    <main className="min-h-screen bg-[var(--color-bg-page)] font-semibold text-[var(--color-text-primary)]">
      <div className="flex min-h-screen items-center justify-center gap-12 px-4">
        <div className="flex items-center justify-center p-6">
          <div className="w-full max-w-[520px]">
            <div className="mb-6 flex flex-col items-center gap-2">
              <div className="flex items-center gap-2">
                <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[var(--color-brand-700)] via-[var(--color-brand-800)] to-[var(--color-brand-900)] shadow-lg shadow-[var(--shadow-brand)]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-5 w-5 text-[var(--color-text-inverse)]"
                  >
                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                  </svg>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
                <span className="text-lg">ووکاپلاس</span>
              </div>
            </div>

            <div className="mb-6 text-center">
              <h1 className="mb-1.5 text-2xl font-semibold">{getTitle()}</h1>
              <p className="text-xs text-[var(--color-text-muted)]">
                {getSubtitle()}
              </p>
            </div>

            <div className="mb-4 text-right">
              <Link
                href="/auth/login"
                className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-brand)] transition-colors"
              >
                <ArrowRight size={20} />
                <span>بازگشت</span>
              </Link>
            </div>

            <div className="mb-6 flex items-center justify-center gap-2 text-xs">
              {[1, 2].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${step === s ? "w-8 bg-[var(--color-brand)]" : step > s ? "w-6 bg-[var(--color-brand)]/60" : "w-4 bg-[var(--color-border-base)]"}`}
                />
              ))}
            </div>

            {errorMessage && (
              <div className="mb-4 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger)]/10 p-3 text-right text-xs text-[var(--color-danger)]">
                {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="mb-4 rounded-xl border border-[var(--color-success)]/25 bg-[var(--color-success)]/10 p-3 text-right text-xs text-[var(--color-success)]">
                {successMessage}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleStep1Next} className="space-y-4 w-100" dir="rtl">
                <div>
                  <label className="mb-1.5 block text-right text-xs font-semibold text-[var(--color-text-secondary)]">
                    نام و نام خانوادگی
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: یوسف شاکر"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setErrorMessage("");
                    }}
                    className={`${inputBase} ${inputTheme}`}
                    required
                  />
                  <p className="mt-1.5 text-right text-[11px] text-[var(--color-text-subtle)]">
                    نام و نام خانوادگی را با فاصله وارد کنید
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-right text-xs font-semibold text-[var(--color-text-secondary)]">
                    شماره موبایل
                  </label>
                  <input
                    type="tel"
                    placeholder="09123456789"
                    maxLength={11}
                    value={mobile}
                    onChange={(e) => {
                      setMobile(toEnglishDigits(e.target.value).replace(/\D/g, ""));
                      setErrorMessage("");
                    }}
                    className={`${inputBase} ${inputTheme}`}
                    dir="ltr"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-right text-xs font-semibold text-[var(--color-text-secondary)]">
                    ایمیل (اختیاری)
                  </label>
                  <input
                    type="email"
                    placeholder="example@email.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMessage("");
                    }}
                    className={`${inputBase} ${inputTheme}`}
                    dir="ltr"
                  />
                </div>

                <InputField
                  label="رمز عبور"
                  type="password"
                  placeholder="حداقل ۶ کاراکتر"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMessage("");
                  }}
                  dir="ltr"
                  required
                />

                <Button
                  type="submit"
                  disabled={loading}
                  variant="primary"
                  size="lg"
                  hideIcon
                  loading={loading}
                  fullWidth
                >
                  {loading ? "در حال ارسال کد..." : "مرحله بعد"}
                </Button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleRegister} className="space-y-4" dir="rtl">
                <div className="rounded-2xl border border-[var(--color-brand)]/20 bg-[var(--color-brand)]/5 p-6">
                  <div className="mb-4 text-center">
                    <p className="text-sm text-[var(--color-text-muted)]">
                      کد تایید ۴ رقمی به شماره{" "}
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {mobile}
                      </span>{" "}
                      ارسال شد.
                    </p>
                  </div>

                  <div className="mb-4 flex items-center justify-center gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={otp}
                      onChange={(e) =>
                        setOtp(toEnglishDigits(e.target.value).replace(/\D/g, ""))
                      }
                      placeholder="----"
                      className="h-14 w-48 rounded-xl border border-[var(--color-border-base)] bg-[var(--color-bg-panel)] text-center text-xl font-bold tracking-[0.5em] text-[var(--color-text-primary)] outline-none transition focus:border-[var(--color-brand)]"
                      dir="ltr"
                    />
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    {otpTimer > 0 ? (
                      <div className="text-xs text-[var(--color-text-muted)]">
                        کد تا {formatTime(otpTimer)} دیگر معتبر است
                      </div>
                    ) : (
                      <Button type="button" onClick={handleResendOtp} disabled={loading} variant="primary" size="sm" hideIcon>
                        ارسال مجدد کد
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={loading}
                    variant="secondary"
                    size="lg"
                    hideIcon
                    className="flex-1"
                  >
                    مرحله قبل
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading || otp.length !== 4}
                    variant="primary"
                    size="lg"
                    hideIcon
                    loading={loading}
                    className="flex-1"
                  >
                    {loading ? "در حال ثبت..." : "تایید و ثبت نام"}
                  </Button>
                </div>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
              قبلا ثبت نام کردید؟{" "}
              <Link
                href="/auth/login"
                className="text-[var(--color-brand)] underline transition-colors hover:text-[var(--color-brand-800)]"
              >
                وارد شوید
              </Link>
            </p>
          </div>
        </div>

        {stepImage && stepText && (
          <div className="relative hidden lg:block">
            <div className="sticky top-0 flex h-screen items-center justify-center">
              <div className="relative flex w-fit items-center justify-center">
                <div
                  className="inverted"
                  style={{ overflow: "hidden", position: "relative" }}
                >
                  <Image
                    src={stepImage}
                    alt="Register illustration"
                    fill
                    style={{ objectFit: "cover" }}
                  />
                </div>
                <div className="absolute right-8 top-8 max-w-sm rounded-xl bg-[var(--color-overlay-bg)] p-3 text-right text-[var(--color-text-inverse)] shadow-lg shadow-[var(--shadow-brand)] backdrop-blur-sm">
                  <p className="text-sm leading-relaxed drop-shadow-lg">
                    {stepText.top}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed opacity-90 drop-shadow-lg">
                    {stepText.topSub}
                  </p>
                </div>
                <div className="absolute bottom-8 left-8 max-w-sm rounded-xl bg-[var(--color-overlay-bg)] p-3 text-right text-[var(--color-text-inverse)] shadow-lg shadow-[var(--shadow-brand)] backdrop-blur-sm">
                  <p className="text-sm leading-relaxed drop-shadow-lg">
                    {stepText.bottom}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed opacity-90 drop-shadow-lg">
                    {stepText.bottomSub}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
