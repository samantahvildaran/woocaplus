// app/(auth)/auth/login/page.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Eye, EyeOff } from "lucide-react";
import { authApi } from "@/lib/api-client";
import { setAuthCookie } from "@/lib/utils";
import ResetPassword from "@/components/auth/ResetPassword";

const bg =
  "https://images.unsplash.com/photo-1536412597336-ade7b523ecfc?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D";

export default function LoginPage() {
  const router = useRouter();
  const [showReset, setShowReset] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isValidMobile = (v: string) => /^09[0-9]{9}$/.test(v);
  const isUsername = (v: string) =>
    /^[a-zA-Z][a-zA-Z0-9._-]{2,}$/.test(v.trim());

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username) {
      setError("نام کاربری یا شماره موبایل الزامی است.");
      return;
    }
    if (!isValidMobile(username) && !isUsername(username)) {
      setError("نام کاربری یا شماره موبایل معتبر نیست.");
      return;
    }
    if (!password) {
      setError("رمز عبور الزامی است.");
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.verify({
        mobile: username.trim(),
        credential: password,
        rememberMe,
      });
      if (data.success) {
        if (data.token) {
          localStorage.setItem("auth_token", data.token);
          setAuthCookie(data.token, rememberMe ? 30 : 7);
        }
        if (data.user?.name)
          localStorage.setItem("user_name", encodeURIComponent(data.user.name));
        if (data.user?.mobile)
          localStorage.setItem("user_mobile", data.user.mobile);
        router.replace("/");
      } else {
        setError(data.message || "نام کاربری یا رمز عبور اشتباه است.");
      }
    } catch (err: any) {
      setError(err.message || "خطایی رخ داد. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 font-semibold dark:bg-[#0a0a0a]">
      <div className="flex min-h-screen items-center justify-center gap-12">
        <div className="min-w-120 flex items-center justify-center p-8">
          <div className="w-full max-w-[360px]">
            <div className="mb-8 flex flex-col items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#3b82f6] via-[#2563eb] to-[#1d4ed8] shadow-lg shadow-blue-500/20">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-6 w-6 text-white"
                  >
                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                  </svg>
                </div>
                <span className="text-xl text-gray-900 dark:text-white">
                  پنل مدیریت
                </span>
              </div>
            </div>

            {!showReset ? (
              <>
                <div className="mb-8 text-center">
                  <h1 className="mb-2 text-[20px] text-gray-900 dark:text-white">
                    خوش آمدید
                  </h1>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    به پنل مدیریت مشتریان و کمپین‌های خود وارد شوید.
                  </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4" dir="rtl">
                  <div>
                    <label className="mb-2 block text-right text-xs text-gray-700 dark:text-gray-400">
                      نام کاربری یا شماره موبایل
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setUsername(
                          /^\d+$/.test(val) && val.length <= 11 ? val : val,
                        );
                        setError("");
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-600"
                      placeholder="نام کاربری یا شماره موبایل خود را وارد کنید"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-right text-xs text-gray-700 dark:text-gray-400">
                      رمز عبور
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="رمز عبور خود را وارد کنید"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError("");
                        }}
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-12 pr-4 text-left text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-600"
                        disabled={loading}
                      />
                      <Button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        variant="ghost"
                        size="icon"
                        hideIcon
                        className="absolute left-2 top-1/2 h-8 w-8 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-300"
                        aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
                      >
                        {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <label className="group flex cursor-pointer items-center gap-2 select-none">
                      <input
                        type="checkbox"
                        name="rememberMe"
                        autoComplete="off"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="flex h-5 w-5 items-center justify-center rounded border border-gray-400 bg-white text-transparent transition peer-checked:border-[#3b82f6] peer-checked:bg-[#3b82f6] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#3b82f6]/30 dark:border-gray-600 dark:bg-[#0a0a0a]">
                        <Check size={14} strokeWidth={3} />
                      </span>
                      <span className="text-gray-700 dark:text-gray-400">
                        مرا به خاطر بسپار
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReset(true);
                        setError("");
                      }}
                      className="text-[#3b82f6] underline-offset-2 transition hover:text-[#2563eb] hover:underline dark:text-[#60a5fa] dark:hover:text-[#93c5fd]"
                    >
                      فراموشی رمز عبور؟
                    </button>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-right text-xs text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={loading || !username || !password}
                    variant="primary"
                    size="lg"
                    hideIcon
                    loading={loading}
                    fullWidth
                    className="py-3.5"
                  >
                    {loading ? "در حال بررسی..." : "ورود به پنل"}
                  </Button>
                </form>
              </>
            ) : (
              <ResetPassword onBack={() => setShowReset(false)} />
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
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
