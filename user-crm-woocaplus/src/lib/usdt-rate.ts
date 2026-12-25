// سرویس نرخ USDTIRT (تتر به تومان) از طریق پروکسی داخلی Next.js → نوبیتکس.
export interface UsdtRate {
  success: boolean;
  symbol: "USDTIRT";
  rialLatest: number;
  toman: number;
  updatedAt: string;
}

/**
 * دریافت نرخ لحظه‌ای USDTIRT به تومان.
 * از مسیر داخلی /api/usdt-rate استفاده می‌کند (سمت سرور به نوبیتکس می‌زند).
 */
export async function fetchUsdtRate(): Promise<UsdtRate> {
  const res = await fetch("/api/usdt-rate", {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "خطا در دریافت نرخ" }));
    throw new Error(err.message || "خطا در دریافت نرخ تتر");
  }
  return res.json();
}

/** تبدیل مبلغ دلاری (USDT) به تومان با نرخ داده‌شده */
export function usdtToToman(usdtAmount: number, rateToman: number): number {
  return Math.round(usdtAmount * rateToman);
}
