// src/app/(auth)/auth/login/page.tsx
"use client";
import Button from "@/components/ui/Button";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, User, Lock } from "lucide-react";
import {
  loginUser,
  forgotPassword,
  verifyOtp,
  resetPassword,
} from "@/lib/auth-api";
import Notification from "@/components/ui/Notification";
import InputField from "@/components/ui/InputField";
import CustomCheckbox from "@/components/ui/CustomCheckbox";

const bg =
  "https://cdn.imgurl.ir/uploads/a210582_generated_image_3ee3b126-a96d-45da-b845-43f0fdfd59b7.webp";

type Step = "login" | "forgot-mobile" | "forgot-verify" | "reset-password";

export default function LoginPage() {
  const [step, setStep] = useState<Step>("login");

  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [resetMobile, setResetMobile] = useState("");
  const [otp, setOtp] = useState("");
  const otpInputRef = useRef<HTMLInputElement>(null);
  const [otpFocused, setOtpFocused] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const otpDeadlineKey = (mobile: string) => `woocaplus_otp_forgot_${mobile}`;

  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setTimeout(() => setOtpTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [otpTimer]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const isValidMobile = (num: string) => /^09[0-9]{9}$/.test(num);
  const isUsername = (v: string) => /^[a-zA-Z0-9_]{3,20}$/.test(v);
  const isValidLoginId = (v: string) => isUsername(v) || isValidMobile(v);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!loginId) return setError("شماره موبایل یا نام کاربری الزامی است.");
    if (!isValidLoginId(loginId))
      return setError("شماره موبایل یا نام کاربری معتبر نیست.");
    if (!password) return setError("رمز عبور الزامی است.");

    setLoading(true);
    try {
      const loginData: any = {
        password,
        rememberMe,
      };

      if (isValidMobile(loginId)) {
        loginData.mobile = loginId;
      } else {
        loginData.username = loginId;
      }

      await loginUser(loginData);
      setSuccessMessage("ورود موفقیت‌آمیز! در حال انتقال...");

      setTimeout(() => {
        window.location.href = "/";
      }, 800);
    } catch (err: any) {
      setError(
        err.message || "شماره موبایل/نام کاربری یا رمز عبور اشتباه است.",
      );
    } finally {
      setLoading(false);
    }
  };

  const goToForgotPassword = () => {
    setError("");
    setSuccessMessage("");
    setResetMobile(isValidMobile(loginId) ? loginId : "");
    setStep("forgot-mobile");
  };

  const handleForgotMobileSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (loading) return;
    setError("");
    setSuccessMessage("");

    if (!resetMobile) return setError("شماره موبایل الزامی است.");
    if (!isValidMobile(resetMobile))
      return setError("شماره موبایل معتبر نیست.");

    const existingDeadline = Number(localStorage.getItem(otpDeadlineKey(resetMobile)) || 0);
    if (existingDeadline > Date.now()) {
      setOtpTimer(Math.ceil((existingDeadline - Date.now()) / 1000));
      setStep("forgot-verify");
      return;
    }

    setLoading(true);
    try {
      const result = await forgotPassword(resetMobile);
      const seconds = Number(result?.expiresIn || 180);
      localStorage.setItem(otpDeadlineKey(resetMobile), String(Date.now() + seconds * 1000));
      setOtpTimer(seconds);
      setSuccessMessage("کد تایید به شماره موبایل شما ارسال شد.");
      setStep("forgot-verify");
    } catch (err: any) {
      setError(err.message || "کاربری با این شماره یافت نشد.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!otp || otp.length !== 4)
      return setError("کد تایید ۴ رقمی الزامی است.");

    setLoading(true);
    try {
      await verifyOtp(resetMobile, otp, "forgot-password");
      setSuccessMessage("کد تایید صحیح است. لطفا رمز جدید را وارد کنید.");
      setStep("reset-password");
    } catch (err: any) {
      setError(err.message || "کد تایید اشتباه است.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!newPassword || !confirmPassword)
      return setError("تمام فیلدها الزامی هستند.");
    if (newPassword.length < 6)
      return setError("رمز عبور باید حداقل ۶ کاراکتر باشد.");
    if (newPassword !== confirmPassword)
      return setError("رمز عبور و تکرار آن یکسان نیستند.");

    setLoading(true);
    try {
      await resetPassword(resetMobile, otp, newPassword);
      setSuccessMessage("رمز عبور با موفقیت تغییر یافت!");

      setTimeout(() => {
        setStep("login");
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");
        setPassword("");
        setResetMobile("");
        setSuccessMessage("");
      }, 2000);
    } catch (err: any) {
      setError(err.message || "تغییر رمز ناموفق بود.");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setError("");
    setSuccessMessage("");
    if (step === "forgot-mobile") {
      setStep("login");
    } else if (step === "forgot-verify") {
      setStep("forgot-mobile");
      setOtp("");
    } else if (step === "reset-password") {
      setStep("forgot-verify");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const linkBrand =
    "text-[var(--color-brand)] underline transition-colors hover:text-[var(--color-brand-800)]";

  return (
    <main className="min-h-screen bg-[var(--color-bg-page)] font-semibold text-[var(--color-text-primary)]">
      <Notification
        title="خطا"
        message={error}
        show={!!error}
        onClose={() => setError("")}
        type="danger"
        duration={5000}
      />

      <Notification
        title="موفقیت"
        message={successMessage}
        show={!!successMessage}
        onClose={() => setSuccessMessage("")}
        type="success"
        duration={4000}
      />

      <div className="flex min-h-screen items-center justify-center gap-12">
        <div className="min-w-120 flex items-center justify-center p-8">
          <div className="w-full max-w-[360px]">
            <div className="mb-8 flex flex-col items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[var(--color-brand-700)] via-[var(--color-brand-800)] to-[var(--color-brand-900)] shadow-lg shadow-[var(--shadow-brand)]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-6 w-6 text-[var(--color-text-inverse)]"
                  >
                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                  </svg>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
                <span className="text-xl">ووکاپلاس</span>
              </div>
            </div>

            <div className="mb-8 text-center">
              <h1 className="mb-2 text-[20px]">
                {step === "login" && "خوش آمدید"}
                {step === "forgot-mobile" && "بازیابی رمز عبور"}
                {step === "forgot-verify" && "تایید شماره موبایل"}
                {step === "reset-password" && "تنظیم رمز عبور جدید"}
              </h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                {step === "login" &&
                  "به پنل ووکاپلاس، مدیریت مشتریان و کمپین‌های خود وارد شوید."}
                {step === "forgot-mobile" &&
                  "شماره موبایل ثبت‌شده خود را وارد کنید."}
                {step === "forgot-verify" &&
                  `کد تایید به شماره ${resetMobile} ارسال شد.`}
                {step === "reset-password" &&
                  `رمز عبور جدید برای شماره ${resetMobile}.`}
              </p>
            </div>

            {step !== "login" && (
              <Button onClick={handleBack} variant="secondary" hideIcon className="mb-6 flex items-center gap-1">
                <ChevronRight size={16} />
                <span>بازگشت</span>
              </Button>
            )}

            {step === "login" && (
              <form onSubmit={handleLogin} className="space-y-4" dir="rtl">
                <InputField
                  label="شماره موبایل یا نام کاربری"
                  placeholder="09123456789 یا username"
                  value={loginId}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    if (/^09/.test(val)) {
                      setLoginId(val.replace(/\D/g, "").slice(0, 11));
                    } else {
                      setLoginId(val);
                    }
                    setError("");
                  }}
                  dir="ltr"
                  required
                  rightIcon={<User size={18} />}
                />

                <InputField
                  label="رمز عبور"
                  type="password"
                  placeholder="رمز عبور خود را وارد کنید"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  dir="ltr"
                  required
                  rightIcon={<Lock size={18} />}
                />

                <div className="flex items-center justify-between text-xs">
                  <CustomCheckbox
                    label="مرا به خاطر بسپار"
                    checked={rememberMe}
                    onChange={setRememberMe}
                  />
                  <Button type="button" onClick={goToForgotPassword} className={linkBrand} variant="secondary" hideIcon>
                    فراموشی رمز عبور؟
                  </Button>
                </div>

                <Button
                  type="submit"
                  disabled={loading || !loginId || !password}
                  variant="primary"
                  size="lg"
                  hideIcon
                  loading={loading}
                  fullWidth
                >
                  {loading ? "در حال بررسی..." : "ورود به پنل"}
                </Button>

                <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
                  اکانتی ندارید؟{" "}
                  <Link href="/auth/register" className={linkBrand}>
                    ساخت باشگاه جدید
                  </Link>
                </p>
              </form>
            )}

            {step === "forgot-mobile" && (
              <form
                onSubmit={handleForgotMobileSubmit}
                className="space-y-4"
                dir="rtl"
              >
                <InputField
                  label="شماره موبایل"
                  placeholder="09123456789"
                  value={resetMobile}
                  onChange={(e) => {
                    setResetMobile(e.target.value.replace(/\D/g, "").slice(0, 11));
                    setError("");
                  }}
                  dir="ltr"
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  required
                  rightIcon={<User size={18} />}
                />

                <Button
                  type="submit"
                  disabled={loading || !isValidMobile(resetMobile)}
                  variant="primary"
                  size="lg"
                  hideIcon
                  loading={loading}
                  fullWidth
                >
                  {loading ? "در حال ارسال..." : "ارسال کد تایید"}
                </Button>
              </form>
            )}

            {step === "forgot-verify" && (
              <form
                onSubmit={handleForgotVerify}
                className="space-y-4"
                dir="rtl"
              >
                <div className="space-y-2 text-center" dir="rtl">
                  <label className="block text-sm text-[var(--color-text-primary)]">
                    کد تایید ۴ رقمی
                  </label>
                  <div
                    className="relative flex justify-center gap-3"
                    dir="ltr"
                    onClick={() => otpInputRef.current?.focus()}
                  >
                    <input
                      ref={otpInputRef}
                      aria-label="کد تایید ۴ رقمی"
                      value={otp}
                      onFocus={() => setOtpFocused(true)}
                      onBlur={() => setOtpFocused(false)}
                      onChange={(e) => {
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 4));
                        setError("");
                      }}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={4}
                      required
                      className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
                    />
                    {[0, 1, 2, 3].map((index) => (
                      <div
                        key={index}
                        className={`flex h-14 w-14 items-center justify-center rounded-xl border text-xl font-bold transition-colors ${
                          otp[index]
                            ? "border-[var(--color-brand)] bg-[var(--color-bg-panel)] text-[var(--color-brand)]"
                            : "border-[var(--color-border-base)] bg-[var(--color-bg-panel)] text-[var(--color-text-primary)]"
                        } ${
                          otpFocused && index === Math.min(otp.length, 3)
                            ? "ring-2 ring-[var(--color-brand)]/20"
                            : ""
                        }`}
                      >
                        {otp[index] || ""}
                        {otpFocused && !otp[index] && index === otp.length && (
                          <span className="h-7 w-0.5 animate-pulse rounded-full bg-[var(--color-brand)]" aria-hidden="true" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading || otp.length !== 4}
                  variant="primary"
                  size="lg"
                  hideIcon
                  loading={loading}
                  fullWidth
                >
                  {loading ? "در حال بررسی..." : "تایید کد"}
                </Button>

                {otpTimer > 0 ? (
                  <p className="text-center text-xs text-[var(--color-text-muted)]">
                    کد تا {formatTime(otpTimer)} دیگر معتبر است
                  </p>
                ) : (
                  <p className="text-center text-xs text-[var(--color-text-muted)]">
                    کد را دریافت نکردید؟{" "}
                    <Button type="button" onClick={() => handleForgotMobileSubmit()} className={linkBrand} variant="secondary" hideIcon>
                      ارسال مجدد
                    </Button>
                  </p>
                )}
              </form>
            )}

            {step === "reset-password" && (
              <form
                onSubmit={handleResetPassword}
                className="space-y-4"
                dir="rtl"
              >
                <InputField
                  label="رمز عبور جدید"
                  type="password"
                  placeholder="حداقل ۶ کاراکتر"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError("");
                  }}
                  dir="ltr"
                  required
                  rightIcon={<Lock size={18} />}
                />

                <InputField
                  label="تکرار رمز عبور جدید"
                  type="password"
                  placeholder="رمز عبور را مجددا وارد کنید"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  dir="ltr"
                  required
                  rightIcon={<Lock size={18} />}
                  isValidated={
                    confirmPassword.length > 0 &&
                    newPassword === confirmPassword
                  }
                  validationText="رمزها مطابقت دارند"
                />

                <Button
                  type="submit"
                  disabled={loading || !newPassword || !confirmPassword}
                  variant="primary"
                  size="lg"
                  hideIcon
                  loading={loading}
                  fullWidth
                >
                  {loading ? "در حال تغییر..." : "تغییر رمز عبور"}
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="relative hidden lg:block">
          <div className="sticky top-0 flex h-screen items-center justify-center">
            <div className="relative flex w-fit items-center justify-center">
              <div
                className="inverted"
                style={{ overflow: "hidden", position: "relative" }}
              >
                <Image
                  src={bg}
                  alt="Login illustration"
                  fill
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div className="absolute right-8 top-8 max-w-sm rounded-xl bg-black/30 p-3 text-right text-[var(--color-text-inverse)] shadow-lg shadow-[var(--shadow-brand)] backdrop-blur-sm">
                <p className="text-sm leading-relaxed drop-shadow-lg">
                  مدیریت هوشمند مشتریان و کمپین‌های بازاریابی خود را با ابزارهای
                  حرفه‌ای تجربه کنید.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
