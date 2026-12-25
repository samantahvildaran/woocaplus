"use client";
import Button from "@/components/ui/Button";

import { Fragment, useState, useEffect } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { X, CreditCard, Loader2, Save } from "lucide-react";
import InputField from "@/components/ui/InputField";
import FieldValidation from "@/components/ui/FieldValidation";
import { auth } from "@/lib/auth";
import type { BankCard } from "@/app/(app)/wallet/page";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

interface Props {
  card: BankCard | null;
  onClose: () => void;
  onUpdated: (card: BankCard) => void;
}

export default function EditBankCardModal({ card, onClose, onUpdated }: Props) {
  const [accountNumber, setAccountNumber] = useState("");
  const [sheba, setSheba] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!card) return;
    setAccountNumber(card.accountNumber || "");
    setSheba((card.sheba || "").replace(/^IR/i, ""));
    setError("");
  }, [card]);

  const handleSubmit = async () => {
    if (!card || submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API}/wallet/cards/${card.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accountNumber: accountNumber || undefined,
          sheba: sheba ? `IR${sheba}` : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message || "به‌روزرسانی کارت ناموفق بود");
        return;
      }

      onUpdated(data);
    } catch {
      setError("خطا در ارتباط با سرویس");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Transition appear show={!!card} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100"
          leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100"
              leave="ease-in duration-150" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel
                className="w-full max-w-md rounded-2xl border border-border-base bg-bg-panel p-6 shadow-2xl"
                dir="rtl"
              >
                <div className="flex items-center gap-2">
                  <Button onClick={onClose} variant="ghost" size="icon" hideIcon className="p-1.5">
                    <X size={18} />
                  </Button>
                  <Dialog.Title className="flex items-center gap-2 text-[16px] font-bold text-text-primary">
                    <CreditCard size={18} className="text-brand" />
                    ویرایش کارت بانکی
                  </Dialog.Title>
                </div>

                <div className="my-4 h-px bg-linear-to-r from-brand/20 via-border-base to-transparent" />

                <div className="space-y-4">
                  <InputField
                    label="شماره حساب (اختیاری)"
                    dir="ltr"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                    placeholder="شماره حساب"
                  />

                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-text-primary">
                      شماره شبا{" "}
                      <span className="text-text-muted font-normal text-[12px]">(بدون IR — اختیاری)</span>
                    </label>
                    <div
                      dir="ltr"
                      className="flex items-center overflow-hidden rounded-2xl border border-border-base bg-bg-panel transition-all hover:border-brand/40 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10"
                    >
                      <span className="pl-4 text-[13px] font-bold text-text-muted shrink-0">IR</span>
                      <input
                        type="text"
                        dir="ltr"
                        value={sheba}
                        onChange={(e) => setSheba(e.target.value.replace(/\D/g, "").slice(0, 24))}
                        placeholder="XXXXXXXXXXXXXXXXXXXXXXXX"
                        className="h-11 w-full bg-transparent px-3 text-[14px] text-text-primary outline-none placeholder:text-text-subtle"
                      />
                    </div>
                  </div>

                  <FieldValidation message={error} show={!!error} type="error" />

                  <div className="flex gap-3 pt-1">
                    <Button onClick={handleSubmit} disabled={submitting} variant="primary" hideIcon className="flex flex-1 items-center justify-center gap-2 py-2.5">
                      {submitting ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          در حال ذخیره...
                        </>
                      ) : (
                        <>
                          <Save size={15} />
                          ذخیره تغییرات
                        </>
                      )}
                    </Button>
                    <Button onClick={onClose} disabled={submitting} variant="secondary" hideIcon className="flex-1 py-2.5">
                      انصراف
                    </Button>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
