"use client";

import React from "react";

interface Step4Props {
  budget: { total: string; daily: string; strategy: string };
  setBudget: (val: any) => void;
}

const formatNumber = (value: string): string => {
  const numericValue = value.replace(/[^\d]/g, "");

  if (!numericValue) return "";

  return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

const parseNumber = (value: string): string => {
  return value.replace(/,/g, "");
};

export default function Step4Budget({ budget, setBudget }: Step4Props) {
  const handleTotalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const numericValue = parseNumber(rawValue);
    setBudget({ ...budget, total: numericValue });
  };

  const handleDailyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const numericValue = parseNumber(rawValue);
    setBudget({ ...budget, daily: numericValue });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 rounded-2xl border border-border-panel bg-bg-panel p-8 shadow-sm">
      <h2 className="border-b border-border-row pb-4 text-xl font-bold text-text-primary">
        بودجه و هزینه‌ها
      </h2>

      <div className="space-y-4">
        <label className="block text-sm font-bold text-text-primary">
          استراتژی قیمت‌گذاری
        </label>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div
            onClick={() => setBudget({ ...budget, strategy: "smart" })}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              budget.strategy === "smart"
                ? "border-brand-700 bg-bg-brand-soft ring-1 ring-brand-700"
                : "border-border-base bg-bg-page hover:border-brand-700/50"
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className={`text-sm font-bold ${
                  budget.strategy === "smart"
                    ? "text-brand-900"
                    : "text-text-primary"
                }`}
              >
                هوشمند (توصیه شده)
              </span>
              {budget.strategy === "smart" && (
                <div className="h-3 w-3 rounded-full bg-brand-700"></div>
              )}
            </div>
            <p className="text-xs text-text-secondary">
              سیستم به صورت خودکار بهترین قیمت را برای کسب بیشترین نتیجه تنظیم
              می‌کند.
            </p>
          </div>
          <div
            onClick={() => setBudget({ ...budget, strategy: "manual" })}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              budget.strategy === "manual"
                ? "border-brand-700 bg-bg-brand-soft ring-1 ring-brand-700"
                : "border-border-base bg-bg-page hover:border-brand-700/50"
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className={`text-sm font-bold ${
                  budget.strategy === "manual"
                    ? "text-brand-900"
                    : "text-text-primary"
                }`}
              >
                قیمت ثابت (دستی)
              </span>
              {budget.strategy === "manual" && (
                <div className="h-3 w-3 rounded-full bg-brand-700"></div>
              )}
            </div>
            <p className="text-xs text-text-secondary">
              شما حداکثر مبلغ پرداختی برای هر کلیک یا نمایش را تعیین می‌کنید.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="mb-2 block text-sm font-bold text-text-primary">
            بودجه کل (تومان)
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="مثلاً ۵۰,۰۰۰,۰۰۰"
              className="w-full rounded-xl border border-border-base bg-bg-page p-3 text-text-primary outline-none transition-all focus:border-brand-700"
              value={formatNumber(budget.total)}
              onChange={handleTotalChange}
              dir="rtl"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
              تومان
            </span>
          </div>
        </div>
        <div>
          <label className="mb-2 block text-sm font-bold text-text-primary">
            محدودیت روزانه (اختیاری)
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="نامحدود"
              className="w-full rounded-xl border border-border-base bg-bg-page p-3 text-text-primary outline-none transition-all focus:border-brand-700"
              value={formatNumber(budget.daily)}
              onChange={handleDailyChange}
              dir="rtl"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
              تومان
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border-base bg-bg-page p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-info/10">
            <span className="text-xs font-bold text-info">ℹ</span>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-text-primary">نکته مهم</p>
            <p className="text-xs leading-relaxed text-text-secondary">
              بودجه کل، مجموع هزینه‌ای است که در طول مدت کمپین خرج می‌شود.
              محدودیت روزانه به شما کمک می‌کند تا هزینه‌ها را به صورت یکنواخت
              توزیع کنید.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
