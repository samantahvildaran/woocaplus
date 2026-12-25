"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, XCircle } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import StatusCards from "@/components/settings/StatusCards";
import SyncSteps from "@/components/settings/SyncSteps";
import ConnectionStatusCard from "@/components/settings/ConnectionStatusCard";
import TestsList, { type TestItem } from "@/components/settings/TestsList";
import { Skeleton, SkeletonCard, SkeletonForm } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";
import {
  type ConnectionStatusResponse,
  type SyncExecutionResult,
  woocaplusApi,
} from "@/lib/woocaplus-api";

const LAST_SYNC_KEY = "woocaplus_last_sync";
const LAST_SYNC_RESULT_KEY = "woocaplus_last_sync_result";
const SAVED_SITE_URL_KEY = "woocaplus_saved_site_url";

function compareVersions(left: string, right: string): number {
  const a = left.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const b = right.split(".").map((part) => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if ((a[index] || 0) !== (b[index] || 0)) {
      return (a[index] || 0) > (b[index] || 0) ? 1 : -1;
    }
  }
  return 0;
}

const initialConnectionStatus: ConnectionStatusResponse = {
  connected: false,
  state: "checking",
  siteUrl: null,
  message: "",
};

function readLastSyncResult(): SyncExecutionResult | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_RESULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SyncExecutionResult;
    return parsed &&
      typeof parsed.status === "string" &&
      parsed.summary &&
      Array.isArray(parsed.resources)
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function syncTestDescription(result: SyncExecutionResult): string {
  const summary = result.summary;
  if (!summary) return result.message;

  if (result.status === "partial_success") {
    return `${result.message} ${summary.succeeded} مورد موفق و ${summary.failed} مورد ناموفق بود.`;
  }
  if (result.status === "success") {
    return `${result.message} ${summary.succeeded} مورد همگام شد.`;
  }
  return result.error?.suggestedAction
    ? `${result.message} ${result.error.suggestedAction}`
    : result.message;
}

function getSyncErrorBanner(result: SyncExecutionResult | null) {
  if (!result || result.status === "success") return null;

  if (
    result.status === "queued" ||
    result.status === "running" ||
    result.status === "retrying"
  ) {
    return null;
  }

  const resourceError = result.resources
    .flatMap((resource) => resource.errors || [])
    .map((item) => item.error)
    .find(Boolean);
  const error = result.error || resourceError;
  const isPartial = result.status === "partial_success";

  return {
    isPartial,
    title:
      error?.userTitle ||
      (isPartial ? "همگام‌سازی کامل نشد" : "همگام‌سازی انجام نشد"),
    message: error?.userMessage || result.message,
    suggestedAction: error?.suggestedAction,
    code: error?.code,
    requestId: error?.requestId,
  };
}

