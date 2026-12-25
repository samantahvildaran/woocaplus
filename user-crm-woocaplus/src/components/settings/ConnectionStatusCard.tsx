"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Download,
  Globe,
  Info,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  disconnectSiteConnection,
  getErrorPresentation,
  woocaplusApi,
  type ConnectionState,
  type ErrorPresentation,
} from "@/lib/woocaplus-api";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { exportLoyaltyBackupToExcel } from "@/utils/export-excel";

interface ConnectionStatusCardProps {
  siteUrl: string;
  isConnected: boolean;
  state: ConnectionState;
  message?: string;
  connectionError?: ErrorPresentation;
  onDisconnected?: () => void;
}

const stateLabels: Record<ConnectionState, string> = {
  plugin_not_installed: "افزونه نصب نیست",
  plugin_inactive: "افزونه غیرفعال است",
  waiting_for_completion: "در انتظار تکمیل اتصال",
  connecting: "در حال برقراری اتصال",
  connected: "اتصال تأیید شده",
  authentication_failed: "اعتبار اتصال تأیید نشد",
  disconnected: "عدم اتصال",
  connection_error: "خطا در ارتباط",
  checking: "در حال بررسی اتصال",
};

const stateGuides: Partial<Record<ConnectionState, string>> = {
  plugin_not_installed:
    "افزونه ووکاپلاس روی سایت نصب نیست یا مسیر REST آن ثبت نشده است. افزونه را نصب یا به‌روزرسانی کنید.",
  plugin_inactive:
    "افزونه روی سایت غیرفعال یا در دسترس نیست. فعال‌بودن افزونه و آدرس دامنه را بررسی کنید.",
  waiting_for_completion:
    "دامنه ثبت شده است اما فرایند اتصال هنوز کامل نشده است. اتصال خودکار همین دامنه را دوباره اجرا کنید.",
  connecting: "اتصال در حال بررسی است. تا پایان عملیات صفحه را نبندید.",
  authentication_failed:
    "توکن یا دامنه اتصال معتبر نیست. اتصال سایت را تجدید کنید.",
  connection_error:
    "سایت ثبت شده است اما پاسخ قابل‌اعتماد دریافت نشد. وضعیت سایت، DNS، SSL و هاست را بررسی کنید.",
  disconnected: "ابتدا دامنه را ثبت کنید و اتصال افزونه را کامل کنید.",
};

