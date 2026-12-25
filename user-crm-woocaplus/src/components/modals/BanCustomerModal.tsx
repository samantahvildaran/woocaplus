// components/modals/BanCustomerModal.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useEffect } from "react";
import { AlertTriangle, X, Ban, Loader2 } from "lucide-react";
import type { CustomerRow } from "@/data/customers-list";

interface BanCustomerModalProps {
  isOpen: boolean;
  customer: CustomerRow | null;
  onClose: () => void;
}

export default function BanCustomerModal({
  isOpen,
  customer,
  onClose,
}: BanCustomerModalProps) {
  const [isBanning, setIsBanning] = useState(false);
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

  const handleBanCustomer = async () => {
    setIsBanning(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsBanning(false);
    alert("مشتری با موفقیت غیرفعال شد");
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
        className={`relative w-full max-w-md rounded-2xl border border-border-base bg-bg-panel shadow-2xl transition-all duration-200 ${
          isAnimating ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border-base px-6 py-4" dir="rtl">
          <Button onClick={handleClose} disabled={isBanning} variant="ghost" hideIcon className="p-2" size="icon">
            <X size={20} />
          </Button>
          <AlertTriangle size={20} className="text-warn" />
          <h3 className="text-[16px] font-semibold text-text-primary">
            تأیید غیرفعال‌سازی
          </h3>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3">
            <div className="text-[13px] text-warn">
              آیا از غیرفعال‌سازی مشتری زیر مطمئن هستید؟
            </div>
            <div className="mt-2 text-[15px] font-semibold text-text-primary">
              {customer.fullName}
            </div>
            <div className="mt-1 text-[12px] text-text-muted">
              کد عضویت: {customer.code}
            </div>
          </div>

          <div className="rounded-xl border border-border-base bg-bg-header-alt px-4 py-3">
            <div className="space-y-2 text-[13px] text-text-secondary">
              <p>• دسترسی مشتری به حساب کاربری محدود خواهد شد</p>
              <p>• امتیازات و اطلاعات مشتری حفظ می‌شود</p>
              <p>• امکان فعال‌سازی مجدد وجود دارد</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border-base px-6 py-4">
          <Button onClick={handleBanCustomer} disabled={isBanning} variant="danger" size="lg" hideIcon className="inline-flex items-center gap-2 px-5 py-2.5">
            {isBanning ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                در حال پردازش...
              </>
            ) : (
              <>
                <Ban size={16} />
                بله، غیرفعال شود
              </>
            )}
          </Button>
          <Button onClick={handleClose} disabled={isBanning} variant="secondary" size="lg" hideIcon className="px-5 py-2.5">
            انصراف
          </Button>
        </div>
      </div>
    </div>
  );
}
