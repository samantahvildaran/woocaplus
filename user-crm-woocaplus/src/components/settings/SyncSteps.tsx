"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Download,
  Info,
  Link as LinkIcon,
  Loader2,
  Lock,
} from "lucide-react";
import Button, { getButtonClassName } from "@/components/ui/Button";
import FieldValidation from "@/components/ui/FieldValidation";
import {
  getErrorPresentation,
  registerSite,
  type ErrorPresentation,
} from "@/lib/woocaplus-api";

const SAVED_SITE_URL_KEY = "woocaplus_saved_site_url";
const USER_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const PLUGIN_DOWNLOAD_URL = `${USER_API}/plugin/download`;

interface SyncStepsProps {
  isConnectionOk: boolean;
  onSiteUrlSaved?: (url: string) => void;
  lockedSiteUrl?: string;
}

export default function SyncSteps({
  isConnectionOk,
  onSiteUrlSaved,
  lockedSiteUrl = "",
}: SyncStepsProps) {
  const [siteUrl, setSiteUrl] = useState("");
  const [savedSiteUrl, setSavedSiteUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<ErrorPresentation | null>(null);

  const hasLockedDomain = !!lockedSiteUrl.trim();

  useEffect(() => {
    if (hasLockedDomain) {
      setSavedSiteUrl(lockedSiteUrl);
      setSiteUrl(lockedSiteUrl);
      return;
    }

    const stored = localStorage.getItem(SAVED_SITE_URL_KEY);
    setSavedSiteUrl(stored || "");
    setSiteUrl(stored || "");
  }, [hasLockedDomain, lockedSiteUrl]);

  const normalizeSiteUrl = (value: string) => {
    let normalized = value.trim();
    if (normalized.includes("localhost") || normalized.endsWith(".local")) {
      if (!/^https?:\/\//i.test(normalized))
        normalized = `http://${normalized}`;
    } else if (!/^https?:\/\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }
    return normalized.replace(/\/+$/, "");
  };

  const handleSave = async () => {
    if (!siteUrl.trim()) {
      setError({
        title: "آدرس دامنه وارد نشده است",
        message: "وارد کردن آدرس دامنه الزامی است.",
        retryable: false,
        severity: "warning",
      });
      return;
    }

    const normalized = normalizeSiteUrl(siteUrl);
    setIsSaving(true);
    setError(null);
    setMessage("");

    try {
      const result = await registerSite(normalized);
      localStorage.setItem(SAVED_SITE_URL_KEY, normalized);
      setSavedSiteUrl(normalized);
      onSiteUrlSaved?.(normalized);
      setMessage(
        result.message ||
          "دامنه ثبت شد و اتصال افزونه به‌صورت خودکار انجام گرفت.",
      );
    } catch (requestError) {
      setError(
        getErrorPresentation(
          requestError,
          "ثبت دامنه انجام نشد",
          "ثبت دامنه انجام نشد. دوباره تلاش کنید.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border-base bg-bg-panel-alt p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <LinkIcon size={20} className="text-brand" />
          <h3 className="text-sm font-bold text-text-primary">
            ثبت دامنه وردپرس
          </h3>
        </div>

        <p className="mb-4 text-xs leading-6 text-text-muted">
          در این بخش فقط یک دامنه قابل ثبت است. تا زمانی که دامنه فعلی قطع نشود،
          امکان ثبت دامنه جدید وجود ندارد.
        </p>

        {hasLockedDomain && (
          <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
            <div className="mb-1 flex items-center gap-2">
              <Lock size={14} className="text-amber-600" />
              <p className="text-xs font-semibold text-amber-700">
                ثبت دامنه قفل است
              </p>
            </div>
            <p className="text-xs leading-6 text-text-muted">
              دامنه این حساب ثابت است. بررسی مجدد فقط اتصال همین دامنه را آزمایش
              می‌کند.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <input
              type="text"
              value={siteUrl}
              onChange={(event: { target: { value: string } }) => {
                if (hasLockedDomain) return;
                setSiteUrl(event.target.value);
                setError(null);
                setMessage("");
              }}
              disabled={hasLockedDomain || isSaving}
              className="w-full rounded-xl border border-border-base bg-bg-page px-4 py-3 text-sm text-text-primary outline-none placeholder:text-text-subtle focus:border-brand disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="example.com"
            />
            <FieldValidation
              message={error?.message || ""}
              show={!!error}
              type="error"
            />
          </div>

          <Button
            onClick={handleSave}
            disabled={!siteUrl.trim() || isSaving || isConnectionOk}
            variant="primary"
            size="lg"
            hideIcon
            className="inline-flex h-[42px] items-center gap-2 px-6"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check size={16} />
            )}
            {isSaving
              ? "در حال اتصال..."
              : hasLockedDomain
                ? "بررسی و اتصال مجدد"
                : "ثبت دامنه و اتصال"}
          </Button>
        </div>

        {error?.suggestedAction && (
          <p className="mt-2 text-xs leading-6 text-text-muted">
            اقدام پیشنهادی: {error.suggestedAction}
          </p>
        )}

        {(savedSiteUrl || lockedSiteUrl) && (
          <div className="mt-4 rounded-lg border border-info/30 bg-info/5 p-3 text-sm text-text-secondary">
            <div className="mb-1 flex items-center gap-2">
              <Check size={16} className="text-success" />
              <span className="font-semibold text-text-primary">
                دامنه ثبت‌شده:
              </span>
            </div>
            <span className="font-mono" dir="ltr">
              {lockedSiteUrl || savedSiteUrl}
            </span>
          </div>
        )}

        {message && (
          <p className="mt-3 text-sm leading-6 text-success">{message}</p>
        )}

        <div className="mt-5 rounded-xl border border-border-base bg-bg-panel p-4">
          <div className="mb-2 flex items-center gap-2">
            <Info size={16} className="text-brand" />
            <p className="text-sm font-semibold text-text-primary">
              راهنمای تکمیل اتصال
            </p>
          </div>
          <ol className="list-decimal space-y-1 pr-5 text-xs leading-6 text-text-muted">
            <li>افزونه وردپرس را دانلود و روی سایت نصب کنید.</li>
            <li>دامنه سایت را در این صفحه وارد کنید.</li>
            <li>سرور نصب و فعال‌بودن افزونه را بررسی می‌کند.</li>
            <li>توکن مخصوص همان دامنه داخل افزونه ذخیره می‌شود.</li>
            <li>اعتبار توکن و دسترسی به اطلاعات ووکامرس آزمایش می‌شود.</li>
          </ol>

          <a
            href={PLUGIN_DOWNLOAD_URL}
            download="woocaplus-plugin.zip"
            className={getButtonClassName({
              variant: "primary",
              size: "sm",
              className: "mt-4 gap-2 px-4 py-2.5",
            })}
          >
            <Download size={14} />
            دانلود / به‌روزرسانی افزونه
          </a>
        </div>
      </section>
    </div>
  );
}
