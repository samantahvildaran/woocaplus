"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Popover, Transition } from "@headlessui/react";
import {
  Bell,
  Menu,
  LogOut,
  Shield,
  Wallet,
  Zap,
  MessageSquare,
  Wifi,
  WifiOff,
  Sparkles,
} from "lucide-react";
import { Fragment, useState, useEffect, useCallback } from "react";
import MessagesMenu from "@/components/messages/MessagesMenu";
import NotificationDropdown from "@/components/notifications/NotificationDropdown";
import SmsRechargeModal from "@/components/modals/SmsRechargeModal";
import AiCreditRechargeModal from "@/components/modals/AiCreditRechargeModal";
import { auth } from "@/lib/auth";
import { getProfile } from "@/lib/auth-api";
import { logoutUser } from "@/lib/auth-api";
import { useAccessControl, PLAN_PURCHASED_EVENT } from "@/hooks/useAccessControl";
import {
  woocaplusApi,
  type ConnectionStatusResponse,
} from "@/lib/woocaplus-api";
import { Skeleton, SkeletonHeaderChrome } from "@/components/ui/Skeleton";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

type HeaderProps = {
  onMenuToggle?: () => void;
  title?: string;
};

export default function Header({
  onMenuToggle,
  title = "وضعیت اتصال به سایت :",
}: HeaderProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [isAiCreditModalOpen, setIsAiCreditModalOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [smsBalance, setSmsBalance] = useState(0);
  const [aiCreditBalance, setAiCreditBalance] = useState(0);
  const [notificationsCount, setNotificationsCount] = useState(0);
  const [inboxCount, setInboxCount] = useState(0);
  const [smsRecharged, setSmsRecharged] = useState(false);

  const { hasPlan, planInfo } = useAccessControl();

  const [siteStatus, setSiteStatus] =
    useState<ConnectionStatusResponse | null>(null);

  const isProfileIncomplete = user
    ? !user.email || !user.province || !user.city || !user.birthDay
    : false;

  // دریافت موجودی‌های کیف پول، پیامک و اعتبار هوش مصنوعی
  const fetchWalletAndSmsBalances = useCallback(async () => {
    const token = auth.getAccessToken();
    if (!token) return;
    try {
      const [walletRes, smsRes, aiCreditRes] = await Promise.all([
        fetch(`${API_URL}/wallet/balance`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/wallet/sms/balance`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/wallet/ai-credit/balance`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (walletRes.ok) {
        const data = await walletRes.json();
        setWalletBalance(Number(data.balance ?? data));
      }
      if (smsRes.ok) {
        const data = await smsRes.json();
        setSmsBalance(Number(data.balance ?? data));
      }
      if (aiCreditRes.ok) {
        const data = await aiCreditRes.json();
        setAiCreditBalance(Number(data.balance ?? data));
      }
    } catch (error) {
      console.error("خطا در دریافت موجودی:", error);
    }
  }, []);

  // دریافت وضعیت اتصال سایت
  const fetchSiteStatus = useCallback(async () => {
    try {
      setSiteStatus(await woocaplusApi.checkSiteConnection());
    } catch (error) {
      console.error("خطا در بررسی وضعیت سایت:", error);
    }
  }, []);

  // لود پروفایل کاربر
  const loadUserProfile = useCallback(async () => {
    try {
      const userData = await getProfile();
      setUser(userData);
      setNotificationsCount(userData.notificationsCount || 0);
      setInboxCount(userData.inboxCount || 0);
    } catch (error) {
      console.error("خطا در دریافت پروفایل:", error);
      if (error instanceof Error && error.message.includes("وارد شوید")) {
        auth.logout();
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // بعد از خرید پلن پروفایل رو reload کن
  useEffect(() => {
    const handler = () => loadUserProfile();
    window.addEventListener(PLAN_PURCHASED_EVENT, handler);
    return () => window.removeEventListener(PLAN_PURCHASED_EVENT, handler);
  }, [loadUserProfile]);

  // دریافت اطلاعات اولیه
  useEffect(() => {
    loadUserProfile();
    fetchSiteStatus();
    fetchWalletAndSmsBalances();
  }, [loadUserProfile, fetchSiteStatus, fetchWalletAndSmsBalances]);

  // هر بار که مسیر عوض شد (مثلاً کاربر از wallet برگشت)، موجودی‌ها را به‌روز کن
  useEffect(() => {
    fetchWalletAndSmsBalances();
  }, [pathname, fetchWalletAndSmsBalances]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logoutUser();
  };

  // شارژ SMS از کیف پول اصلی
  const handleSmsRecharge = async (amount: number) => {
    const token = auth.getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/wallet/sms/purchase`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount, description: "شارژ پیامک" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const msg = Array.isArray(err?.message)
          ? err.message[0]
          : err?.message || "خطا در شارژ پیامک";
        throw new Error(msg);
      }
      await fetchWalletAndSmsBalances();
      setSmsRecharged(true);
    } catch (error) {
      console.error("خطا در شارژ SMS:", error);
    }
  };

  // شارژ اعتبار هوش مصنوعی از کیف پول اصلی (endpoint کاربر، نه ادمین)
  const handleAiCreditRecharge = async (amount: number) => {
    const token = auth.getAccessToken();
    if (!token) return;
    const res = await fetch(`${API_URL}/wallet/ai-credit/purchase`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.trunc(amount),
        description: "شارژ اعتبار هوش مصنوعی",
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "خطا در شارژ اعتبار هوش مصنوعی");
    }
    await fetchWalletAndSmsBalances();
  };
  const avatarSrc = user?.avatar
    ? user.avatar.startsWith("/")
      ? `${process.env.NEXT_PUBLIC_API_URL?.replace("/api", "")}${user.avatar}`
      : user.avatar
    : "/default-avatar/user.svg";
  if (loading) {
    return (
      <div className="flex w-full items-center justify-between px-4">
        <SkeletonHeaderChrome />
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <div className="flex w-full max-w-dvw items-center justify-between px-3 sm:px-4 lg:pl-10">
        {/* سمت چپ هدر */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="باز کردن منو"
            className="rounded-xl p-2 text-[var(--color-text-secondary)] transition-all hover:bg-[var(--color-bg-brand-soft)] lg:hidden"
          >
            <Menu size={18} />
          </button>

          <div className="flex items-center gap-2">
            {/* وضعیت اتصال به سایت */}
            {siteStatus ? (
              siteStatus.siteUrl ? (
                <div
                  className={`hidden sm:flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-all ${
                    siteStatus.connected
                      ? "bg-[var(--color-success)]/10 text-[var(--color-success)] border border-[var(--color-success)]/20"
                      : "bg-[var(--color-warn)]/10 text-[var(--color-warn)] border border-[var(--color-warn)]/20"
                  }`}
                  title={siteStatus.message}
                >
                  {siteStatus.connected ? (
                    <Wifi size={12} className="animate-pulse" />
                  ) : (
                    <WifiOff size={12} />
                  )}
                  <span>
                    {siteStatus.connected
                      ? "متصل به سایت"
                      : siteStatus.state === "waiting_for_completion"
                        ? "در انتظار تکمیل اتصال"
                        : siteStatus.state === "plugin_not_installed"
                          ? "افزونه نصب نیست"
                          : "اتصال تأیید نشد"}
                  </span>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[var(--color-danger)]/20 bg-[var(--color-danger)]/10 px-2 py-1 text-[11px] font-medium text-[var(--color-danger)]">
                  <WifiOff size={12} />
                  <span>عدم اتصال به وب‌سایت</span>
                </div>
              )
            ) : (
              <Skeleton className="hidden h-6 w-20 border-0 sm:block" />
            )}

            {/* وضعیت در موبایل */}
            {siteStatus && !siteStatus.siteUrl && (
              <div
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-danger)]/10 sm:hidden"
                title="عدم اتصال به وب‌سایت"
              >
                <WifiOff size={12} className="text-[var(--color-danger)]" />
              </div>
            )}
          </div>
        </div>

        {/* سمت راست هدر */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* کیف پول */}
          <Link
            href="/wallet"
            className="hidden lg:flex group h-10 sm:h-11 items-center gap-2 min-w-[100px] sm:min-w-[120px] rounded-xl sm:rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-emerald-600/10 px-2 sm:px-3 py-2 shadow-sm backdrop-blur-sm transition-all hover:scale-[1.02] hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/20"
          >
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-emerald-500/15 p-1 sm:p-1.5 group-hover:bg-emerald-500/25">
              <Wallet size={14} className="text-emerald-600 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0 flex-1 text-right">
              <span className="text-[11px] sm:text-xs font-bold text-emerald-700 dark:text-emerald-400 block leading-tight truncate">
                {walletBalance.toLocaleString()}
              </span>
              <span className="text-[9px] sm:text-[10px] text-emerald-600/70 dark:text-emerald-500/70 block leading-tight">
                تومان
              </span>
            </div>
          </Link>

          {/* پیامک */}
          <button
            onClick={() => { setIsSmsModalOpen(true); setSmsRecharged(false); }}
            className="relative hidden lg:flex group h-10 sm:h-11 items-center gap-2 min-w-[100px] sm:min-w-[120px] rounded-xl sm:rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/5 to-purple-600/10 px-2 sm:px-3 py-2 shadow-sm backdrop-blur-sm transition-all hover:scale-[1.02] hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/20"
          >
            {smsRecharged && (
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500 ring-2 ring-[var(--color-bg-panel-alt)]" />
            )}
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-purple-500/15 p-1 sm:p-1.5 group-hover:bg-purple-500/25">
              <MessageSquare size={14} className="text-purple-600 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0 flex-1 text-right">
              <span className="text-[11px] sm:text-xs font-bold text-purple-700 dark:text-purple-400 block leading-tight truncate">
                {smsBalance.toLocaleString()}
              </span>
              <span className="text-[9px] sm:text-[10px] text-purple-600/70 dark:text-purple-500/70 block leading-tight">
                پیام کوتاه
              </span>
            </div>
          </button>

          {/* اعتبار هوش مصنوعی */}
          <button
            onClick={() => setIsAiCreditModalOpen(true)}
            className="hidden lg:flex group h-10 sm:h-11 items-center gap-2 min-w-[100px] sm:min-w-[120px] rounded-xl sm:rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-500/5 to-sky-600/10 px-2 sm:px-3 py-2 shadow-sm backdrop-blur-sm transition-all hover:scale-[1.02] hover:border-sky-500/50 hover:shadow-lg hover:shadow-sky-500/20"
          >
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-sky-500/15 p-1 sm:p-1.5 group-hover:bg-sky-500/25">
              <Sparkles size={14} className="text-sky-600 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0 flex-1 text-right">
              <span className="text-[11px] sm:text-xs font-bold text-sky-700 dark:text-sky-400 block leading-tight truncate">
                {aiCreditBalance.toLocaleString()}
              </span>
              <span className="text-[9px] sm:text-[10px] text-sky-600/70 dark:text-sky-500/70 block leading-tight">
                اعتبار هوش مصنوعی
              </span>
            </div>
          </button>

          {/* وضعیت پلن */}
          {hasPlan && planInfo ? (
            <Link
              href="/upgrade"
              className="hidden lg:flex h-10 items-center gap-2 rounded-xl border border-brand/30 bg-bg-brand-soft px-3 text-[12px] font-bold text-brand transition-all hover:scale-105"
            >
              <Shield size={14} />
              <div className="text-right leading-tight">
                <div className="text-[11px] font-bold truncate max-w-[90px]">{planInfo.name}</div>
                {planInfo.daysLeft !== null && (
                  <div className={`text-[9px] font-normal ${planInfo.daysLeft <= 7 ? "text-danger" : "text-text-muted"}`}>
                    {planInfo.daysLeft} روز مانده
                  </div>
                )}
              </div>
            </Link>
          ) : (
            <Link
              href="/upgrade"
              className="hidden lg:flex h-10 items-center gap-1.5 rounded-xl border border-[var(--color-brand)]/25 bg-[var(--color-bg-brand-soft)] px-3 text-[13px] font-bold text-[var(--color-brand)] shadow-lg shadow-[var(--shadow-brand)]/5 transition-all hover:scale-105 hover:shadow-xl hover:shadow-[var(--shadow-brand)]/10 hover:border-[var(--color-brand)]/40"
            >
              <Zap size={16} />
              <span className="hidden md:inline">ارتقای حساب</span>
            </Link>
          )}

          {/* پروفایل */}
          <Popover className="relative">
            <Popover.Button className="group relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[var(--color-bg-panel-alt)] shadow-lg shadow-[var(--shadow-brand)]/5 ring-1 ring-[var(--color-border-base)] transition-all hover:scale-105 hover:shadow-xl hover:shadow-[var(--shadow-brand)]/10 hover:ring-[var(--color-brand)]/50 focus:outline-none">
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt="پروفایل"
                  width={32}
                  height={32}
                  unoptimized
                />
              ) : (
                <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                  {user.firstName?.[0]?.toUpperCase() || "U"}
                </div>
              )}
              {isProfileIncomplete && (
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[var(--color-danger)] ring-2 ring-[var(--color-bg-panel-alt)]" />
              )}
            </Popover.Button>
            <Transition
              as={Fragment}
              enter="transition duration-150 ease-out"
              enterFrom="opacity-0 translate-y-1 scale-95"
              enterTo="opacity-100 translate-y-0 scale-100"
              leave="transition duration-100 ease-in"
              leaveFrom="opacity-100 translate-y-0 scale-100"
              leaveTo="opacity-0 translate-y-1 scale-95"
            >
              <Popover.Panel className="absolute -start-5 z-50 mt-2 w-50 overflow-hidden rounded-xl border border-[var(--color-border-base)] bg-[var(--color-bg-panel-hard)] shadow-xl shadow-[var(--shadow-brand)] backdrop-blur-2xl">
                <div className="flex items-center justify-start gap-2 p-3">
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt="پروفایل"
                      width={32}
                      height={32}
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                      {user.firstName?.[0]?.toUpperCase() || "U"}
                    </div>
                  )}
                  <div className="flex-1 text-start">
                    <div className="flex items-center gap-1.5">
                      <div className="text-[13px] font-extrabold text-[var(--color-text-primary)]">
                        {user.firstName} {user.familyName || ""}
                      </div>
                      {user.role === "admin" && (
                        <div className="flex items-center gap-0.5 rounded border border-[var(--color-gold)]/30 bg-[var(--color-bg-gold-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-gold)]">
                          <Shield size={10} />
                          <span>ادمین</span>
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">
                      {user.mobile}
                    </div>
                  </div>
                </div>
                <div className="h-px bg-[var(--color-border-base)]" />
                <div className="py-1 text-[13px]">
                  <Link
                    href="/profile"
                    className="relative flex items-center gap-2 px-4 py-2 text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-brand-soft)]"
                  >
                    پروفایل من
                    {isProfileIncomplete && (
                      <span className="h-2 w-2 rounded-full bg-[var(--color-danger)]" />
                    )}
                  </Link>
                  <Link
                    href="/profile/settings"
                    className="block px-4 py-2 text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-brand-soft)]"
                  >
                    تنظیمات حساب
                  </Link>
                </div>
                <div className="h-px bg-[var(--color-border-base)]" />
                <div className="p-2">
                  <button
                    disabled={loggingOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-[13px] text-[var(--color-danger)] transition-all hover:bg-[var(--color-danger)]/10 disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    <span>
                      {loggingOut ? "در حال خروج..." : "خروج از حساب"}
                    </span>
                  </button>
                </div>
              </Popover.Panel>
            </Transition>
          </Popover>

          {/* پیام‌ها و اعلان‌ها */}
          <div className="flex items-center gap-1 sm:gap-2">
            <MessagesMenu unreadCount={inboxCount} />
            <NotificationDropdown>
              <button
                type="button"
                className="group relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[var(--color-border-base)] bg-[var(--color-bg-panel-alt)] text-[var(--color-text-secondary)] shadow-lg shadow-[var(--shadow-brand)]/5 transition-all hover:scale-105 hover:shadow-xl hover:shadow-[var(--shadow-brand)]/10 hover:text-[var(--color-brand)]"
              >
                <Bell size={16} className="sm:w-[18px] sm:h-[18px]" />
                {notificationsCount > 0 && (
                  <span className="absolute right-1 top-1 sm:right-1.5 sm:top-1.5 h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[var(--color-gold)] ring-2 ring-[var(--color-bg-panel-alt)]" />
                )}
              </button>
            </NotificationDropdown>
          </div>
        </div>
      </div>

      <SmsRechargeModal
        isOpen={isSmsModalOpen}
        onClose={() => setIsSmsModalOpen(false)}
        walletBalance={walletBalance}
        currentSmsBalance={smsBalance}
        onRecharge={handleSmsRecharge}
      />

      <AiCreditRechargeModal
        isOpen={isAiCreditModalOpen}
        onClose={() => setIsAiCreditModalOpen(false)}
        walletBalance={walletBalance}
        currentAiCreditBalance={aiCreditBalance}
        onRecharge={handleAiCreditRecharge}
      />
    </>
  );
}
