"use client";
import Button from "@/components/ui/Button";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CircleCheck,
  Zap,
  Crown,
  Building2,
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  Wallet,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import SuccessNotification from "@/components/ui/SuccessNotification";
import InputField from "@/components/ui/InputField";
import PageHeader from "@/components/ui/PageHeader";
import { SkeletonKpiRow } from "@/components/ui/Skeleton";
import { auth } from "@/lib/auth";
import { dispatchPlanPurchased } from "@/hooks/useAccessControl";
import { getPlans, type Plan } from "@/lib/plans-api";
import {
  calcRemainingPlanCredit,
  calcUpgradePayable,
  getPlanListPrice,
  getRemainingPlanDays,
} from "@/lib/plan-pricing";
import mellat from "@/../public/banks/mellat-low.png";

const USER_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const ADMIN_API =
  process.env.NEXT_PUBLIC_ADMIN_API_URL || "http://localhost:8000/api";

type BillingCycle = "monthly" | "yearly";

type DisplayPlan = Plan & {
  isCustom?: boolean;
  isPopular?: boolean;
};

const ICON_MAP: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  zap: Zap,
  crown: Crown,
  building: Building2,
  sparkles: Sparkles,
  star: Crown,
  default: Zap,
};

const toFa = (n: number) => n.toLocaleString("fa-IR");

const isDemoPlan = (p: DisplayPlan | null | undefined) =>
  !!p &&
  !p.isCustom &&
  (p.slug === "demo-10-days" || Number(p.monthlyPrice) === 0);

