"use client";
import Button from "@/components/ui/Button";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import Image from "next/image";

const presets = [150000, 80000, 50000];

const toEnDigits = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => "0123456789"["۰۱۲۳۴۵۶۷۸۹".indexOf(d)])
    .replace(/[٠-٩]/g, (d) => "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(d)]);

const onlyDigits = (s: string) => toEnDigits(s).replace(/[^\d]/g, "");

const formatWithCommas = (n: number) => {
  return n.toLocaleString("fa-IR");
};

const formatDigitsWithCommas = (digits: string) =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export function QuickChargeInline({
  balance,
  onSubmit,
  onClose,
}: {
  balance: number;
  onSubmit?: (amount: number) => void | Promise<void>;
  onClose?: () => void;
}) {
  const [amount, setAmount] = useState(0);
  const [amountText, setAmountText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const setFromNumber = (n: number) => {
    const v = Math.max(0, Math.floor(n));
    setAmount(v);
    setAmountText(String(v));
  };

  const handleInput = (v: string) => {
    const raw = onlyDigits(v);
    const num = raw ? parseInt(raw, 10) : 0;
    setAmount(num);
    setAmountText(raw);
  };

  const handleSubmitClick = async () => {
    if (!amount || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      if (onSubmit) await onSubmit(amount);
      setAmount(0);
      setAmountText("");
    } catch (e: any) {
      setError(e?.message || "خطا در شارژ کیف پول");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-text-primary">شارژ حساب</h3>

      <div className="grid grid-cols-3 gap-2 text-xs">
        {presets.map((p) => (
          <button key={p} type="button" onClick={() => setFromNumber(p)} className={[ "rounded-2xl border px-3 py-2 text-xs font-medium transition", p === amount ? "border-brand bg-bg-brand-soft text-text-primary" : "border-border-base bg-bg-panel-hard text-text-muted hover:bg-bg-brand-soft", ].join(" ")}>
            {formatWithCommas(p)} تومان
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Button type="button" onClick={() => setFromNumber(amount + 10000)} aria-label="افزایش مبلغ" variant="secondary" size="icon" icon={Plus} className="h-11 w-11 shrink-0 rounded-2xl border-border-base bg-bg-panel-hard text-text-primary hover:bg-bg-brand-soft" />

        <div className="relative flex-1">
          <input
            type="text"
            inputMode="numeric"
            value={amountText ? formatDigitsWithCommas(amountText) : ""}
            onChange={(e) => handleInput(e.target.value)}
            placeholder=""
            className="h-11 w-full rounded-2xl border border-border-base bg-bg-panel-hard pl-4 pr-24 text-left text-sm font-medium text-text-primary outline-none transition focus:border-brand"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-text-muted">
            مبلغ (تومان)
          </span>
        </div>

        <Button type="button" onClick={() => setFromNumber(Math.max(0, amount - 10000))} aria-label="کاهش مبلغ" variant="secondary" size="icon" icon={Minus} className="h-11 w-11 shrink-0 rounded-2xl border-border-base bg-bg-panel-hard text-text-primary hover:bg-bg-brand-soft" />
      </div>

      {/* آیکن‌های اعتماد - بالای دکمه */}
      <div className="flex items-center justify-center gap-5">
        <div className="flex flex-col items-center gap-0.5">
          <Image src="/banks/mellat-low.png" alt="بانک ملت" width={32} height={32} className="object-contain opacity-75" unoptimized />
          <span className="text-[9px] text-text-muted">بانک ملت</span>
        </div>
        <div className="h-6 w-px bg-border-base" />
        <div className="flex flex-col items-center gap-0.5">
          <Image src="/assets/enamad.webp" alt="اینماد" width={32} height={32} className="object-contain opacity-75" unoptimized />
          <span className="text-[9px] text-text-muted">اینماد</span>
        </div>
        <div className="h-6 w-px bg-border-base" />
        <div className="flex flex-col items-center gap-0.5">
          <Image src="/assets/shetab.jpg" alt="شاپرک" width={32} height={32} className="object-contain rounded opacity-75" unoptimized />
          <span className="text-[9px] text-text-muted">شاپرک</span>
        </div>
      </div>

      {error && (
        <p className="text-center text-xs text-danger">{error}</p>
      )}

      <Button onClick={handleSubmitClick} disabled={!amount || submitting} variant="primary" size="lg" hideIcon fullWidth className="rounded-2xl px-5 py-3 font-black">
        {submitting ? "در حال پردازش..." : "پرداخت آنلاین"}
      </Button>
    </div>
  );
}
