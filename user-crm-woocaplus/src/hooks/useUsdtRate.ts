"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchUsdtRate, type UsdtRate } from "@/lib/usdt-rate";

interface UseUsdtRateResult {
  rate: number | null; // نرخ به تومان
  data: UsdtRate | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * هوک دریافت نرخ USDTIRT به تومان.
 * @param refreshMs بازه به‌روزرسانی خودکار (میلی‌ثانیه). صفر = بدون تکرار.
 */
export function useUsdtRate(refreshMs = 60000): UseUsdtRateResult {
  const [data, setData] = useState<UsdtRate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchUsdtRate();
      setData(res);
    } catch (e: any) {
      setError(e?.message || "خطا در دریافت نرخ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (refreshMs > 0) {
      timerRef.current = setInterval(load, refreshMs);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [load, refreshMs]);

  return {
    rate: data?.toman ?? null,
    data,
    loading,
    error,
    refresh: load,
  };
}
