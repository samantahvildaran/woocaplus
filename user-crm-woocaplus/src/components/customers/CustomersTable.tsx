"use client";
import Button from "@/components/ui/Button";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  Eye,
  ListFilter,
  Award,
  CheckCircle2,
  XCircle,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import { SkeletonTable } from "@/components/ui/Skeleton";
import SmsModal from "@/components/modals/SmsModal";
import { customersApi } from "@/lib/customers-api";
import { woocaplusApi } from "@/lib/woocaplus-api";
import { loyaltyApi } from "@/lib/loyalty-api";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const toFaDigits = (str: string) =>
  str.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[parseInt(d)]);

const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fa-IR") : "—";

const getAvatarUrl = (id: number | string) => {
  const raw = typeof id === "string" ? id.length : id;
  const num = Number.isFinite(raw) ? raw : 1;
  return `https://i.pravatar.cc/80?img=${num % 50}`;
};

// نام سطح دیگر ثابت نیست؛ کاربر می‌تواند هر تعداد سطح دلخواه با هر نامی
// بسازد (LoyaltyTier در بک‌اند). این دو مقدار فقط برای نمایش fallback است:
// «عادی» یعنی اصلا عضو باشگاه نیست، «بدون سطح» یعنی عضو هست ولی امتیازش در
// هیچ بازه‌ی تعریف‌شده‌ای نمی‌افتد.
const NOT_MEMBER_LABEL = "عادی";
const NO_TIER_LABEL = "بدون سطح";

const memberStatuses = ["فعال", "غیرفعال", "مسدود"] as const;
type MemberStatus = (typeof memberStatuses)[number];

type CustomerRow = {
  id: string;
  wpCustomerId: number | string;
  fullName: string;
  code: string;
  level: string;
  isMember: boolean;
  totalPoints: number;
  usablePoints: number;
  lastPurchaseAmount: number;
  lastPurchaseDate: string;
  createdAt: string;
  status: MemberStatus;
  mobile: string;
  email: string;
  profileUrl: string;
};

type SortKey = keyof Pick<
  CustomerRow,
  | "fullName"
  | "code"
  | "level"
  | "totalPoints"
  | "usablePoints"
  | "lastPurchaseAmount"
  | "lastPurchaseDate"
  | "createdAt"
  | "status"
  | "mobile"
  | "email"
>;

const statusOptions: DropdownOption[] = [
  { value: "همه", label: "وضعیت: همه", icon: ListFilter },
  { value: "فعال", label: "فعال", icon: CheckCircle2 },
  { value: "غیرفعال", label: "غیرفعال", icon: XCircle },
];

function generateCode(id: number | string): string {
  const num = typeof id === "string" ? parseInt(id) || 1 : id;
  return "WCP-" + String(num).padStart(6, "0");
}

function getCustomerStatus(c: any): MemberStatus {
  if (c.status === "مسدود") return "مسدود";
  if (c.status === "غیرفعال") return "غیرفعال";
  if (c.isActive === false) return "غیرفعال";
  return "فعال";
}