export default function UpgradePage() {
  const router = useRouter();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [packages, setPackages] = useState<DisplayPlan[]>([]);
  const [loadingPkgs, setLoadingPkgs] = useState(true);
  const [pkgError, setPkgError] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [hasUsedDemoPlan, setHasUsedDemoPlan] = useState(false);
  const [currentPlanId, setCurrentPlanId] = useState<number | null>(null);
  const [currentPlanSortOrder, setCurrentPlanSortOrder] = useState<number | null>(
    null,
  );
  const [planEndDate, setPlanEndDate] = useState<string | null>(null);
  const [userBillingCycle, setUserBillingCycle] =
    useState<BillingCycle>("monthly");
  const [hasActivePaidPlan, setHasActivePaidPlan] = useState(false);

  const [paying, setPaying] = useState(false);

  const [coupon, setCoupon] = useState("");
  const [couponStatus, setCouponStatus] = useState<"idle" | "valid" | "invalid">(
    "idle",
  );
  const [couponMessage, setCouponMessage] = useState("");
  const [discount, setDiscount] = useState(0);

  const [invoice, setInvoice] = useState(false);

  const [consultName, setConsultName] = useState("");
  const [consultMobile, setConsultMobile] = useState("");
  const [consultEmail, setConsultEmail] = useState("");
  const [consultDesc, setConsultDesc] = useState("");
  const [consultSubmitting, setConsultSubmitting] = useState(false);

  const [showNotification, setShowNotification] = useState(false);
  const [notifMsg, setNotifMsg] = useState("");
  const [notifType, setNotifType] = useState<"success" | "danger">("success");

  const showMsg = (msg: string, type: "success" | "danger" = "success") => {
    setNotifMsg(msg);
    setNotifType(type);
    setShowNotification(true);
  };

  useEffect(() => {
    const load = async () => {
      setLoadingPkgs(true);
      setPkgError(false);
      try {
        const plans = await getPlans();
        const customPlan: DisplayPlan = {
          id: -1,
          name: "پلن سفارشی",
          slug: "custom",
          monthlyPrice: 0,
          yearlyPrice: 0,
          discountPrice: 0,
          durationDays: 0,
          description:
            "طراحی پلن کاملاً اختصاصی بر اساس نیازهای کسب‌وکار شما",
          features: [
            "همه امکانات پلن حرفه‌ای",
            "شخصی‌سازی کامل",
            "وایت لیبل",
            "مدیر اکانت اختصاصی",
            "پشتیبانی VIP تلفنی",
            "نصب و راه‌اندازی رایگان",
          ],
          icon: "building",
          maxBusinesses: 999,
          isCustom: true,
          isPopular: false,
        };
        const allPkgs: DisplayPlan[] = [
          ...plans.map((p) => ({
            ...p,
            monthlyPrice: Number(p.monthlyPrice),
            yearlyPrice: Number(p.yearlyPrice),
            discountPrice: Number(p.discountPrice),
            isPopular: p.slug === "plan-professional",
          })),
          customPlan,
        ];
        setPackages(allPkgs);
      } catch {
        setPkgError(true);
      } finally {
        setLoadingPkgs(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = auth.getAccessToken();
        if (!token) return;

        const [balRes, profileRes] = await Promise.all([
          fetch(`${USER_API}/wallet/balance`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${USER_API}/auth/profile`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (balRes.ok) {
          const data = await balRes.json();
          setWalletBalance(
            typeof data === "number" ? data : data.balance ?? 0,
          );
        }
        if (profileRes.ok) {
          const data = await profileRes.json();
          const user = data?.user || data;
          setHasUsedDemoPlan(!!user?.hasUsedDemoPlan);
          const pid = user?.planId ?? user?.plan?.id ?? null;
          setCurrentPlanId(pid != null ? Number(pid) : null);
          const sort =
            user?.plan?.sortOrder != null
              ? Number(user.plan.sortOrder)
              : null;
          setCurrentPlanSortOrder(sort);
          setPlanEndDate(user?.planEndDate ?? null);
          const bc =
            user?.billingCycle === "yearly" ? "yearly" : "monthly";
          setUserBillingCycle(bc);
          const end = user?.planEndDate ? new Date(user.planEndDate) : null;
          const active =
            !!end &&
            !Number.isNaN(end.getTime()) &&
            end.getTime() > Date.now() &&
            (user?.paymentStatus === "paid" || user?.paymentStatus === "PAID");
          setHasActivePaidPlan(active);
        }
      } catch {
        /* ignore */
      }
    };
    loadUser();
  }, []);

  const currentPlanPkg =
    packages.find((p) => p.id === currentPlanId && !p.isCustom) ?? null;

  const effectiveCurrentSort =
    currentPlanSortOrder ??
    (currentPlanPkg?.sortOrder != null
      ? Number(currentPlanPkg.sortOrder)
      : null);

  const isPlanLocked = (pkg: DisplayPlan) => {
    if (pkg.isCustom) return false;
    if (!hasActivePaidPlan || effectiveCurrentSort == null) return false;
    return Number(pkg.sortOrder ?? 0) < effectiveCurrentSort;
  };

  useEffect(() => {
    if (packages.length === 0 || selectedId != null) return;
    const firstAvailable =
      packages.find(
        (p) =>
          !p.isCustom &&
          !isDemoPlan(p) &&
          !isPlanLocked(p) &&
          !(isDemoPlan(p) && hasUsedDemoPlan),
      ) ??
      packages.find((p) => !p.isCustom && !isPlanLocked(p)) ??
      packages[0];
    if (firstAvailable) setSelectedId(firstAvailable.id);
  }, [packages, selectedId, hasActivePaidPlan, effectiveCurrentSort, hasUsedDemoPlan]);

  useEffect(() => {
    if (!selectedId || packages.length === 0) return;
    const sel = packages.find((p) => p.id === selectedId);
    if (sel && isPlanLocked(sel)) {
      const next =
        packages.find(
          (p) => !p.isCustom && !isPlanLocked(p) && !isDemoPlan(p),
        ) ?? packages.find((p) => !isPlanLocked(p));
      if (next) setSelectedId(next.id);
    }
  }, [packages, selectedId, hasActivePaidPlan, effectiveCurrentSort]);

  const selectedPkg = packages.find((p) => p.id === selectedId) ?? null;
  const selectedIsDemo = isDemoPlan(selectedPkg) && !selectedPkg?.isCustom;
  const isEnterprise = !!selectedPkg?.isCustom;
  const selectedLocked = selectedPkg ? isPlanLocked(selectedPkg) : false;

  useEffect(() => {
    if (selectedIsDemo && cycle === "yearly") setCycle("monthly");
  }, [selectedIsDemo, cycle]);

  const listPrice = (() => {
    if (!selectedPkg || isEnterprise || selectedIsDemo) return 0;
    return getPlanListPrice(selectedPkg, cycle);
  })();

  const isSamePlanRenewal =
    hasActivePaidPlan &&
    !!selectedPkg &&
    !selectedIsDemo &&
    !isEnterprise &&
    currentPlanId === selectedPkg.id;

  const isUpgrade =
    hasActivePaidPlan &&
    !!selectedPkg &&
    !selectedIsDemo &&
    !isEnterprise &&
    !isSamePlanRenewal &&
    effectiveCurrentSort != null &&
    Number(selectedPkg.sortOrder ?? 0) > effectiveCurrentSort;

  const remainingDays =
    isUpgrade && planEndDate ? getRemainingPlanDays(planEndDate) : 0;

  const remainingCredit =
    isUpgrade && currentPlanPkg
      ? calcRemainingPlanCredit({
          currentPlan: currentPlanPkg,
          billingCycle: userBillingCycle,
          planEndDate,
        })
      : 0;

  // تمدید / خرید اولیه = قیمت کامل؛ فقط ارتقا ارزش باقی‌مانده را کم می‌کند
  const payableBeforeCoupon =
    isUpgrade && !isSamePlanRenewal
      ? calcUpgradePayable(listPrice, remainingCredit)
      : listPrice;

  const finalPrice = Math.round(payableBeforeCoupon * (1 - discount / 100));
  const demoAlreadyUsed = selectedIsDemo && hasUsedDemoPlan;

  const handleWalletPay = async () => {
    if (!selectedPkg || paying || isEnterprise || selectedLocked) return;

    if (selectedIsDemo) {
      if (hasUsedDemoPlan) {
        showMsg(
          "پلن پایه قبلاً فعال شده و فقط یک‌بار قابل استفاده است.",
          "danger",
        );
        return;
      }
    } else if (walletBalance === null || walletBalance < finalPrice) {
      showMsg(
        "موجودی کیف پول کافی نیست. لطفاً ابتدا کیف پول را شارژ کنید.",
        "danger",
      );
      return;
    }

    setPaying(true);
    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${USER_API}/wallet/purchase-plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId: selectedPkg.id,
          billingCycle: selectedIsDemo ? "monthly" : cycle,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = Array.isArray(err.message)
          ? err.message[0]
          : err.message || "خطا در پرداخت";
        throw new Error(msg);
      }
      const data = await res.json();
      if (typeof data.balance === "number") setWalletBalance(data.balance);
      if (selectedIsDemo) setHasUsedDemoPlan(true);
      setCurrentPlanId(selectedPkg.id);
      setCurrentPlanSortOrder(
        selectedPkg.sortOrder != null ? Number(selectedPkg.sortOrder) : null,
      );
      setHasActivePaidPlan(true);
      if (data?.plan?.planEndDate) setPlanEndDate(data.plan.planEndDate);
      setUserBillingCycle(selectedIsDemo ? "monthly" : cycle);
      dispatchPlanPurchased();
      const paid = data?.pricing?.payable;
      showMsg(
        selectedIsDemo
          ? `پلن پایه به مدت ${selectedPkg.durationDays || 10} روز فعال شد.`
          : isUpgrade && remainingCredit > 0
            ? `پلن «${selectedPkg.name}» فعال شد. ${toFa(remainingCredit)} تومان از باقی‌مانده پلن قبلی کسر شد${typeof paid === "number" ? ` — پرداخت: ${toFa(paid)} تومان` : ""}.`
            : `پلن «${selectedPkg.name}» با موفقیت خریداری شد.`,
      );
      setTimeout(() => router.push("/"), 2000);
    } catch (e: unknown) {
      showMsg(
        e instanceof Error ? e.message : "خطا در پرداخت از کیف پول",
        "danger",
      );
    } finally {
      setPaying(false);
    }
  };

  const handleCouponCheck = () => {
    const code = coupon.trim().toUpperCase();
    if (!code) {
      setCouponStatus("invalid");
      setCouponMessage("کد تخفیف را وارد کنید.");
      return;
    }
    const validCodes: Record<string, number> = {
      OFF10: 10,
      WELCOME: 15,
      PRO2025: 20,
    };
    if (validCodes[code] !== undefined) {
      setDiscount(validCodes[code]);
      setCouponStatus("valid");
      setCouponMessage(`کد تخفیف ${validCodes[code]}٪ اعمال شد.`);
    } else {
      setDiscount(0);
      setCouponStatus("invalid");
      setCouponMessage("کد تخفیف نامعتبر است.");
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultName || !consultMobile) return;
    setConsultSubmitting(true);
    try {
      const res = await fetch(`${ADMIN_API}/tickets/public`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: (() => {
          const fd = new FormData();
          fd.append("title", "درخواست مشاوره و نیازسنجی پلن سازمانی");
          fd.append("customer_name", consultName);
          fd.append("customer_email", consultEmail || consultMobile);
          fd.append("tag", "سازمانی");
          fd.append("department", "فروش");
          fd.append("priority", "فوری");
          fd.append(
            "body",
            `درخواست جلسه مشاوره اختصاصی و نیازسنجی پلن سازمانی\n\nنام: ${consultName}\nموبایل: ${consultMobile}\nایمیل: ${consultEmail || "—"}\n\nشرح نیاز:\n${consultDesc || "—"}`,
          );
          return fd;
        })(),
      });
      if (!res.ok) throw new Error("failed");
      showMsg(
        "درخواست مشاوره اختصاصی شما ثبت شد. کارشناسان ما به زودی با شما تماس می‌گیرند.",
      );
      setConsultName("");
      setConsultMobile("");
      setConsultEmail("");
      setConsultDesc("");
    } catch {
      showMsg("خطا در ارسال درخواست. لطفاً دوباره تلاش کنید.", "danger");
    } finally {
      setConsultSubmitting(false);
    }
  };

  const priceLabel = (pkg: DisplayPlan) => {
    if (pkg.isCustom) return "توافقی";
    if (isDemoPlan(pkg)) return "رایگان";
    const price =
      cycle === "yearly"
        ? Number(pkg.yearlyPrice)
        : Number(pkg.discountPrice) > 0
          ? Number(pkg.discountPrice)
          : Number(pkg.monthlyPrice);
    return toFa(price);
  };

  return (
    <>
      <SuccessNotification
        title={notifType === "success" ? "موفق" : "خطا"}
        message={notifMsg}
        show={showNotification}
        onClose={() => setShowNotification(false)}
        duration={6000}
        type={notifType}
      />

      <main
        dir="rtl"
        className="bg-[var(--color-bg-page)] p-4 text-[13px] text-[var(--color-text-primary)] sm:p-6"
      >
        <PageHeader
          title="ارتقای حساب"
          subtitle="انتخاب پلن مناسب و دسترسی به امکانات کامل سیستم"
        />

        {loadingPkgs ? (
          <SkeletonKpiRow count={3} />
        ) : pkgError ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <AlertCircle size={32} className="text-danger" />
            <p className="text-text-muted">خطا در دریافت پلن‌ها از سرور</p>
            <Button
              onClick={() => window.location.reload()}
              variant="secondary"
              hideIcon
              className="flex items-center gap-2 px-4 py-2"
            >
              <RefreshCw size={14} /> تلاش مجدد
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <aside className="lg:col-span-5">
              <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-bg-header-alt text-[12px] font-bold text-text-secondary">
                    ۱
                  </div>
                  <h2 className="text-[14px] font-semibold text-text-primary">
                    انتخاب پلن
                  </h2>
                  <div className="mr-auto flex items-center gap-1 rounded-full border border-border-base bg-bg-panel-alt p-1">
                    <button
                      type="button"
                      onClick={() => setCycle("monthly")}
                      className={`rounded-full px-3 py-1 text-[12px] transition-all ${
                        cycle === "monthly"
                          ? "bg-brand-700 text-text-inverse shadow-sm"
                          : "text-text-secondary hover:bg-bg-brand-soft"
                      }`}
                    >
                      ماهانه
                    </button>
                    <button
                      type="button"
                      disabled={selectedIsDemo}
                      onClick={() => setCycle("yearly")}
                      className={`rounded-full px-3 py-1 text-[12px] transition-all disabled:opacity-40 ${
                        cycle === "yearly"
                          ? "bg-brand-700 text-text-inverse shadow-sm"
                          : "text-text-secondary hover:bg-bg-brand-soft"
                      }`}
                    >
                      سالانه
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {packages.map((pkg) => {
                    const isSelected = pkg.id === selectedId;
                    const iconKey = pkg.icon?.toLowerCase() ?? "default";
                    const PkgIcon = ICON_MAP[iconKey] ?? ICON_MAP.default;
                    const demo = isDemoPlan(pkg) && !pkg.isCustom;
                    const isCurrent = currentPlanId === pkg.id;
                    const locked = isPlanLocked(pkg);

                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          if (!locked) setSelectedId(pkg.id);
                        }}
                        className={`w-full rounded-xl border p-4 text-right transition-all ${
                          locked
                            ? "cursor-not-allowed border-border-base bg-bg-header-alt opacity-55"
                            : isSelected
                              ? "border-brand-700 bg-brand-700 shadow-brand text-text-inverse"
                              : "border-border-base bg-bg-panel hover:bg-bg-brand-soft"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                isSelected
                                  ? "bg-gold-500 text-on-gold"
                                  : "bg-bg-brand-soft text-brand"
                              }`}
                            >
                              <PkgIcon size={18} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`font-bold ${
                                    isSelected
                                      ? "text-text-inverse"
                                      : "text-text-primary"
                                  }`}
                                >
                                  {pkg.name}
                                </span>
                                {pkg.isPopular && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                      isSelected
                                        ? "bg-gold-500 text-on-gold"
                                        : "bg-bg-gold-soft text-gold"
                                    }`}
                                  >
                                    محبوب
                                  </span>
                                )}
                                {demo && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                      isSelected
                                        ? "bg-white/20 text-text-inverse"
                                        : "bg-success/10 text-success"
                                    }`}
                                  >
                                    {pkg.durationDays || 10} روزه
                                  </span>
                                )}
                                {isCurrent && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                      isSelected
                                        ? "bg-white/20"
                                        : "bg-bg-header-alt text-text-muted"
                                    }`}
                                  >
                                    پلن فعلی
                                  </span>
                                )}
                                {locked && (
                                  <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-extrabold text-danger">
                                    غیرفعال
                                  </span>
                                )}
                              </div>
                              <div
                                className={`mt-0.5 line-clamp-1 text-[11px] ${
                                  isSelected
                                    ? "opacity-80"
                                    : "text-text-muted"
                                }`}
                              >
                                {pkg.description}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-left">
                            <div
                              className={`text-[16px] font-extrabold ${
                                isSelected
                                  ? "text-text-inverse"
                                  : "text-text-primary"
                              }`}
                            >
                              {priceLabel(pkg)}
                            </div>
                            {!pkg.isCustom && !demo && (
                              <div
                                className={`text-[10px] ${
                                  isSelected
                                    ? "opacity-80"
                                    : "text-text-muted"
                                }`}
                              >
                                تومان/{cycle === "yearly" ? "سال" : "ماه"}
                              </div>
                            )}
                            {demo && !locked && (
                              <div
                                className={`text-[10px] ${
                                  isSelected
                                    ? "opacity-80"
                                    : "text-text-muted"
                                }`}
                              >
                                یک‌بار فعال‌سازی
                              </div>
                            )}
                            {locked && (
                              <div className="text-[10px] text-text-muted">
                                پلن پایین‌تر
                              </div>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl border border-border-base bg-bg-header-alt px-3 py-2.5">
                  <Wallet size={16} className="shrink-0 text-brand" />
                  <span className="text-[12px] text-text-secondary">
                    موجودی کیف پول:
                  </span>
                  <span className="mr-auto text-[13px] font-bold text-text-primary">
                    {walletBalance === null
                      ? "..."
                      : `${toFa(walletBalance)} تومان`}
                  </span>
                </div>
              </div>
            </aside>

            <section className="lg:col-span-7">
              <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4 shadow-sm">
                {selectedPkg ? (
                  <>
                    <div className="mb-4">
                      <div className="mb-2 text-[13px] font-semibold text-text-primary">
                        امکانات پلن انتخاب‌شده
                      </div>
                      <div className="mb-4 h-px bg-border-base" />
                      <ul className="grid grid-cols-2 gap-2">
                        {(selectedPkg.features || []).map((f) => (
                          <li
                            key={f}
                            className="flex items-start gap-2 text-text-secondary"
                          >
                            <CircleCheck
                              className="mt-0.5 shrink-0 text-brand"
                              size={15}
                            />
                            <span className="text-[12px] leading-6">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mb-4 h-px bg-border-base" />

                    {!isEnterprise && !selectedIsDemo && (
                      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-border-base bg-bg-panel p-3">
                          <div className="mb-2 text-[12px] font-semibold text-text-primary">
                            کد تخفیف
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              value={coupon}
                              onChange={(e) => {
                                setCoupon(e.target.value);
                                if (couponStatus !== "idle") {
                                  setCouponStatus("idle");
                                  setCouponMessage("");
                                  setDiscount(0);
                                }
                              }}
                              placeholder="کد تخفیف دارید؟"
                              className="h-10 w-full rounded-xl border border-border-base bg-bg-panel-alt px-3 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10"
                            />
                            <Button
                              type="button"
                              onClick={handleCouponCheck}
                              variant="primary"
                              hideIcon
                              className="h-10 px-4"
                            >
                              بررسی
                            </Button>
                          </div>
                          {couponStatus === "invalid" && (
                            <div className="mt-2 flex items-center gap-1 text-[11px] text-danger">
                              <AlertCircle size={12} />
                              {couponMessage}
                            </div>
                          )}
                          {couponStatus === "valid" && (
                            <div className="mt-2 flex items-center gap-1 text-[11px] text-success">
                              <CheckCircle2 size={12} />
                              {couponMessage}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl border border-border-base bg-bg-panel p-3">
                          <div className="mb-2 text-[12px] font-semibold text-text-primary">
                            درخواست فاکتور رسمی
                          </div>
                          <label className="group flex cursor-pointer select-none items-center gap-2.5">
                            <div className="relative">
                              <input
                                type="checkbox"
                                checked={invoice}
                                onChange={(e) => setInvoice(e.target.checked)}
                                className="peer sr-only"
                              />
                              <div className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-text-muted/30 bg-bg-panel-alt transition-all peer-checked:border-brand peer-checked:bg-brand">
                                <CheckCircle2
                                  size={12}
                                  className={`text-white transition-all ${
                                    invoice ? "opacity-100" : "opacity-0"
                                  }`}
                                  strokeWidth={3}
                                />
                              </div>
                            </div>
                            <span className="text-[13px] font-medium text-text-secondary">
                              فاکتور رسمی نیاز دارم
                            </span>
                          </label>
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-border-base bg-bg-panel p-4">
                      {selectedIsDemo && (
                        <div className="mb-4 space-y-2 rounded-xl border border-success/20 bg-success/5 p-3 text-[12px] text-text-secondary">
                          <p>
                            پلن پایه رایگان است و فقط{" "}
                            <strong>{selectedPkg.durationDays || 10} روز</strong>{" "}
                            اعتبار دارد.
                          </p>
                          <p>فقط یک‌بار برای هر حساب قابل فعال‌سازی است.</p>
                          {demoAlreadyUsed && (
                            <p className="flex items-center gap-1 font-semibold text-danger">
                              <AlertCircle size={12} />
                              شما قبلاً از پلن پایه استفاده کرده‌اید.
                            </p>
                          )}
                        </div>
                      )}

                      {!isEnterprise && !selectedIsDemo && (
                        <div className="mb-4 space-y-2">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-text-muted">قیمت پلن</span>
                            <span className="text-text-primary">
                              {toFa(listPrice)} تومان
                            </span>
                          </div>
                          {isUpgrade && remainingCredit > 0 && (
                            <div className="flex items-center justify-between text-[12px]">
                              <span className="text-success">
                                اعتبار باقی‌مانده پلن فعلی
                                {remainingDays > 0
                                  ? ` (${toFa(remainingDays)} روز)`
                                  : ""}
                              </span>
                              <span className="text-success">
                                -{toFa(remainingCredit)} تومان
                              </span>
                            </div>
                          )}
                          {discount > 0 && (
                            <div className="flex items-center justify-between text-[12px]">
                              <span className="text-success">تخفیف کد</span>
                              <span className="text-success">
                                -{toFa(payableBeforeCoupon - finalPrice)} تومان
                              </span>
                            </div>
                          )}
                          {isSamePlanRenewal && (
                            <p className="text-[11px] text-text-muted">
                              تمدید همین پلن — مبلغ کامل دوره جدید محاسبه شده
                              است.
                            </p>
                          )}
                          <div className="flex items-center justify-between border-t border-border-base pt-2">
                            <span className="text-[13px] font-semibold text-text-primary">
                              مجموع قابل پرداخت
                            </span>
                            <span className="text-[18px] font-extrabold text-text-primary">
                              {toFa(finalPrice)} تومان
                            </span>
                          </div>
                        </div>
                      )}

                      {isEnterprise ? (
                        <form
                          onSubmit={handleConsultSubmit}
                          className="space-y-3"
                        >
                          <div className="grid grid-cols-2 gap-2">
                            <InputField
                              label="نام و نام‌خانوادگی"
                              value={consultName}
                              onChange={(e) => setConsultName(e.target.value)}
                              placeholder="نام شما"
                              required
                            />
                            <InputField
                              label="شماره موبایل"
                              dir="ltr"
                              value={consultMobile}
                              onChange={(e) =>
                                setConsultMobile(
                                  e.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 11),
                                )
                              }
                              placeholder="09XXXXXXXXX"
                              required
                            />
                          </div>
                          <InputField
                            label="ایمیل (اختیاری)"
                            dir="ltr"
                            value={consultEmail}
                            onChange={(e) => setConsultEmail(e.target.value)}
                            placeholder="email@example.com"
                          />
                          <div>
                            <label className="mb-1.5 block text-[12px] font-medium text-text-primary">
                              نیازمندی‌های ویژه{" "}
                              <span className="text-text-muted">(اختیاری)</span>
                            </label>
                            <textarea
                              value={consultDesc}
                              onChange={(e) => setConsultDesc(e.target.value)}
                              placeholder="توضیح مختصری از نیازها..."
                              rows={3}
                              className="w-full resize-none rounded-xl border border-border-base bg-bg-panel-alt px-3 py-2 text-[12px] text-text-primary outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
                            />
                          </div>
                          <Button
                            type="submit"
                            disabled={
                              consultSubmitting ||
                              !consultName ||
                              !consultMobile
                            }
                            variant="primary"
                            size="lg"
                            hideIcon
                            className="flex h-11 w-full items-center justify-center gap-2 px-4"
                          >
                            <MessageSquare size={15} />
                            {consultSubmitting
                              ? "در حال ارسال..."
                              : "ارسال درخواست مشاوره"}
                          </Button>
                        </form>
                      ) : (
                        <div className="space-y-3">
                          <Button
                            onClick={handleWalletPay}
                            disabled={
                              paying ||
                              selectedLocked ||
                              demoAlreadyUsed ||
                              (!selectedIsDemo &&
                                (walletBalance === null ||
                                  walletBalance < finalPrice))
                            }
                            variant="primary"
                            size="lg"
                            hideIcon
                            className="flex h-12 w-full items-center justify-center gap-2 px-4"
                          >
                            {paying ? (
                              <Loader2 size={18} className="animate-spin" />
                            ) : (
                              <Wallet size={18} />
                            )}
                            {paying
                              ? "در حال پردازش..."
                              : selectedLocked
                                ? "با پلن فعلی قابل خرید نیست"
                                : selectedIsDemo
                                  ? demoAlreadyUsed
                                    ? "قبلاً فعال شده"
                                    : "فعال‌سازی رایگان ۱۰ روزه"
                                  : isUpgrade
                                    ? "پرداخت ارتقا از کیف پول"
                                    : isSamePlanRenewal
                                      ? "تمدید از کیف پول"
                                      : "پرداخت از کیف پول"}
                          </Button>

                          {!selectedIsDemo &&
                            walletBalance !== null &&
                            walletBalance < finalPrice && (
                              <p className="flex items-center gap-1 text-[11px] text-danger">
                                <AlertCircle size={12} />
                                موجودی کافی نیست —{" "}
                                <a href="/wallet" className="underline">
                                  شارژ کیف پول
                                </a>
                              </p>
                            )}

                          {!selectedIsDemo && (
                            <>
                              <div className="flex items-center gap-2 text-[11px] text-text-muted">
                                <div className="h-px flex-1 bg-border-base" />
                                <span>یا پرداخت آنلاین</span>
                                <div className="h-px flex-1 bg-border-base" />
                              </div>

                              <Button
                                onClick={() =>
                                  showMsg(
                                    "درخواست پرداخت آنلاین ثبت شد. لینک پرداخت ارسال می‌شود.",
                                  )
                                }
                                variant="primary"
                                size="lg"
                                hideIcon
                                className="flex h-11 w-full items-center justify-center gap-2 px-4"
                              >
                                <img
                                  src={mellat.src}
                                  alt="بانک ملت"
                                  className="h-6 w-6 object-contain"
                                />
                                پرداخت از طریق درگاه ملت
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-10 text-center text-[12px] text-text-muted">
                    پلنی انتخاب نشده است
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
