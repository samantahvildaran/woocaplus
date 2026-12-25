"use client";

import { Loader2 } from "lucide-react";

interface PromotionActivationSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  loading?: boolean;
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
  ariaLabel?: string;
}

export default function PromotionActivationSwitch({
  checked,
  onCheckedChange,
  disabled = false,
  loading = false,
  size = "md",
  showLabel = true,
  className = "",
  ariaLabel = "تغییر وضعیت اجرای پروموشن",
}: PromotionActivationSwitchProps) {
  const unavailable = disabled || loading;
  const isSmall = size === "sm";

  const trackSize = isSmall
    ? "h-6 w-11"
    : "h-7 w-[52px]";

  const thumbSize = isSmall
    ? "h-4 w-4"
    : "h-5 w-5";

  const enabledTranslate = isSmall
    ? "translate-x-5"
    : "translate-x-6";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={unavailable}
      onClick={() => {
        if (!unavailable) {
          onCheckedChange(!checked);
        }
      }}
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-1 py-1 outline-none transition focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {showLabel ? (
        <span
          className={`min-w-[46px] text-center text-xs font-bold transition-colors ${
            checked ? "text-success" : "text-danger"
          }`}
        >
          {checked ? "فعال" : "غیرفعال"}
        </span>
      ) : null}

      <span
        aria-hidden="true"
        className={`relative inline-flex shrink-0 rounded-full shadow-inner transition-colors duration-200 ${trackSize} ${
          checked ? "bg-success" : "bg-danger"
        }`}
      >
        <span
          className={`absolute left-1 top-1 rounded-full bg-white shadow-md transition-transform duration-200 ease-out ${thumbSize} ${
            checked ? enabledTranslate : "translate-x-0"
          }`}
        />
      </span>

      {loading ? (
        <Loader2
          aria-hidden="true"
          className="h-4 w-4 animate-spin text-brand"
        />
      ) : null}
    </button>
  );
}
