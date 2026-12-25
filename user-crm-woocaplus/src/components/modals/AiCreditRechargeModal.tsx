"use client";
import Button from "@/components/ui/Button";

import { Fragment, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { X, Sparkles, Wallet, AlertCircle } from "lucide-react";
import { normalizePersianError } from "@/lib/woocaplus-api";

interface AiCreditRechargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletBalance: number;
  currentAiCreditBalance: number;
  onRecharge: (amount: number) => Promise<void> | void;
}

const presetAmounts = [
  { value: 50000, label: "۵۰,۰۰۰" },
  { value: 100000, label: "۱۰۰,۰۰۰" },
  { value: 200000, label: "۲۰۰,۰۰۰" },
  { value: 500000, label: "۵۰۰,۰۰۰" },
];

export default function AiCreditRechargeModal({
  isOpen,
  onClose,
  walletBalance,
  currentAiCreditBalance,
  onRecharge,
}: AiCreditRechargeModalProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const formatNumber = (value: string) => {
    const num = value.replace(/\D/g, "");
    return num.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const parseNumber = (value: string) => parseInt(value.replace(/,/g, "")) || 0;

  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomAmount(formatNumber(e.target.value));
    setSelectedAmount(null);
    setError("");
  };

  const getFinalAmount = () =>
    selectedAmount ? selectedAmount : parseNumber(customAmount);

  const handleRecharge = async () => {
    const amount = getFinalAmount();
    if (amount < 10000) {
      setError("حداقل مبلغ شارژ ۱۰,۰۰۰ تومان است");
      return;
    }
    if (amount > walletBalance) {
      setError("موجودی کیف پول کافی نیست");
      return;
    }
    setLoading(true);
    try {
      await onRecharge(amount);
      onClose();
      setSelectedAmount(null);
      setCustomAmount("");
    } catch (err) {
      setError(normalizePersianError(err, "خطا در انجام عملیات"));
    } finally {
      setLoading(false);
    }
  };

  const finalAmount = getFinalAmount();
  const isInsufficientBalance = finalAmount > walletBalance;

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
        </Transition.Child>
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl border border-border-base bg-bg-panel p-6 shadow-2xl transition-all" dir="rtl">

                {/* هدر */}
                <div className="flex items-start gap-2">
                  <Button onClick={onClose} variant="ghost" size="icon" hideIcon className="p-1.5">
                    <X size={20} />
                  </Button>
                  <div>
                    <Dialog.Title className="flex items-center gap-2 text-[16px] font-bold text-text-primary">
                      <Sparkles size={18} className="text-sky-500" />
                      شارژ اعتبار هوش مصنوعی
                    </Dialog.Title>
                    <p className="mt-1 text-[12px] text-text-muted">
                      افزایش اعتبار هوش مصنوعی از موجودی کیف پول
                    </p>
                  </div>
                </div>
                <div className="my-4 h-px bg-linear-to-r from-sky-500/20 via-border-base to-transparent" />

                {/* موجودی‌ها */}
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div className="rounded-xl border border-border-base bg-bg-page p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet size={14} className="text-[var(--color-gold)]" />
                      <span className="text-[11px] text-text-muted">اعتبار کیف پول</span>
                    </div>
                    <span className="text-sm font-bold text-text-primary">
                      {walletBalance.toLocaleString("fa-IR")} تومان
                    </span>
                  </div>
                  <div className="rounded-xl border border-border-base bg-bg-page p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles size={14} className="text-sky-500" />
                      <span className="text-[11px] text-text-muted">اعتبار هوش مصنوعی</span>
                    </div>
                    <span className="text-sm font-bold text-text-primary">
                      {currentAiCreditBalance.toLocaleString("fa-IR")} تومان
                    </span>
                  </div>
                </div>

                {/* انتخاب مبلغ */}
                <div className="mb-4">
                  <label className="block text-[13px] font-medium text-text-primary mb-2">
                    انتخاب مبلغ
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {presetAmounts.map((preset) => (
                      <Button key={preset.value} onClick={() => { setSelectedAmount(preset.value); setCustomAmount(""); setError(""); }} className={`rounded-xl border p-3 text-right transition-all ${ selectedAmount === preset.value ? "border-sky-500 bg-sky-500/10 ring-1 ring-sky-500" : "border-border-base bg-bg-page hover:border-sky-500/40" }`} variant="secondary" hideIcon>
                        <span className="block text-[13px] font-bold text-text-primary">
                          {preset.label} تومان
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>

                {/* مبلغ دلخواه */}
                <div className="mb-5">
                  <label className="block text-[13px] font-medium text-text-primary mb-2">
                    یا مبلغ دلخواه (تومان)
                  </label>
                  <input
                    type="text"
                    value={customAmount}
                    onChange={handleCustomAmountChange}
                    placeholder="مثلاً ۱۵۰,۰۰۰"
                    className="w-full rounded-xl border border-border-base bg-bg-page p-3 text-text-primary outline-none transition-all focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                    dir="ltr"
                  />
                </div>

                {error && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/5 p-3 text-[12px] text-danger">
                    <AlertCircle size={14} />
                    <span>{error}</span>
                  </div>
                )}

                {isInsufficientBalance && finalAmount > 0 && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl border border-warn/30 bg-warn/5 p-3 text-[12px] text-warn">
                    <AlertCircle size={14} />
                    <span>موجودی کیف پول کافی نیست</span>
                  </div>
                )}

                {/* خلاصه - اعتبار بعد از شارژ */}
                {finalAmount > 0 && !isInsufficientBalance && (
                  <div className="mb-5 rounded-xl border border-border-base bg-bg-page p-3 space-y-2">
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-text-muted">مبلغ شارژ</span>
                      <span className="font-bold text-text-primary">{finalAmount.toLocaleString("fa-IR")} تومان</span>
                    </div>
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-text-muted">اعتبار هوش مصنوعی پس از شارژ</span>
                      <span className="font-bold text-success">
                        {(currentAiCreditBalance + finalAmount).toLocaleString("fa-IR")} تومان
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <Button onClick={handleRecharge} disabled={loading || finalAmount < 10000 || isInsufficientBalance} variant="primary" size="lg" hideIcon className="flex-1 py-3">
                    {loading ? "در حال پردازش..." : "تایید و شارژ"}
                  </Button>
                  <Button onClick={onClose} variant="secondary" size="lg" hideIcon className="flex-1 py-3">
                    انصراف
                  </Button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
