// components/modals/SmsModal.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useEffect } from "react";
import { MessageSquare, X, Send, Loader2 } from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import type { CustomerRow } from "@/data/customers-list";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const senderNumberOptions: DropdownOption[] = [
  { value: "10001000", label: "۱۰۰۰۱۰۰۰" },
  { value: "20002000", label: "۲۰۰۰۲۰۰۰" },
  { value: "30003000", label: "۳۰۰۰۳۰۰۰" },
  { value: "40004000", label: "۴۰۰۰۴۰۰۰" },
];

interface SmsModalProps {
  isOpen: boolean;
  customer: CustomerRow | null;
  onClose: () => void;
}

export default function SmsModal({ isOpen, customer, onClose }: SmsModalProps) {
  const [senderNumber, setSenderNumber] = useState("10001000");
  const [smsText, setSmsText] = useState("");
  const [receiverNumber, setReceiverNumber] = useState(customer?.mobile || "");
  const [isSending, setIsSending] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsAnimating(true);
    }
  }, [isOpen]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(() => {
      onClose();
    }, 200);
  };

  const handleSendSms = async () => {
    if (!receiverNumber || !smsText.trim()) {
      alert("لطفاً شماره گیرنده و متن پیامک را وارد کنید");
      return;
    }

    setIsSending(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSending(false);
    alert("پیامک با موفقیت ارسال شد");
    handleClose();
  };

  if (!isOpen || !customer) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity duration-200 ${
        isAnimating ? "opacity-100" : "opacity-0"
      }`}
      onClick={handleClose}
    >
      <div
        className={`relative w-full max-w-lg rounded-2xl border border-border-base bg-bg-panel shadow-2xl transition-all duration-200 ${
          isAnimating ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border-base px-6 py-4" dir="rtl">
          <Button onClick={handleClose} variant="ghost" hideIcon className="p-2" size="icon">
            <X size={20} />
          </Button>
          <MessageSquare size={20} className="text-brand" />
          <h3 className="text-[16px] font-semibold text-text-primary">
            ارسال پیامک
          </h3>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-border-base bg-bg-header-alt px-4 py-3">
            <div className="text-[12px] text-text-muted">مشتری</div>
            <div className="text-[14px] font-medium text-text-primary">
              {customer.fullName}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[13px] font-medium text-text-secondary">
              شماره ارسال کننده
            </label>
            <CustomDropdown
              options={senderNumberOptions}
              value={senderNumber}
              onChange={(val) => setSenderNumber(val)}
              placeholder="انتخاب شماره"
            />
          </div>

          <div>
            <label className="mb-2 block text-[13px] font-medium text-text-secondary">
              شماره گیرنده
            </label>
            <input
              dir="ltr"
              type="text"
              value={receiverNumber}
              onChange={(e) => setReceiverNumber(e.target.value)}
              placeholder="09123456789"
              className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-[14px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div>
            <label className="mb-2 block text-[13px] font-medium text-text-secondary">
              متن پیامک
            </label>
            <textarea
              dir="rtl"
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              placeholder="متن پیامک خود را وارد کنید..."
              rows={5}
              className="w-full resize-none rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-[14px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
            <div className="mt-2 text-left text-[12px] text-text-muted">
              {toFa(smsText.length)} کاراکتر
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border-base px-6 py-4">
          <Button onClick={handleSendSms} disabled={isSending} variant="primary" size="lg" hideIcon className="inline-flex items-center gap-2 px-5 py-2.5">
            {isSending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                در حال ارسال...
              </>
            ) : (
              <>
                <Send size={16} />
                ارسال پیامک
              </>
            )}
          </Button>
          <Button onClick={handleClose} disabled={isSending} variant="secondary" size="lg" hideIcon className="px-5 py-2.5">
            انصراف
          </Button>
        </div>
      </div>
    </div>
  );
}
