// src/components/flash-offers/ToggleStatusModal.tsx
"use client";

import Button from "@/components/ui/Button";
import { X, Power, PowerOff, AlertCircle } from "lucide-react";
import { type FlashOffer, type OfferStatus } from "@/data/flashOffers";

interface ToggleStatusModalProps {
  offer: FlashOffer;
  currentStatus: OfferStatus;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ToggleStatusModal({
  offer,
  currentStatus,
  onClose,
  onConfirm,
}: ToggleStatusModalProps) {
  const isActivating = currentStatus === "pending";
  const actionText = isActivating ? "فعال" : "غیرفعال";

  const getActionStyles = () => {
    if (isActivating) {
      return {
        bgGradient: "from-success to-success/80",
        iconBg: "bg-success/10",
        iconColor: "text-success",
        buttonBg: "bg-success",
        buttonShadow: "shadow-success/25",
        buttonHover: "hover:bg-success/90",
      };
    } else {
      return {
        bgGradient: "from-warn to-warn/80",
        iconBg: "bg-warn/10",
        iconColor: "text-warn",
        buttonBg: "bg-warn",
        buttonShadow: "shadow-warn/25",
        buttonHover: "hover:bg-warn/90",
      };
    }
  };

  const actionStyles = getActionStyles();
  const actionIcon = isActivating ? (
    <Power size={24} />
  ) : (
    <PowerOff size={24} />
  );

  const getStatusInfo = () => {
    switch (currentStatus) {
      case "active":
        return {
          title: "غیرفعال کردن آفر",
          message: "آفر فعال از لیست آفرهای در حال اجرا خارج خواهد شد.",
          warning: "کاربران دیگر این آفر را در سیستم مشاهده نخواهند کرد.",
        };
      case "pending":
        return {
          title: "فعال کردن آفر",
          message: "آفر برای کاربران قابل مشاهده شده و ارسال خواهد شد.",
          warning: "این آفر بلافاصله در سیستم نمایش داده می‌شود.",
        };
      case "expired":
        return {
          title: "تغییر وضعیت آفر",
          message: "آفر منقضی شده قابل فعال‌سازی نیست.",
          warning: "برای ایجاد آفر جدید، از فرم بالا استفاده کنید.",
        };
    }
  };

  const statusInfo = getStatusInfo();

  if (currentStatus === "expired") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-bg p-4 backdrop-blur-sm animate-in fade-in duration-200"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-2xl animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 bg-bg-panel-hard px-6 py-4 border-b border-border-base" dir="rtl">
            <Button onClick={onClose} variant="ghost" size="icon" hideIcon className="p-1">
              <X size={20} />
            </Button>
            <h2 className="text-lg font-bold text-text-primary">
              {statusInfo.title}
            </h2>
          </div>

          <div className="p-6" dir="rtl">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-text-muted/10">
                <Power size={24} className="text-text-muted" />
              </div>

              <div>
                <p className="font-semibold text-text-primary">
                  {offer.productName}
                </p>
                <p className="mt-1 text-sm text-text-secondary">
                  مدت: {offer.duration} ساعت
                </p>
              </div>
            </div>

            <div className="mb-6 rounded-xl border border-text-muted/20 bg-text-muted/5 p-4">
              <div className="flex items-start gap-2">
                <AlertCircle size={18} className="mt-0.5 text-text-muted" />
                <p className="text-sm text-text-secondary">
                  این آفر منقضی شده و قابل فعال‌سازی نیست.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Button onClick={onClose} variant="secondary" size="lg" hideIcon className="px-6 py-3">
                متوجه شدم
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-bg p-4 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center gap-2 bg-gradient-to-r ${actionStyles.bgGradient} px-6 py-4`}
          dir="rtl"
        >
          <Button onClick={onClose} variant="ghost" size="icon" hideIcon className="p-1">
            <X size={20} />
          </Button>
          <h2 className="text-lg font-bold text-white">{statusInfo.title}</h2>
        </div>

        <div className="p-6" dir="rtl">
          <div className="mb-6 flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full ${actionStyles.iconBg}`}
            >
              <div className={actionStyles.iconColor}>{actionIcon}</div>
            </div>

            <div>
              <p className="font-semibold text-text-primary">
                {offer.productName}
              </p>
              <p className="mt-1 text-sm text-text-secondary">
                مدت: {offer.duration} ساعت | تخفیف:{" "}
                {Math.round(
                  ((offer.originalPrice - offer.discountPrice) /
                    offer.originalPrice) *
                    100
                )}
                %
              </p>
            </div>
          </div>

          <div className="mb-4 space-y-3">
            <p className="text-sm text-text-primary">{statusInfo.message}</p>
            <div className="flex items-start gap-2">
              <div className={`mt-0.5 ${actionStyles.iconColor}`}>
                {isActivating ? <Power size={16} /> : <PowerOff size={16} />}
              </div>
              <p className="text-sm text-text-secondary">
                وضعیت جدید:{" "}
                <span className={`font-bold ${actionStyles.iconColor}`}>
                  {isActivating ? "فعال" : "در انتظار"}
                </span>
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-border-base bg-bg-page p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-text-muted">گیرندگان:</span>
              <span className="text-xs font-medium text-text-primary">
                {offer.recipients.length} گروه
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">تعداد ارسال:</span>
              <span className="text-xs font-medium text-text-primary">
                {offer.sentCount.toLocaleString("fa-IR")}
              </span>
            </div>
          </div>

          {isActivating && (
            <div className="mb-6 rounded-xl border border-warn/20 bg-warn/5 p-4">
              <div className="flex items-start gap-2">
                <AlertCircle size={18} className="mt-0.5 text-warn" />
                <div>
                  <p className="text-sm font-medium text-warn">توجه:</p>
                  <p className="mt-1 text-sm text-warn">
                    با فعال کردن این آفر، آمار ارسال و کلیک آن ریست خواهد شد.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <Button onClick={onConfirm} className={`rounded-xl ${actionStyles.buttonBg} px-6 py-3 text-sm font-bold text-white shadow-lg ${actionStyles.buttonShadow} transition-all ${actionStyles.buttonHover} active:scale-[0.98]`} variant="secondary" hideIcon>
              {actionText} کردن آفر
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
