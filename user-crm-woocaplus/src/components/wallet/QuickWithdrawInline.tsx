"use client";
import Button from "@/components/ui/Button";

import { useState } from "react";
import { Minus, PlusIcon } from "lucide-react";

const presets = [150000, 80000, 50000];

const toEnDigits = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => "0123456789"["۰۱۲۳۴۵۶۷۸۹".indexOf(d)])
    .replace(/[٠-٩]/g, (d) => "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(d)]);

const onlyDigits = (s: string) => toEnDigits(s).replace(/[^\d]/g, "");

const fa = (n: number | string) => Number(n || 0).toLocaleString("fa-IR");

const formatDigitsWithCommas = (digits: string) =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

type BankCard = {
  id: string;
  bank: string;
  cardNumber: string;
  accountNumber: string;
  sheba: string;
};

export function QuickWithdrawInline({
  balance,
  selectedCard,
  onSubmit,
}: {
  balance: number;
  selectedCard: BankCard | null;
  onSubmit?: (amount: number, cardId: string) => void | Promise<void>;
}) {
  const [amount, setAmount] = useState(0);
  const [amountText, setAmountText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const setFromNumber = (n: number) => {
    const v = Math.max(0, Math.min(balance, Math.floor(n)));
    setAmount(v);
    setAmountText(String(v));
  };

  const handleInput = (v: string) => {
    const raw = onlyDigits(v);
    const num = raw ? parseInt(raw, 10) : 0;
    const clamped = Math.min(balance, num);
    setAmount(clamped);
    setAmountText(raw);
  };

  const handleSubmitClick = async () => {
    if (!amount || !selectedCard || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      if (onSubmit) await onSubmit(amount, selectedCard.id);
      setAmount(0);
      setAmountText("");
    } catch (e: any) {
      setError(e?.message || "خطا در برداشت");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {selectedCard && (
        <div className="rounded-xl border border-border-base bg-bg-panel p-3">
          <div className="mb-2 text-xs font-semibold text-text-secondary">
            اطلاعات کارت انتخاب شده
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-text-muted">شماره حساب</span>
              <span className="font-medium text-sm text-text-primary">
                {selectedCard.accountNumber ? fa(selectedCard.accountNumber) : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">شماره شبا</span>
              <span className="text-sm font-medium text-text-primary">
                {selectedCard.sheba || "—"}
              </span>
            </div>
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-3 text-sm font-semibold text-text-primary">
          برداشت به حساب
          <span className="mr-2 text-xs font-normal text-text-muted">
            بانک {selectedCard?.bank || "---"}
          </span>
        </h3>

        <div className="mb-3 grid grid-cols-3 gap-2 text-xs">
          {presets.map((p) => (
            <button key={p} type="button" onClick={() => setFromNumber(p)} disabled={p > balance} className={[ "rounded-2xl border px-3 py-2 font-medium transition", p === amount ? "border-danger bg-danger/10 text-danger" : p > balance ? "cursor-not-allowed border-border-base bg-bg-panel-hard text-text-muted opacity-50" : "border-border-base bg-bg-panel-hard text-text-muted hover:bg-bg-brand-soft", ].join(" ")}>
              {fa(p)} تومان
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" onClick={() => setFromNumber(amount + 10000)} aria-label="افزایش مبلغ" variant="secondary" size="icon" icon={PlusIcon} className="h-11 w-11 shrink-0 rounded-2xl border-border-base bg-bg-panel-hard text-text-primary hover:bg-bg-brand-soft" />

          <div className="relative flex-1">
            <input
              type="text"
              inputMode="numeric"
              value={amountText ? formatDigitsWithCommas(amountText) : ""}
              onChange={(e) => handleInput(e.target.value)}
              placeholder=""
              className="h-11 w-full rounded-2xl border border-border-base bg-bg-panel-hard pl-4 pr-24 text-left text-sm font-medium text-text-primary outline-none focus:border-danger"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-text-muted">
              مبلغ (تومان)
            </span>
          </div>

          <Button type="button" onClick={() => setFromNumber(Math.max(0, amount - 10000))} aria-label="کاهش مبلغ" variant="secondary" size="icon" icon={Minus} className="h-11 w-11 shrink-0 rounded-2xl border-border-base bg-bg-panel-hard text-text-primary hover:bg-bg-brand-soft" />
        </div>
      </div>

      {error && (
        <p className="text-center text-xs text-danger">{error}</p>
      )}

      <Button onClick={handleSubmitClick} disabled={!amount || amount > balance || !selectedCard || submitting} variant="danger" size="lg" hideIcon fullWidth className="rounded-2xl px-5 py-3 font-black">
        {submitting ? "در حال پردازش..." : "برداشت از حساب"}
      </Button>
    </div>
  );
}
