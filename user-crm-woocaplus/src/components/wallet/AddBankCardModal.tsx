"use client";
import Button from "@/components/ui/Button";

import { Fragment, useState, useEffect } from "react";
import { Dialog, Transition } from "@headlessui/react";
import Image from "next/image";
import { X, CreditCard, CheckCircle2, Loader2, Save } from "lucide-react";
import InputField from "@/components/ui/InputField";
import FieldValidation from "@/components/ui/FieldValidation";
import { getProfile } from "@/lib/auth-api";
import { auth } from "@/lib/auth";
import type { BankCard } from "@/app/(app)/wallet/page";
import { BANK_LOGOS } from "@/app/(app)/wallet/page";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

// پیش‌شماره کارت‌های بانکی
const CARD_PREFIXES: { prefix: string; bankKey: string; bankName: string }[] = [
  { prefix: "627412", bankKey: "eghtesad_novin", bankName: "اقتصاد نوین" },
  { prefix: "207177", bankKey: "tosee_saderat", bankName: "توسعه صادرات ایران" },
  { prefix: "627481", bankKey: "ansar", bankName: "انصار (سپه)" },
  { prefix: "502229", bankKey: "pasargad", bankName: "پاسارگاد" },
  { prefix: "505785", bankKey: "iranzamin", bankName: "ایران زمین" },
  { prefix: "502806", bankKey: "shahr", bankName: "شهر" },
  { prefix: "622106", bankKey: "parsian", bankName: "پارسیان" },
  { prefix: "502908", bankKey: "tosee_taavon", bankName: "توسعه تعاون" },
  { prefix: "639194", bankKey: "parsian", bankName: "پارسیان" },
  { prefix: "502910", bankKey: "karafarin", bankName: "کارآفرین" },
  { prefix: "627884", bankKey: "parsian", bankName: "پارسیان" },
  { prefix: "502938", bankKey: "day", bankName: "دی" },
  { prefix: "639347", bankKey: "pasargad", bankName: "پاسارگاد" },
  { prefix: "505416", bankKey: "gardeshgari", bankName: "گردشگری" },
  { prefix: "636214", bankKey: "ayandeh", bankName: "آینده" },
  { prefix: "505801", bankKey: "kosar", bankName: "موسسه کوثر (سپه)" },
  { prefix: "627353", bankKey: "tejarat", bankName: "تجارت" },
  { prefix: "589210", bankKey: "sepah", bankName: "سپه" },
  { prefix: "627648", bankKey: "tosee_saderat", bankName: "توسعه صادرات ایران" },
  { prefix: "589463", bankKey: "refah", bankName: "رفاه کارگران" },
  { prefix: "603769", bankKey: "saderat", bankName: "صادرات ایران" },
  { prefix: "636949", bankKey: "hekmat", bankName: "حکمت ایرانیان (سپه)" },
  { prefix: "603770", bankKey: "keshavarzi", bankName: "کشاورزی" },
  { prefix: "603799", bankKey: "meli", bankName: "ملی ایران" },
  { prefix: "606373", bankKey: "mehr", bankName: "قرض‌الحسنه مهر ایران" },
  { prefix: "610433", bankKey: "mellat", bankName: "ملت" },
  { prefix: "621986", bankKey: "saman", bankName: "سامان" },
  { prefix: "639607", bankKey: "sarmaye", bankName: "سرمایه" },
  { prefix: "639346", bankKey: "sina", bankName: "سینا" },
  { prefix: "627961", bankKey: "sanat_madan", bankName: "صنعت و معدن" },
  { prefix: "628023", bankKey: "maskan", bankName: "مسکن" },
  { prefix: "628157", bankKey: "tosee_etebari", bankName: "موسسه توسعه" },
  { prefix: "636795", bankKey: "markazi", bankName: "مرکزی" },
  { prefix: "639370", bankKey: "mehr_eghtesad", bankName: "مهر اقتصاد (سپه)" },
  { prefix: "627760", bankKey: "post", bankName: "پست ایران" },
  { prefix: "639599", bankKey: "ghavamin", bankName: "قوامین (سپه)" },
  { prefix: "627488", bankKey: "karafarin", bankName: "کارآفرین" },
  { prefix: "639217", bankKey: "keshavarzi", bankName: "کشاورزی" },
  { prefix: "991975", bankKey: "mellat", bankName: "ملت" },
];

const UNIQUE_PREFIXES = Array.from(
  new Map(CARD_PREFIXES.map((p) => [p.prefix, p])).values()
);

function detectBank(cardNum: string): { bankKey: string; bankName: string } | null {
  const digits = cardNum.replace(/[-\s]/g, "");
  if (digits.length < 6) return null;
  const found = UNIQUE_PREFIXES.find((p) => digits.startsWith(p.prefix));
  return found ? { bankKey: found.bankKey, bankName: found.bankName } : null;
}

const formatCard = (v: string) =>
  v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (card: BankCard) => void;
}