export default function ConnectionStatusCard({
  siteUrl,
  isConnected,
  state,
  message,
  connectionError,
  onDisconnected,
}: ConnectionStatusCardProps) {
  const [loading, setLoading] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [backupError, setBackupError] = useState<ErrorPresentation | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [operationError, setOperationError] =
    useState<ErrorPresentation | null>(null);

  const hasDomain = !!siteUrl?.trim();
  const isPending = state === "checking" || state === "connecting";
  const isWarning =
    state === "waiting_for_completion" || state === "plugin_inactive";

  const statusStyle = useMemo(() => {
    if (isConnected) {
      return {
        badge: "bg-success/10 text-success",
        icon: CheckCircle,
      };
    }
    if (isPending || isWarning) {
      return {
        badge: "bg-amber-500/10 text-amber-700",
        icon: AlertTriangle,
      };
    }
    return {
      badge: "bg-danger/10 text-danger",
      icon: XCircle,
    };
  }, [isConnected, isPending, isWarning]);

  const StatusIcon = statusStyle.icon;
  const displayedError = operationError || connectionError || null;

  const handleDownloadBackup = async () => {
    setBackupLoading(true);
    setBackupError(null);

    try {
      const response = await woocaplusApi.getLoyaltyBackup();

      if (!response.success || !response.data) {
        throw new Error(
          response.message || "نسخه پشتیبان باشگاه قابل دریافت نیست.",
        );
      }

      exportLoyaltyBackupToExcel(response.data);
      setBackupDownloaded(true);
    } catch (error) {
      setBackupError(
        getErrorPresentation(
          error,
          "دانلود نسخه پشتیبان انجام نشد",
          "اطلاعات باشگاه برای تهیه فایل Excel دریافت نشد.",
        ),
      );
    } finally {
      setBackupLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    setOperationError(null);

    try {
      await disconnectSiteConnection();
      setConfirmOpen(false);
      onDisconnected?.();
    } catch (error) {
      setOperationError(
        getErrorPresentation(
          error,
          "قطع اتصال انجام نشد",
          "قطع اتصال سایت انجام نشد. دوباره تلاش کنید.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10">
          <Globe size={16} className="text-brand" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-text-primary">
            وضعیت اتصال سایت
          </h3>
          <p className="text-xs text-text-muted">
            {hasDomain ? `دامنه ثبت‌شده: ${siteUrl}` : "دامنه‌ای ثبت نشده است"}
          </p>
        </div>
      </div>

      {!hasDomain && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <div className="mb-1 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" />
            <p className="text-xs font-semibold text-amber-700">
              نیاز به ثبت دامنه
            </p>
          </div>
          <p className="text-xs leading-6 text-text-muted">
            ابتدا دامنه سایت را در همین صفحه ثبت کنید تا سرور بتواند افزونه،
            توکن و دسترسی‌های ووکامرس را بررسی کند.
          </p>
        </div>
      )}

      {hasDomain && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg border border-border-base bg-bg-panel-alt p-3">
            <Globe size={14} className="shrink-0 text-text-muted" />
            <span
              className="flex-1 truncate text-xs text-text-primary"
              dir="ltr"
            >
              {siteUrl}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${statusStyle.badge}`}
            >
              <StatusIcon size={12} />
              {stateLabels[state]}
            </span>
          </div>

          {!isConnected && stateGuides[state] && (
            <div className="rounded-lg border border-info/20 bg-info/5 p-3 text-xs leading-6 text-text-secondary">
              {stateGuides[state]}
            </div>
          )}

          {message && message !== displayedError?.message && (
            <div className="flex items-start gap-2 rounded-lg border border-border-base bg-bg-panel-alt p-3 text-xs text-text-secondary">
              <Info size={14} className="mt-0.5 shrink-0 text-brand" />
              <span>{message}</span>
            </div>
          )}

          {displayedError && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
              <div className="mb-1 flex items-center gap-2">
                <ShieldAlert size={15} className="text-red-600" />
                <p className="text-xs font-bold text-red-700">
                  {displayedError.title}
                </p>
              </div>
              <p className="text-xs leading-6 text-text-secondary">
                {displayedError.message}
              </p>
              {displayedError.suggestedAction && (
                <p className="mt-1 text-xs leading-6 text-text-muted">
                  اقدام پیشنهادی: {displayedError.suggestedAction}
                </p>
              )}
            </div>
          )}

          <Button
            onClick={() => {
              setOperationError(null);
              setBackupError(null);
              setBackupDownloaded(false);
              setConfirmOpen(true);
            }}
            disabled={loading}
            variant="danger"
            size="sm"
            icon={XCircle}
            loading={loading}
            fullWidth
            className="py-2.5"
          >
            {loading ? "در حال قطع اتصال..." : "قطع اتصال سایت"}
          </Button>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="قطع اتصال سایت"
        description="آیا از قطع اتصال این دامنه اطمینان دارید؟ با این کار اطلاعات اتصال و داده‌های همگام‌شده سایت فعلی حذف می‌شوند."
        warning="پیش از قطع اتصال، از امتیازها، سطح‌بندی‌ها و تنظیمات باشگاه نسخه پشتیبان Excel تهیه کنید."
        confirmText="بله، قطع شود"
        cancelText="انصراف"
        tone="danger"
        loading={loading}
        confirmDisabled={backupLoading}
        closeDisabled={backupLoading}
        onConfirm={handleDisconnect}
        onClose={() => {
          if (!loading && !backupLoading) setConfirmOpen(false);
        }}
      >
        <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4">
          <p className="mb-3 text-xs leading-6 text-text-secondary">
            این فایل شامل اعضای باشگاه، امتیازهای فعلی، سطح‌بندی‌ها، پاداش
            سطح‌ها و تنظیمات امتیاز است. سفارش‌ها و محصولات ووکامرس در این نسخه
            تکرار نمی‌شوند.
          </p>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            icon={Download}
            fullWidth
            loading={backupLoading}
            disabled={loading || backupLoading}
            onClick={handleDownloadBackup}
          >
            {backupLoading
              ? "در حال آماده‌سازی Excel..."
              : backupDownloaded
                ? "دانلود مجدد نسخه پشتیبان Excel"
                : "دانلود نسخه پشتیبان Excel"}
          </Button>

          {backupDownloaded ? (
            <p className="mt-3 text-xs font-medium text-success">
              فایل نسخه پشتیبان دانلود شد. اکنون می‌توانید اتصال را قطع کنید.
            </p>
          ) : null}

          {backupError ? (
            <div className="mt-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
              <p className="text-xs font-bold text-red-700">
                {backupError.title}
              </p>
              <p className="mt-1 text-xs leading-6 text-text-secondary">
                {backupError.message}
              </p>
              {backupError.suggestedAction ? (
                <p className="mt-1 text-xs leading-6 text-text-muted">
                  {backupError.suggestedAction}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </ConfirmModal>
    </div>
  );
}
