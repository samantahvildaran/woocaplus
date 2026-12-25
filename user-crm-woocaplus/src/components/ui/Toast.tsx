// components/ui/Toast.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import {
  getErrorPresentation,
  type AppErrorPayload,
  type ErrorPresentation,
} from "@/lib/woocaplus-api";

type ToastType = "success" | "error" | "warning" | "info";

interface ToastData {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  suggestedAction?: string;
  code?: string;
  requestId?: string;
  runId?: string;
  duration?: number;
}

type NewToast = Omit<ToastData, "id">;

let addToastFn: ((toast: NewToast) => void) | null = null;

function sanitizeToastMessage(type: ToastType, value?: string): string {
  const rawMessage = String(value || "").trim();
  if (!rawMessage) return "";

  const isNetworkError =
    /failed to fetch|fetch failed|networkerror|network request failed|econn|enotfound|socket/i.test(
      rawMessage,
    );
  const hasPersian = /[^\x00-\x7F]/.test(rawMessage);

  if (type === "error" && isNetworkError) {
    return "ارتباط با سرور برقرار نشد. اتصال اینترنت و دسترسی سرور را بررسی کنید.";
  }
  if (type === "error" && !hasPersian) {
    return "انجام درخواست با خطا مواجه شد. دوباره تلاش کنید.";
  }
  return rawMessage;
}

export function showToast(toast: NewToast) {
  if (!addToastFn) return;
  addToastFn({
    ...toast,
    message: sanitizeToastMessage(toast.type, toast.message),
  });
}

function showStructuredError(
  error: unknown,
  fallbackTitle = "انجام درخواست ممکن نشد",
) {
  const presentation = getErrorPresentation(error, fallbackTitle);
  showToast({
    type: presentation.severity === "warning" ? "warning" : "error",
    title: presentation.title,
    message: presentation.message,
    suggestedAction: presentation.suggestedAction,
    code: presentation.code,
    requestId: presentation.requestId,
    runId: presentation.runId,
    duration: presentation.severity === "critical" ? 10_000 : 7_000,
  });
}

export const toast = {
  success: (title: string, message?: string) =>
    showToast({ type: "success", title, message }),
  error: (title: string, message?: string) =>
    showToast({ type: "error", title, message, duration: 7_000 }),
  warning: (title: string, message?: string) =>
    showToast({ type: "warning", title, message, duration: 6_000 }),
  info: (title: string, message?: string) =>
    showToast({ type: "info", title, message }),
  danger: (title: string, message?: string) =>
    showToast({ type: "error", title, message, duration: 7_000 }),
  fromError: (error: unknown, fallbackTitle?: string) =>
    showStructuredError(error, fallbackTitle),
  appError: (error: AppErrorPayload, fallbackTitle?: string) =>
    showStructuredError(error, fallbackTitle),
  presentation: (error: ErrorPresentation) =>
    showToast({
      type: error.severity === "warning" ? "warning" : "error",
      title: error.title,
      message: error.message,
      suggestedAction: error.suggestedAction,
      code: error.code,
      requestId: error.requestId,
      runId: error.runId,
      duration: error.severity === "critical" ? 10_000 : 7_000,
    }),
};

const icons: Record<
  ToastType,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const colors: Record<ToastType, string> = {
  success:
    "border-emerald-500/30 bg-[#f3faf7] text-text-primary shadow-[0_16px_40px_-14px_rgba(16,185,129,0.4)] dark:bg-[#12201a]",
  error:
    "border-red-500/30 bg-[#fef5f5] text-text-primary shadow-[0_16px_40px_-14px_rgba(239,68,68,0.4)] dark:bg-[#221416]",
  warning:
    "border-amber-500/30 bg-[#fffaf0] text-text-primary shadow-[0_16px_40px_-14px_rgba(245,158,11,0.4)] dark:bg-[#221c12]",
  info: "border-sky-500/30 bg-[#f3f8ff] text-text-primary shadow-[0_16px_40px_-14px_rgba(59,130,246,0.4)] dark:bg-[#121a22]",
};

const accentBar: Record<ToastType, string> = {
  success: "bg-emerald-500",
  error: "bg-red-500",
  warning: "bg-amber-500",
  info: "bg-sky-500",
};

const iconWrap: Record<ToastType, string> = {
  success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  error: "bg-red-500/15 text-red-600 dark:text-red-400",
  warning: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  info: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const addToast = useCallback((item: NewToast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((previous) => [...previous, { ...item, id }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((previous) => previous.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    addToastFn = addToast;
    return () => {
      addToastFn = null;
    };
  }, [addToast]);

  useEffect(() => {
    const timers = toasts.map((item) =>
      setTimeout(() => removeToast(item.id), item.duration || 4_000),
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, removeToast]);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed top-4 right-4 z-[9999] flex w-[min(100vw-2rem,24rem)] flex-col gap-3 sm:top-6 sm:right-6"
      dir="rtl"
    >
      {toasts.map((item) => {
        const Icon = icons[item.type];
        return (
          <div
            key={item.id}
            className={`pointer-events-auto relative animate-slide-up overflow-hidden rounded-2xl border backdrop-blur-xl ${colors[item.type]}`}
          >
            <div
              className={`absolute inset-y-0 right-0 w-1 ${accentBar[item.type]}`}
              aria-hidden
            />
            <div className="flex items-start gap-3 p-4 pr-5">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconWrap[item.type]}`}
              >
                <Icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-text-primary">
                  {item.title}
                </p>
                {item.message && (
                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    {item.message}
                  </p>
                )}
                {item.suggestedAction && (
                  <p className="mt-2 text-xs leading-5 text-text-muted">
                    اقدام پیشنهادی: {item.suggestedAction}
                  </p>
                )}
              </div>
              <Button
                type="button"
                onClick={() => removeToast(item.id)}
                variant="ghost"
                size="icon"
                hideIcon
                aria-label="بستن"
                className="h-8 w-8 shrink-0 text-text-muted"
              >
                <X size={16} />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