export default function AddBankCardModal({ isOpen, onClose, onAdd }: Props) {
  const [bankKey, setBankKey] = useState("");
  const [bankName, setBankName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [sheba, setSheba] = useState("");
  const [mobile, setMobile] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    setBankKey(""); setBankName(""); setCardNumber(""); setAccountNumber("");
    setSheba(""); setMobile(""); setNationalId("");
    setErrors({}); setSubmitError(""); setSubmitting(false);

    getProfile()
      .then((profile) => {
        if (profile?.mobile) setMobile(profile.mobile);
        if (profile?.nationalId) setNationalId(profile.nationalId);
      })
      .catch(() => {});
  }, [isOpen]);

  const handleCardChange = (val: string) => {
    const formatted = formatCard(val);
    setCardNumber(formatted);
    const detected = detectBank(formatted);
    if (detected) {
      setBankKey(detected.bankKey);
      setBankName(detected.bankName);
    } else {
      setBankKey("");
      setBankName("");
    }
    setErrors((e) => ({ ...e, cardNumber: "" }));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (cardNumber.replace(/\D/g, "").length !== 16) e.cardNumber = "شماره کارت باید ۱۶ رقم باشد";
    if (!mobile.match(/^09\d{9}$/)) e.mobile = "شماره موبایل معتبر نیست";
    if (!nationalId.match(/^\d{10}$/)) e.nationalId = "کد ملی باید ۱۰ رقم باشد";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || submitting) return;

    setSubmitting(true);
    setSubmitError("");

    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API}/wallet/cards`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bankKey,
          bank: bankName,
          cardNumber: cardNumber.replace(/\D/g, ""),
          accountNumber: accountNumber || undefined,
          sheba: sheba ? `IR${sheba}` : undefined,
          mobile,
          nationalId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data?.message || "ثبت کارت ناموفق بود");
        return;
      }

      onAdd(data);
    } catch {
      setSubmitError("خطا در ارتباط با سرویس");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setBankKey(""); setBankName(""); setCardNumber(""); setAccountNumber("");
    setSheba(""); setMobile(""); setNationalId("");
    setErrors({}); setSubmitError(""); setSubmitting(false);
  };

  const handleClose = () => { reset(); onClose(); };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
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
                {/* Header */}
                <div className="flex items-start gap-2">
                  <Button onClick={handleClose} variant="ghost" size="icon" hideIcon className="p-1.5">
                    <X size={18} />
                  </Button>
                  <div>
                    <Dialog.Title className="flex items-center gap-2 text-[16px] font-bold text-text-primary">
                      <CreditCard size={18} className="text-brand" />
                      افزودن کارت بانکی
                    </Dialog.Title>
                    <p className="mt-1 text-[12px] text-text-muted">
                      پس از بررسی توسط پشتیبانی، کارت شما تأیید خواهد شد
                    </p>
                  </div>
                </div>

                <div className="my-4 h-px bg-linear-to-r from-brand/20 via-border-base to-transparent" />

                <div className="space-y-4">
                  {/* شماره کارت */}
                  <InputField
                    label="شماره کارت"
                    dir="ltr"
                    value={cardNumber}
                    onChange={(e) => handleCardChange(e.target.value)}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    error={errors.cardNumber}
                  />

                  {/* بانک (فقط تشخیص خودکار از روی شماره کارت) */}
                  {bankKey && (
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-text-primary">بانک</label>
                      <div className="flex items-center gap-3 rounded-xl border border-success/40 bg-success/5 px-3 py-2.5">
                        {BANK_LOGOS[bankKey] ? (
                          <Image
                            src={BANK_LOGOS[bankKey]}
                            alt={bankName}
                            width={24}
                            height={24}
                            className="shrink-0 object-contain"
                            unoptimized
                          />
                        ) : (
                          <CheckCircle2 size={16} className="text-success shrink-0" />
                        )}
                        <span className="flex-1 text-[13px] font-semibold text-text-primary">{bankName}</span>
                      </div>
                    </div>
                  )}

                  {/* موبایل و کد ملی */}
                  <div className="grid grid-cols-2 gap-3">
                    <InputField
                      label="شماره موبایل"
                      dir="ltr"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 11))}
                      placeholder="09XXXXXXXXX"
                      error={errors.mobile}
                      isValidated={!!mobile && !errors.mobile && mobile.match(/^09\d{9}$/) !== null}
                    />
                    <InputField
                      label="کد ملی"
                      dir="ltr"
                      value={nationalId}
                      onChange={(e) => {
                        setNationalId(e.target.value.replace(/\D/g, "").slice(0, 10));
                      }}
                      placeholder="XXXXXXXXXX"
                      error={errors.nationalId}
                      isValidated={!!nationalId && !errors.nationalId && nationalId.length === 10}
                    />
                  </div>

                  {/* شماره حساب و شبا (اختیاری) */}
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

                  <FieldValidation message={submitError} show={!!submitError} type="error" />

                  {/* دکمه‌ها */}
                  <div className="flex gap-3 pt-1">
                    <Button onClick={handleSubmit} disabled={submitting} variant="primary" hideIcon className="flex flex-1 items-center justify-center gap-2 py-2.5">
                      {submitting ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          در حال ثبت...
                        </>
                      ) : (
                        <>
                          <Save size={15} />
                          افزودن کارت
                        </>
                      )}
                    </Button>
                    <Button onClick={handleClose} disabled={submitting} variant="secondary" hideIcon className="flex-1 py-2.5">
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