export default function SettingsPage() {
  const [pluginVersion, setPluginVersion] = useState("در دسترس نیست");
  const [latestPluginVersion, setLatestPluginVersion] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState("--");
  const [lastSyncResult, setLastSyncResult] =
    useState<SyncExecutionResult | null>(null);

  // فقط نتیجه Sync انجام‌شده در همین سشن برای Banner خطا استفاده می‌شود.
  // نتیجه ذخیره‌شده در localStorage صرفاً وضعیت «آخرین همگام‌سازی» است.
  const [sessionSyncResult, setSessionSyncResult] =
    useState<SyncExecutionResult | null>(null);

  const [mounted, setMounted] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [currentSiteUrl, setCurrentSiteUrl] = useState("");
  const [tests, setTests] = useState<TestItem[]>([
    {
      id: "connection",
      title: "دسترسی به افزونه وردپرس",
      duration: 0,
      description: "این تست هنوز اجرا نشده است.",
      status: "idle",
    },
    {
      id: "verify",
      title: "اعتبارسنجی توکن و دامنه",
      duration: 0,
      description: "این تست هنوز اجرا نشده است.",
      status: "idle",
    },
    {
      id: "sync",
      title: "همگام‌سازی داده واقعی",
      duration: 0,
      description: "این تست هنوز اجرا نشده است.",
      status: "idle",
    },
  ]);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatusResponse>(initialConnectionStatus);

  useEffect(() => {
    void fetch("/plugin/version.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { version?: string } | null) => {
        const version = data?.version?.trim();
        setLatestPluginVersion(version || null);
      })
      .catch(() => setLatestPluginVersion(null));
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(LAST_SYNC_KEY);
    const savedSiteUrl = localStorage.getItem(SAVED_SITE_URL_KEY);
    if (stored) setLastSync(stored);
    setLastSyncResult(readLastSyncResult());

    if (savedSiteUrl) {
      setCurrentSiteUrl(savedSiteUrl);
      setConnectionStatus({
        connected: false,
        state: "checking",
        siteUrl: savedSiteUrl,
        message: "در حال بررسی مجدد اتصال...",
      });
    }
    setMounted(true);
  }, []);

  const fetchConnectionStatus = useCallback(
    async (showInitialLoading = false) => {
      if (showInitialLoading) setInitialLoading(true);

      try {
        const result = await woocaplusApi.checkSiteConnection({ force: true });
        setConnectionStatus(result);

        const persistedSiteUrl = localStorage.getItem(SAVED_SITE_URL_KEY) || "";
        const isTemporaryFailure = result.state === "connection_error";
        const backendSiteUrl =
          result.siteUrl || (isTemporaryFailure ? persistedSiteUrl : "");
        setCurrentSiteUrl(backendSiteUrl);

        if (backendSiteUrl) {
          localStorage.setItem(SAVED_SITE_URL_KEY, backendSiteUrl);
        } else if (result.state === "disconnected") {
          localStorage.removeItem(SAVED_SITE_URL_KEY);
        }

        if (result.connected) {
          const siteInfo = await woocaplusApi.getSiteInfo();
          setPluginVersion(
            siteInfo.success
              ? siteInfo.data?.plugin_version?.trim() || "در دسترس نیست"
              : "در دسترس نیست",
          );
        } else {
          setPluginVersion(
            result.state === "checking" ? "نامشخص" : "در دسترس نیست",
          );
        }
      } catch (error) {
        const persistedSiteUrl = localStorage.getItem(SAVED_SITE_URL_KEY) || "";
        setConnectionStatus({
          connected: false,
          state: "connection_error",
          siteUrl: persistedSiteUrl || null,
          message: "سایت ثبت شده است، اما موقتاً در دسترس نیست.",
        });
        setCurrentSiteUrl(persistedSiteUrl);
        setPluginVersion("در دسترس نیست");
        toast.fromError(error, "خطا در بررسی اتصال");
      } finally {
        if (showInitialLoading) setInitialLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (mounted) void fetchConnectionStatus(true);
  }, [mounted, fetchConnectionStatus]);

  const handleSiteUrlSaved = useCallback(async () => {
    await fetchConnectionStatus(false);
  }, [fetchConnectionStatus]);

  const handleConnectionDisconnected = useCallback(async () => {
    setConnectionStatus({
      connected: false,
      state: "disconnected",
      siteUrl: null,
      message: "اتصال قطع شد.",
    });
    setCurrentSiteUrl("");
    setPluginVersion("در دسترس نیست");
    setLastSync("--");
    setLastSyncResult(null);
    setSessionSyncResult(null);
    localStorage.removeItem(SAVED_SITE_URL_KEY);
    localStorage.removeItem(LAST_SYNC_KEY);
    localStorage.removeItem(LAST_SYNC_RESULT_KEY);
    await fetchConnectionStatus(false);
  }, [fetchConnectionStatus]);

  const executeSync = useCallback(async (): Promise<SyncExecutionResult> => {
    const result = await woocaplusApi.syncNow();
    const now = new Date().toLocaleString("fa-IR");
    setLastSync(now);
    setLastSyncResult(result);
    setSessionSyncResult(result);
    localStorage.setItem(LAST_SYNC_KEY, now);
    localStorage.setItem(LAST_SYNC_RESULT_KEY, JSON.stringify(result));
    return result;
  }, []);

  const runConnectionTests = useCallback(async () => {
    // هر اجرای جدید از وضعیت «تست نشده» شروع می‌شود.
    setSessionSyncResult(null);
    setTests([
      {
        id: "connection",
        title: "دسترسی به افزونه وردپرس",
        duration: 0,
        description: "در حال بررسی دسترسی به افزونه...",
        status: "loading",
      },
      {
        id: "verify",
        title: "اعتبارسنجی توکن و دامنه",
        duration: 0,
        description: "در انتظار نتیجه مرحله قبل.",
        status: "idle",
      },
      {
        id: "sync",
        title: "همگام‌سازی داده واقعی",
        duration: 0,
        description: "در انتظار نتیجه مرحله قبل.",
        status: "idle",
      },
    ]);

    // ---------------------------------------------------------------
    // مرحله ۱: دسترسی به افزونه وردپرس
    // ---------------------------------------------------------------
    const connectionStarted = performance.now();

    let connectionResult: ConnectionStatusResponse;

    try {
      connectionResult = await woocaplusApi.checkSiteConnection({
        force: true,
      });
    } catch (error) {
      const elapsed = Math.max(
        1,
        Math.round((performance.now() - connectionStarted) / 1000),
      );

      setTests([
        {
          id: "connection",
          title: "دسترسی به افزونه وردپرس",
          duration: elapsed,
          description:
            error instanceof Error
              ? error.message
              : "بررسی دسترسی به افزونه با خطا مواجه شد.",
          status: "error",
        },
        {
          id: "verify",
          title: "اعتبارسنجی توکن و دامنه",
          duration: 0,
          description: "به‌دلیل ناموفق بودن مرحله دسترسی، این تست اجرا نشد.",
          status: "idle",
        },
        {
          id: "sync",
          title: "همگام‌سازی داده واقعی",
          duration: 0,
          description: "به‌دلیل ناموفق بودن مرحله دسترسی، این تست اجرا نشد.",
          status: "idle",
        },
      ]);

      await fetchConnectionStatus(false);
      return;
    }

    const connectionElapsed = Math.max(
      1,
      Math.round((performance.now() - connectionStarted) / 1000),
    );

    if (!connectionResult.connected) {
      setTests([
        {
          id: "connection",
          title: "دسترسی به افزونه وردپرس",
          duration: connectionElapsed,
          description:
            connectionResult.message || "ارتباط با افزونه برقرار نشد.",
          status: "error",
        },
        {
          id: "verify",
          title: "اعتبارسنجی توکن و دامنه",
          duration: 0,
          description: "به‌دلیل ناموفق بودن مرحله دسترسی، این تست اجرا نشد.",
          status: "idle",
        },
        {
          id: "sync",
          title: "همگام‌سازی داده واقعی",
          duration: 0,
          description: "به‌دلیل ناموفق بودن مرحله دسترسی، این تست اجرا نشد.",
          status: "idle",
        },
      ]);

      await fetchConnectionStatus(false);
      return;
    }

    // نتیجه مرحله اول نمایش داده می‌شود؛ سپس مرحله دوم شروع می‌شود.
    setTests([
      {
        id: "connection",
        title: "دسترسی به افزونه وردپرس",
        duration: connectionElapsed,
        description: "مسیر ارتباطی افزونه در دسترس است.",
        status: "success",
      },
      {
        id: "verify",
        title: "اعتبارسنجی توکن و دامنه",
        duration: 0,
        description: "در حال اعتبارسنجی توکن و دامنه...",
        status: "loading",
      },
      {
        id: "sync",
        title: "همگام‌سازی داده واقعی",
        duration: 0,
        description: "در انتظار نتیجه مرحله قبل.",
        status: "idle",
      },
    ]);

    // ---------------------------------------------------------------
    // مرحله ۲: اعتبارسنجی توکن و دامنه
    // ---------------------------------------------------------------
    const verifyStarted = performance.now();
    const siteInfo = await woocaplusApi.getSiteInfo();
    const verifyElapsed = Math.max(
      1,
      Math.round((performance.now() - verifyStarted) / 1000),
    );

    const domain =
      siteInfo.data?.site_url?.trim() || siteInfo.data?.domain?.trim() || "";

    const isVerified =
      siteInfo.success && siteInfo.data?.verified === true && domain.length > 0;

    if (!isVerified) {
      setTests([
        {
          id: "connection",
          title: "دسترسی به افزونه وردپرس",
          duration: connectionElapsed,
          description: "مسیر ارتباطی افزونه در دسترس است.",
          status: "success",
        },
        {
          id: "verify",
          title: "اعتبارسنجی توکن و دامنه",
          duration: verifyElapsed,
          description: siteInfo.message || "توکن یا دامنه سایت تأیید نشد.",
          status: "error",
        },
        {
          id: "sync",
          title: "همگام‌سازی داده واقعی",
          duration: 0,
          description: "به‌دلیل ناموفق بودن اعتبارسنجی، این تست اجرا نشد.",
          status: "idle",
        },
      ]);

      await fetchConnectionStatus(false);
      return;
    }

    // نتیجه مرحله دوم نمایش داده می‌شود؛ سپس مرحله سوم شروع می‌شود.
    setTests([
      {
        id: "connection",
        title: "دسترسی به افزونه وردپرس",
        duration: connectionElapsed,
        description: "مسیر ارتباطی افزونه در دسترس است.",
        status: "success",
      },
      {
        id: "verify",
        title: "اعتبارسنجی توکن و دامنه",
        duration: verifyElapsed,
        description: `توکن و دامنه ${domain} با موفقیت تأیید شدند.`,
        status: "success",
      },
      {
        id: "sync",
        title: "همگام‌سازی داده واقعی",
        duration: 0,
        description: "در حال اجرای همگام‌سازی واقعی...",
        status: "loading",
      },
    ]);

    // ---------------------------------------------------------------
    // مرحله ۳: همگام‌سازی داده واقعی
    // ---------------------------------------------------------------
    const syncStarted = performance.now();
    const sync = await executeSync();
    const syncElapsed = Math.max(
      1,
      Math.round((performance.now() - syncStarted) / 1000),
    );

    setTests([
      {
        id: "connection",
        title: "دسترسی به افزونه وردپرس",
        duration: connectionElapsed,
        description: "مسیر ارتباطی افزونه در دسترس است.",
        status: "success",
      },
      {
        id: "verify",
        title: "اعتبارسنجی توکن و دامنه",
        duration: verifyElapsed,
        description: `توکن و دامنه ${domain} با موفقیت تأیید شدند.`,
        status: "success",
      },
      {
        id: "sync",
        title: "همگام‌سازی داده واقعی",
        duration: syncElapsed,
        description: syncTestDescription(sync),
        status: sync.status === "success" ? "success" : "error",
      },
    ]);

    await fetchConnectionStatus(false);
  }, [executeSync, fetchConnectionStatus]);

  // خطای تاریخی localStorage نباید به‌عنوان خطای جاری نمایش داده شود.
  const syncErrorBanner = getSyncErrorBanner(sessionSyncResult);

  if (!mounted || initialLoading) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-bg-page p-4 text-right text-text-primary sm:p-6"
      >
        <div className="mx-auto max-w-[1600px] space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-52 border-0" />
            <Skeleton className="h-4 w-80 max-w-full border-0" />
          </div>
          <SkeletonCard className="h-44" />
          <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
            <Skeleton className="h-72 rounded-2xl" />
            <div className="space-y-5">
              <SkeletonCard />
              <SkeletonForm fields={3} />
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-bg-page p-4 text-right text-text-primary sm:p-6"
    >
      <div className="mx-auto max-w-[1600px]">
        <PageHeader
          title="اتصال و همگام‌سازی"
          subtitle="اتصال فروشگاه و همگام‌سازی اطلاعات با وب‌سایت شما"
        />

        {syncErrorBanner && (
          <div
            className={`mb-6 rounded-2xl border p-4 ${
              syncErrorBanner.isPartial
                ? "border-amber-500/25 bg-amber-500/5"
                : "border-red-500/25 bg-red-500/5"
            }`}
            role="alert"
          >
            <div className="flex items-start gap-3">
              {syncErrorBanner.isPartial ? (
                <AlertTriangle
                  size={20}
                  className="mt-0.5 shrink-0 text-amber-600"
                />
              ) : (
                <XCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-bold ${
                    syncErrorBanner.isPartial
                      ? "text-amber-700"
                      : "text-red-700"
                  }`}
                >
                  {syncErrorBanner.title}
                </p>
                <p className="mt-1 text-xs leading-6 text-text-secondary">
                  {syncErrorBanner.message}
                </p>
                {syncErrorBanner.suggestedAction && (
                  <p className="mt-1 text-xs leading-6 text-text-muted">
                    {syncErrorBanner.suggestedAction}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mb-6">
          <ConnectionStatusCard
            siteUrl={currentSiteUrl}
            isConnected={connectionStatus.connected}
            state={connectionStatus.state}
            message={connectionStatus.message}
            connectionError={connectionStatus.error}
            onDisconnected={handleConnectionDisconnected}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-[240px_1fr]" dir="ltr">
          <StatusCards
            isConnected={connectionStatus.connected}
            connectionState={connectionStatus.state}
            lastSync={lastSync}
            lastSyncStatus={
              lastSyncResult?.status || (lastSync !== "--" ? "stale" : "idle")
            }
            pluginVersion={pluginVersion}
            latestPluginVersion={
              latestPluginVersion &&
              pluginVersion !== "در دسترس نیست" &&
              compareVersions(latestPluginVersion, pluginVersion) > 0
                ? latestPluginVersion
                : null
            }
          />

          <div dir="rtl" className="space-y-6">
            <SyncSteps
              isConnectionOk={connectionStatus.connected}
              onSiteUrlSaved={handleSiteUrlSaved}
              lockedSiteUrl={currentSiteUrl}
            />
            <TestsList tests={tests} onRerun={runConnectionTests} />
          </div>
        </div>
      </div>
    </main>
  );
}
