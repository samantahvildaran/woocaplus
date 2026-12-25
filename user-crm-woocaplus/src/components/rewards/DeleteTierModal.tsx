"use client";
import Button from "@/components/ui/Button";

import { Trash2, X } from "lucide-react";
import { Tier } from "@/app/(app)/rewards/new/page";
import { THEME_COLORS } from "@/constants/themeColors";

interface DeleteTierModalProps {
  tier: Tier;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteTierModal({ tier, onClose, onConfirm }: DeleteTierModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200"
      style={{ backgroundColor: THEME_COLORS.overlayBg }}
      role="dialog" aria-modal="true" onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2 px-6 py-4"
          style={{ background: `linear-gradient(to right, ${THEME_COLORS.danger}, #dc2626)` }}
          dir="rtl"
        >
          <Button onClick={onClose} type="button" variant="ghost" size="icon" hideIcon className="p-1">
            <X size={20} />
          </Button>
          <h2 className="text-lg font-bold text-white">حذف سطح</h2>
        </div>

        <div className="p-6" dir="rtl">
          <div className="mb-6 flex items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full"
              style={{ backgroundColor: `${THEME_COLORS.danger}15` }}
            >
              <Trash2 size={24} style={{ color: THEME_COLORS.danger }} />
            </div>
            <div>
              <p className="font-semibold text-text-primary">آیا از حذف این سطح اطمینان دارید؟</p>
              <p className="mt-1 text-sm text-text-secondary">{tier.name}</p>
            </div>
          </div>

          <div
            className="mb-6 rounded-xl border p-4"
            style={{
              borderColor: `${THEME_COLORS.warn}40`,
              backgroundColor: `${THEME_COLORS.warn}10`,
            }}
          >
            <p className="text-sm" style={{ color: THEME_COLORS.warn }}>
              این عملیات قابل بازگشت نیست. مشتریانی که این سطح را دارند تا همگام‌سازی بعدی «بدون سطح» نمایش داده می‌شوند.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button onClick={onConfirm} variant="danger" size="lg" hideIcon className="px-6 py-3">
              حذف سطح
            </Button>
            <Button onClick={onClose} variant="secondary" size="lg" hideIcon className="px-6 py-3">
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
