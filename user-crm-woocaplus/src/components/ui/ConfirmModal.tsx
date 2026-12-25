"use client";

import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import Button from "@/components/ui/Button";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  warning?: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  confirmDisabled?: boolean;
  closeDisabled?: boolean;
  tone?: "danger" | "primary" | "pending";
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export default function ConfirmModal({
  open,
  title,
  description,
  warning,
  confirmText = "تأیید",
  cancelText = "انصراف",
  loading = false,
  confirmDisabled = false,
  closeDisabled = false,
  tone = "danger",
  children,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  if (!open) return null;

  const headerClass =
    tone === "danger"
      ? "bg-danger/90"
      : tone === "pending"
        ? "bg-amber-500"
        : "bg-brand";

  const modalBusy = loading || closeDisabled;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={modalBusy ? undefined : onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-2xl"
        dir="rtl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`px-6 py-4 ${headerClass}`}>
          <h3 className="text-base font-bold text-white">{title}</h3>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm leading-7 text-text-secondary">{description}</p>

          {warning ? (
            <div className="flex gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm leading-7 text-amber-700 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{warning}</span>
            </div>
          ) : null}

          {children}

          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant={tone === "pending" ? "pending" : tone}
              size="lg"
              hideIcon
              fullWidth
              loading={loading}
              disabled={loading || confirmDisabled}
              onClick={onConfirm}
            >
              {loading ? "در حال انجام..." : confirmText}
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              hideIcon
              fullWidth
              disabled={modalBusy}
              onClick={onClose}
            >
              {cancelText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
