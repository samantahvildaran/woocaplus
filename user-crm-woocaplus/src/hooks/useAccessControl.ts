"use client";

import { useEffect, useState, useCallback } from "react";
import { getProfile } from "@/lib/auth-api";

// مسیرهایی که همیشه بدون پلن در دسترس هستند
export const FREE_PATHS = [
  "/",
  "/upgrade",
  "/profile",
  "/profile/settings",
  "/profile/activity",
  "/profile/notifications",
  "/profile/inbox",
  "/support",
  "/support/tickets",
  "/support/open",
  "/support/new",
  "/help",
  "/server-connection",
  "/wallet",
  "/wallet/charge",
];

// آیا مسیر جزو مسیرهای همیشه-آزاد است؟
function isFreePath(pathname: string): boolean {
  return FREE_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
}

/**
 * بررسی دسترسی به یک مسیر.
 * - مسیرهای آزاد همیشه باز هستند.
 * - بدون پلن فعال: فقط مسیرهای آزاد.
 * - با پلن: اگر allowedMenus تعریف شده باشد، دسترسی منو-محور است
 *   (مثلاً ممکن است «ایجاد امتیاز» باز ولی «قرعه‌کشی» بسته باشد).
 *   اگر allowedMenus خالی/null باشد یعنی دسترسی کامل.
 */
export function isPathAllowed(
  pathname: string,
  hasPlan: boolean,
  allowedMenus?: string[] | null
): boolean {
  if (isFreePath(pathname)) return true;
  if (!hasPlan) return false;
  // پلن دارد ولی منوی خاصی محدود نشده → دسترسی کامل
  if (!allowedMenus || allowedMenus.length === 0) return true;
  return allowedMenus.some(
    (m) => pathname === m || pathname.startsWith(m + "/")
  );
}

export type PlanInfo = {
  name: string;
  endDate: Date | null;
  daysLeft: number | null;
  allowedMenus: string[] | null;
};

// event برای refresh بعد از خرید پلن
export const PLAN_PURCHASED_EVENT = "plan:purchased";
export function dispatchPlanPurchased() {
  window.dispatchEvent(new Event(PLAN_PURCHASED_EVENT));
}

export function useAccessControl() {
  const [hasPlan, setHasPlan] = useState<boolean | null>(null);
  const [planInfo, setPlanInfo] = useState<PlanInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    getProfile()
      .then((profile) => {
        const endDate = profile?.planEndDate
          ? new Date(profile.planEndDate)
          : null;
        const notExpired = !!endDate && endDate.getTime() > Date.now();
        const paid =
          profile?.paymentStatus === "paid" ||
          profile?.paymentStatus === "active";
        const active = !!profile?.plan && paid && notExpired;
        setHasPlan(active);

        if (active && profile?.plan) {
          const daysLeft = endDate
            ? Math.max(
                0,
                Math.ceil((endDate.getTime() - Date.now()) / 86400000),
              )
            : null;
          const allowedMenus: string[] | null =
            Array.isArray(profile.plan.allowedMenus) &&
            profile.plan.allowedMenus.length > 0
              ? profile.plan.allowedMenus
              : null;
          setPlanInfo({
            name: profile.plan.name,
            endDate,
            daysLeft,
            allowedMenus,
          });
        } else {
          setPlanInfo(null);
        }
      })
      .catch(() => {
        setHasPlan(false);
        setPlanInfo(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(PLAN_PURCHASED_EVENT, refresh);
    return () => window.removeEventListener(PLAN_PURCHASED_EVENT, refresh);
  }, [refresh]);

  // planName برای backward compatibility
  const planName = planInfo?.name ?? null;
  const allowedMenus = planInfo?.allowedMenus ?? null;

  return { hasPlan, planName, planInfo, allowedMenus, loading, refresh };
}
