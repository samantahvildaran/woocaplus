// components/modals/DeletePromotionModal.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useEffect } from "react";
import { AlertTriangle, X, Trash2, Loader2 } from "lucide-react";
import type { Promotion } from "@/data/promotions";

const toFa = (n: number) => n.toLocaleString("fa-IR");

interface DeletePromotionModalProps {
  isOpen: boolean;
  promotion: Promotion | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeletePromotionModal({
  isOpen,
  promotion,
  onClose,
  onConfirm,
}: DeletePromotionModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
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

  const handleConfirm = async () => {
    setIsDeleting(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsDeleting(false);
    onConfirm();
    handleClose();
  };

  if (!isOpen || !promotion) return null;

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
          <Button onClick={handleClose} disabled={isDeleting} variant="ghost" hideIcon className="p-2" size="icon">
            <X size={20} />
          </Button>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10">
            <AlertTriangle size={20} className="text-danger" />
          </div>
          <h3 className="text-[16px] font-semibold text-text-primary">
            تأیید حذف پروموشن
          </h3>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3">
            <div className="text-[13px] text-danger">
              آیا از حذف این پروموشن اطمینان دارید؟
            </div>
            <div className="mt-2 text-[15px] font-semibold text-text-primary">
              {promotion.name}
            </div>
            <div className="mt-1 text-[12px] text-text-muted">
              شناسه: {promotion.id}
            </div>
          </div>

          <div className="rounded-xl border border-border-base bg-bg-header-alt px-4 py-3">
            <div className="space-y-2 text-[13px] text-text-secondary">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 text-danger">•</span>
                <span>این عملیات غیرقابل بازگشت است</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 text-danger">•</span>
                <span>تمام اطلاعات مرتبط با این پروموشن حذف خواهد شد</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 text-info">•</span>
                <span>
                  {toFa(promotion.usageCount)} استفاده ثبت شده از این پروموشن
                  حفظ می‌شود
                </span>
              </div>
            </div>
          </div>

          {promotion.status === "active" && (
            <div className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3">
              <div className="flex items-start gap-2 text-[13px] text-warn">
                <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                <span>
                  این پروموشن در حال حاضر فعال است و حذف آن ممکن است بر تجربه
                  کاربران تأثیر بگذارد.
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border-base px-6 py-4">
          <Button onClick={handleConfirm} disabled={isDeleting} variant="danger" size="lg" hideIcon className="inline-flex items-center gap-2 px-5 py-2.5">
            {isDeleting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                در حال حذف...
              </>
            ) : (
              <>
                <Trash2 size={16} />
                بله، حذف شود
              </>
            )}
          </Button>
          <Button onClick={handleClose} disabled={isDeleting} variant="secondary" size="lg" hideIcon className="px-5 py-2.5">
            انصراف
          </Button>
        </div>
      </div>
    </div>
  );
}