export default function CustomersTable() {
  const [q, setQ] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");

  const [debouncedQ, setDebouncedQ] = useState("");
  const [debouncedMobile, setDebouncedMobile] = useState("");
  const [debouncedEmail, setDebouncedEmail] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCheckingSite, setIsCheckingSite] = useState(true);

  const [level, setLevel] = useState<string>("همه");
  const [status, setStatus] = useState<string>("همه");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [levelOptions, setLevelOptions] = useState<DropdownOption[]>([
    { value: "همه", label: "سطح: همه", icon: ListFilter },
  ]);

  const [customers, setCustomers] = useState<any[]>([]);
  const [totalMatching, setTotalMatching] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadError, setLoadError] = useState("");
  const requestId = useRef(0);

  const [showSmsModal, setShowSmsModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(
    null,
  );

  const [siteRegistered, setSiteRegistered] = useState(true);
  const [siteCheckMessage, setSiteCheckMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setDebouncedMobile(mobile);
      setDebouncedEmail(email);
    }, 500);

    return () => clearTimeout(timer);
  }, [q, mobile, email]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQ, debouncedMobile, debouncedEmail, level, status, sortKey, sortDir]);

  const checkSiteConnection = useCallback(async () => {
    try {
      setIsCheckingSite(true);

      const result = await woocaplusApi.checkSiteConnection();

      const hasRegisteredSite = !!result?.siteUrl;

      setSiteRegistered(hasRegisteredSite);
      setSiteCheckMessage(
        hasRegisteredSite
          ? ""
          : result?.message ||
              "سایتی ثبت نشده است. ابتدا سایت خود را ثبت کنید.",
      );

      return hasRegisteredSite;
    } catch (error: any) {
      setSiteRegistered(false);
      setSiteCheckMessage(
        error?.message || "سایتی ثبت نشده است. ابتدا سایت خود را ثبت کنید.",
      );
      return false;
    } finally {
      setIsCheckingSite(false);
    }
  }, []);

  const loadCustomers = useCallback(
    async (mode: "initial" | "search" | "refresh" = "search") => {
      try {
        const currentRequest = ++requestId.current;
        setLoadError("");
        if (mode === "initial") setIsLoading(true);
        if (mode === "search") setIsSearching(true);
        if (mode === "refresh") setIsRefreshing(true);

        const result = await customersApi.getCustomers({
          page: currentPage,
          limit: 25,
          q: debouncedQ,
          mobile: debouncedMobile,
          email: debouncedEmail,
          level,
          status,
          clubOnly: false,
          sortKey,
          sortDir,
        });

        if (currentRequest !== requestId.current) return;
        setCustomers(result.data || []);
        setTotalMatching(result.meta?.total || 0);
        setTotalPages(Math.max(1, result.meta?.totalPages || 1));
      } catch (error) {
        console.error("خطا در دریافت مشتریان:", error);
        setCustomers([]);
        setTotalMatching(0);
        setLoadError("دریافت فهرست مشتریان ناموفق بود. دوباره تلاش کنید.");
      } finally {
        setIsLoading(false);
        setIsSearching(false);
        setIsRefreshing(false);
      }
    },
    [
      debouncedQ,
      debouncedMobile,
      debouncedEmail,
      level,
      status,
      sortKey,
      sortDir,
      currentPage,
    ],
  );

  useEffect(() => {
    const init = async () => {
      const ok = await checkSiteConnection();
      if (ok) {
        loadCustomers("initial");
      } else {
        setIsLoading(false);
        setCustomers([]);
        setTotalMatching(0);
      }
    };

    init();
  }, [checkSiteConnection, loadCustomers]);

  useEffect(() => {
    loyaltyApi
      .getTiers()
      .then((tiers) => {
        setLevelOptions([
          { value: "همه", label: "سطح: همه", icon: ListFilter },
          ...tiers.map((t) => ({ value: t.name, label: t.name, icon: Award })),
        ]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isLoading || isCheckingSite || !siteRegistered) return;
    loadCustomers("search");
  }, [
    debouncedQ,
    debouncedMobile,
    debouncedEmail,
    level,
    status,
    sortKey,
    sortDir,
    isLoading,
    isCheckingSite,
    siteRegistered,
    loadCustomers,
  ]);

  const rows: CustomerRow[] = useMemo(() => {
    return customers.map((c: any) => {
      const totalPoints = Number(c.totalPoints ?? 0);
      const usablePoints = Number(c.usablePoints ?? 0);
      const totalSpent = Number(c.totalSpent || 0);
      const isMember = c.isMember === true;

      // سطح واقعی از بک‌اند (LoyaltyTier) می‌آید. اگر عضو باشگاه نیست: «عادی».
      // اگر عضو است ولی امتیازش در هیچ بازه‌ی تعریف‌شده‌ای نیفتاده: «بدون سطح».
      const level = !isMember
        ? NOT_MEMBER_LABEL
        : c.loyaltyTier?.trim() || NO_TIER_LABEL;

      return {
        id: String(c.id),
        wpCustomerId: c.wpCustomerId || c.id,
        fullName:
          `${c.firstName || ""} ${c.lastName || ""}`.trim() || "بدون نام",
        code: c.memberCode || c.code || "—",
        level,
        isMember,
        totalPoints,
        usablePoints,
        lastPurchaseAmount: totalSpent,
        lastPurchaseDate: c.lastOrderAt || "",
        createdAt: c.createdAt || "",
        status: getCustomerStatus(c),
        mobile: c.phone || c.mobile || "—",
        email: c.email || "—",
        profileUrl: `/customers/profile/${c.id}`,
      };
    });
  }, [customers]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const openSmsModal = (customer: CustomerRow) => {
    setSelectedCustomer(customer);
    setShowSmsModal(true);
  };

  const closeSmsModal = () => {
    setShowSmsModal(false);
    setSelectedCustomer(null);
  };

  // چون سطح‌ها دیگر نام ثابت ندارند (کاربر هر اسمی می‌تواند بسازد)، رنگ هر
  // سطح به‌صورت تعیین‌شده از روی نام آن انتخاب می‌شود؛ دو برچسب fallback
  // («عادی»/«بدون سطح») رنگ خنثی مخصوص خودشان را دارند. کلاس‌ها باید
  // به‌صورت رشته‌ی کامل و ثابت نوشته شوند تا Tailwind آن‌ها را در build
  // تشخیص بدهد (رشته‌سازی پویا با template literal کار نمی‌کند).
  const LEVEL_PILL_CLASSES = [
    "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#d4af37] bg-[#d4af37]/10 text-[#d4af37]",
    "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#8b5cf6] bg-[#8b5cf6]/10 text-[#8b5cf6]",
    "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]",
    "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#0ea5e9] bg-[#0ea5e9]/10 text-[#0ea5e9]",
    "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#ec4899] bg-[#ec4899]/10 text-[#ec4899]",
  ];

  const levelPillClass = (lv: string) => {
    if (lv === NOT_MEMBER_LABEL) {
      return "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#94a3b8] bg-[#94a3b8]/10 text-[#94a3b8]";
    }
    if (lv === NO_TIER_LABEL) {
      return "rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b]";
    }

    let hash = 0;
    for (let i = 0; i < lv.length; i++) hash = (hash + lv.charCodeAt(i)) % LEVEL_PILL_CLASSES.length;
    return LEVEL_PILL_CLASSES[hash];
  };

  const statusPillClass = (st: MemberStatus) =>
    st === "فعال"
      ? "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]"
      : st === "مسدود"
        ? "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#ef4444] bg-[#ef4444]/10 text-[#ef4444]"
        : "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#94a3b8] bg-[#94a3b8]/10 text-[#94a3b8]";

  const statusDotClass = (st: MemberStatus) =>
    st === "فعال"
      ? "h-1.5 w-1.5 rounded-full bg-[#10b981]"
      : st === "مسدود"
        ? "h-1.5 w-1.5 rounded-full bg-[#ef4444]"
        : "h-1.5 w-1.5 rounded-full bg-[#94a3b8]";

  const showOverlay =
    isLoading || isSearching || isRefreshing || isCheckingSite;

  if (!isCheckingSite && !siteRegistered) {
    return (
      <>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">مشتریان</h2>

          <Button type="button" onClick={() => checkSiteConnection()} variant="primary" size="sm" hideIcon className="flex items-center gap-2 px-4 py-2">
            <RefreshCw size={14} />
            بررسی مجدد
          </Button>
        </div>

        <section className="rounded-xl border border-danger/30 bg-danger/5 p-6">
          <div className="flex items-start gap-4" dir="rtl">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle size={22} />
            </div>

            <div className="flex-1">
              <h3 className="text-base font-bold text-danger">
                سایتی ثبت نشده است
              </h3>

              <p className="mt-2 text-sm leading-7 text-text-secondary">
                {siteCheckMessage ||
                  "برای مشاهده لیست مشتریان، ابتدا باید سایت خود را ثبت و متصل کنید."}
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                <Button href="/server-connection" variant="primary" hideIcon>
                  ثبت سایت
                </Button>

                <Button type="button" variant="secondary" hideIcon className="inline-flex items-center justify-center gap-2 px-4 py-2.5" onClick={() => checkSiteConnection()}>
                  <RefreshCw size={14} />
                  بررسی مجدد اتصال
                </Button>
              </div>
            </div>
          </div>
        </section>

        <SmsModal
          isOpen={showSmsModal}
          customer={selectedCustomer as any}
          onClose={closeSmsModal}
        />
      </>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-text-primary">
          مشتریان ({toFa(totalMatching)})
        </h2>

        <Button type="button" onClick={() => loadCustomers("refresh")} disabled={isRefreshing || isCheckingSite || !siteRegistered} variant="primary" size="sm" hideIcon className="flex items-center gap-2 px-4 py-2">
          <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
          {isRefreshing ? "در حال بروزرسانی..." : "بروزرسانی"}
        </Button>
      </div>

      <section className="flex flex-col rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border-base px-5 py-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-44">
              <CustomDropdown
                options={levelOptions}
                value={level}
                onChange={setLevel}
                placeholder="انتخاب سطح"
              />
            </div>

            <div className="w-44">
              <CustomDropdown
                options={statusOptions}
                value={status}
                onChange={setStatus}
                placeholder="انتخاب وضعیت"
              />
            </div>

            <div className="relative h-[42px]">
              <input
                dir="rtl"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجو در نام..."
                className="h-full w-64 rounded-xl border border-border-base bg-bg-panel px-3 pr-10 text-[13px] text-text-primary outline-none placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              />

              {(isSearching || isLoading) && (
                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative h-[42px]">
              <input
                dir="ltr"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="شماره همراه..."
                className="h-full w-48 rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
            </div>

            <div className="relative h-[42px]">
              <input
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ایمیل..."
                className="h-full w-56 rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
            </div>
          </div>
        </div>

        {totalMatching > 25 && (
          <div className="border-b border-border-base bg-warn/10 px-5 py-3 text-[13px] text-warn">
            {toFa(totalMatching)} نتیجه یافت شد.
          </div>
        )}

        {loadError && (
          <div className="border-b border-danger/30 bg-danger/5 px-5 py-3 text-[13px] text-danger" role="alert">
            {loadError}
          </div>
        )}

        <div className="relative w-full">
          {showOverlay && (
            <div className="absolute inset-0 z-10 min-h-[280px] overflow-hidden bg-bg-panel-alt/95">
              <SkeletonTable
                rows={8}
                cols={6}
                withAvatar
                dense
                className="rounded-none border-0 shadow-none"
              />
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border-base bg-bg-header-alt text-[13px]">
                  {[
                    { key: "fullName", label: "مشتری" },
                    { key: "code", label: "کد عضویت" },
                    { key: "mobile", label: "موبایل" },
                    { key: "email", label: "ایمیل" },
                    { key: "level", label: "سطح" },
                    { key: "totalPoints", label: "امتیاز کل" },
                    { key: "usablePoints", label: "قابل استفاده" },
                    { key: "lastPurchaseDate", label: "آخرین خرید" },
                    { key: "createdAt", label: "تاریخ ثبت نام" },
                    { key: "status", label: "وضعیت" },
                  ].map((c) => (
                    <th
                      key={c.key}
                      onClick={() => handleSort(c.key as SortKey)}
                      className="cursor-pointer select-none px-4 py-3 text-right font-medium text-text-secondary transition-colors hover:bg-bg-brand-soft hover:text-brand"
                    >
                      <span className="inline-flex items-center gap-1">
                        {c.label}
                        {sortKey === c.key && (
                          <span className="text-[11px] text-brand">
                            {sortDir === "asc" ? "▲" : "▼"}
                          </span>
                        )}
                      </span>
                    </th>
                  ))}

                  <th className="px-4 py-3 text-right font-medium text-text-secondary">
                    عملیات
                  </th>
                </tr>
              </thead>

              <tbody className="text-[14px]">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border-row transition-colors hover:bg-bg-brand-soft"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getAvatarUrl(row.id)}
                          alt={row.fullName}
                          className="h-10 w-10 rounded-full ring-2 ring-brand/20"
                        />

                        <Link
                          href={row.profileUrl}
                          className="font-medium text-text-primary hover:text-brand"
                        >
                          {row.fullName}
                        </Link>
                      </div>
                    </td>

                    <td className="px-4 py-3 font-mono text-[13px] text-text-secondary">
                      {row.code}
                    </td>

                    <td className="px-4 py-3">
                      <a
                        href={
                          row.mobile !== "—" ? `tel:${row.mobile}` : undefined
                        }
                        className="text-[13px] text-[#3b82f6] hover:text-[#3b82f6]/80"
                      >
                        {row.mobile !== "—" ? toFaDigits(row.mobile) : "—"}
                      </a>
                    </td>

                    <td className="px-4 py-3">
                      <a
                        href={
                          row.email !== "—" ? `mailto:${row.email}` : undefined
                        }
                        className="text-[13px] text-[#3b82f6] hover:text-[#3b82f6]/80"
                      >
                        {row.email}
                      </a>
                    </td>

                    <td className="px-4 py-3">
                      <span className={levelPillClass(row.level)}>
                        {row.level}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-medium text-text-primary">
                      {toFa(row.totalPoints)}
                    </td>

                    <td className="px-4 py-3 font-medium text-[#10b981]">
                      {toFa(row.usablePoints)}
                    </td>

                    <td className="px-4 py-3 text-[13px] text-text-muted">
                      {fmtDate(row.lastPurchaseDate)}
                    </td>

                    <td className="px-4 py-3 text-[13px] text-text-muted">
                      {fmtDate(row.createdAt)}
                    </td>

                    <td className="px-4 py-3">
                      <span className={statusPillClass(row.status)}>
                        <span className={statusDotClass(row.status)} />
                        {row.status}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          href={row.profileUrl}
                          title="مشاهده جزئیات"
                          aria-label="مشاهده جزئیات"
                          variant="primary"
                          size="icon"
                          icon={Eye}
                        />

                        <Button
                          type="button"
                          title="ارسال پیامک"
                          aria-label="ارسال پیامک"
                          onClick={() => openSmsModal(row)}
                          variant="success"
                          size="icon"
                          icon={MessageSquare}
                        />
                      </div>
                    </td>
                  </tr>
                ))}

                {rows.length === 0 && !showOverlay && (
                  <tr>
                    <td
                      colSpan={11}
                      className="px-6 py-12 text-center text-[14px] text-text-muted"
                    >
                      نتیجه‌ای یافت نشد
                    </td>
                  </tr>
                )}

                {rows.length === 0 && showOverlay && (
                  <tr>
                    <td colSpan={11} className="h-[220px]" />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border-base px-5 py-4 text-[13px] text-text-muted">
          <span>نمایش {toFa(rows.length)} از {toFa(totalMatching)} رکورد</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" hideIcon disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => page - 1)}>قبلی</Button>
            <span>صفحه {toFa(currentPage)} از {toFa(totalPages)}</span>
            <Button type="button" variant="secondary" size="sm" hideIcon disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => page + 1)}>بعدی</Button>
          </div>
        </div>
      </section>

      <SmsModal
        isOpen={showSmsModal}
        customer={selectedCustomer as any}
        onClose={closeSmsModal}
      />
    </>
  );
}
