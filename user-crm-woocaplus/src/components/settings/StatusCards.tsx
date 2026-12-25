"use client";

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Info,
  Loader2,
  RefreshCcw,
  Server,
  XCircle,
} from "lucide-react";
import type { SyncRunStatus } from "@/lib/woocaplus-api";

const toFa = (value: number | string) =>
  value.toString().replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

type LastSyncStatus = SyncRunStatus | "idle";

interface StatusCardsProps {
  isConnected: boolean;
  connectionState: string;
  lastSync: string;
  lastSyncStatus: LastSyncStatus;
  pluginVersion: string;
  latestPluginVersion?: string | null;
}

const syncStatusConfig: Record<
  LastSyncStatus,
  {
    label: string;
    icon: typeof RefreshCcw;
    iconClass: string;
    iconWrapClass: string;
  }
> = {
  idle: {
    label: "هنوز اجرا نشده",
    icon: Clock3,
    iconClass: "text-text-muted",
    iconWrapClass: "bg-bg-panel",
  },
  queued: {
    label: "در صف همگام‌سازی",
    icon: Clock3,
    iconClass: "text-info",
    iconWrapClass: "bg-info/10",
  },
  running: {
    label: "در حال همگام‌سازی",
    icon: Loader2,
    iconClass: "animate-spin text-info",
    iconWrapClass: "bg-info/10",
  },
  retrying: {
    label: "در حال تلاش مجدد",
    icon: RefreshCcw,
    iconClass: "animate-spin text-warn",
    iconWrapClass: "bg-warn/10",
  },
  success: {
    label: "همگام‌سازی کامل",
    icon: CheckCircle2,
    iconClass: "text-success",
    iconWrapClass: "bg-success/10",
  },
  partial_success: {
    label: "انجام‌شده با هشدار",
    icon: AlertTriangle,
    iconClass: "text-warn",
    iconWrapClass: "bg-warn/10",
  },
  failed: {
    label: "همگام‌سازی ناموفق",
    icon: XCircle,
    iconClass: "text-danger",
    iconWrapClass: "bg-danger/10",
  },
  cancelled: {
    label: "همگام‌سازی متوقف شد",
    icon: XCircle,
    iconClass: "text-text-muted",
    iconWrapClass: "bg-bg-panel",
  },
  stale: {
    label: "نتیجه همگام‌سازی قدیمی است",
    icon: AlertTriangle,
    iconClass: "text-warn",
    iconWrapClass: "bg-warn/10",
  },
};

function connectionLabel(isConnected: boolean, state: string): string {
  if (isConnected) return "اتصال تأیید شده";
  const labels: Record<string, string> = {
    plugin_not_installed: "افزونه نصب نیست",
    plugin_inactive: "افزونه غیرفعال است",
    waiting_for_completion: "اتصال کامل نشده",
    connecting: "در حال اتصال",
    authentication_failed: "اعتبار اتصال نامعتبر است",
    connection_error: "خطا در ارتباط",
    checking: "در حال بررسی",
  };
  return labels[state] || "اتصال تأیید نشده";
}

export default function StatusCards({
  isConnected,
  connectionState,
  lastSync,
  lastSyncStatus,
  pluginVersion,
  latestPluginVersion,
}: StatusCardsProps) {
  const syncStatus = syncStatusConfig[lastSyncStatus];
  const SyncIcon = syncStatus.icon;

  return (
    <aside dir="rtl" className="space-y-4">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border-base bg-bg-panel-alt py-8 text-center shadow-sm transition-all hover:shadow-md">
        <div
          className={`mb-3 rounded-full p-3 ${
            isConnected ? "bg-success/10" : "bg-danger/10"
          }`}
        >
          <Activity
            size={24}
            className={isConnected ? "text-success" : "text-danger"}
          />
        </div>
        <div className="mb-1 text-sm text-text-muted">وضعیت ارتباط</div>
        <div
          className={`font-semibold ${
            isConnected ? "text-success" : "text-danger"
          }`}
        >
          {connectionLabel(isConnected, connectionState)}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-2xl border border-border-base bg-bg-panel-alt py-8 text-center shadow-sm transition-all hover:shadow-md">
        <div className={`mb-3 rounded-full p-3 ${syncStatus.iconWrapClass}`}>
          <SyncIcon size={24} className={syncStatus.iconClass} />
        </div>
        <div className="mb-1 text-sm text-text-muted">آخرین همگام‌سازی</div>
        <div className="font-semibold text-text-primary">{lastSync}</div>
        <div className="mt-1 text-xs text-text-muted">{syncStatus.label}</div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-2xl border border-border-base bg-bg-panel-alt py-8 text-center shadow-sm transition-all hover:shadow-md">
        <div className="mb-3 rounded-full bg-bg-panel p-3">
          <Server size={24} className="text-text-secondary" />
        </div>
        <div className="mb-1 text-sm text-text-muted">نسخه افزونه</div>
        <div className="font-semibold text-text-primary">
          {pluginVersion === "در دسترس نیست"
            ? pluginVersion
            : toFa(pluginVersion)}
        </div>
        {latestPluginVersion && latestPluginVersion !== pluginVersion && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-bold text-success">
            <RefreshCcw size={12} />
            بروزرسانی جدید موجود است
          </div>
        )}
      </div>

      {!isConnected && (
        <div className="rounded-2xl border border-info/25 bg-info/5 p-4 text-right">
          <div className="mb-1 flex items-center gap-2">
            <Info size={15} className="text-info" />
            <span className="text-xs font-bold text-text-primary">
              راهنمای سریع
            </span>
          </div>
          <p className="text-xs leading-6 text-text-muted">
            ابتدا دامنه سایت را ثبت کنید. سپس فعال‌بودن افزونه، REST API، SSL و
            اعتبار اتصال را از همین صفحه بررسی کنید.
          </p>
        </div>
      )}
    </aside>
  );
}
