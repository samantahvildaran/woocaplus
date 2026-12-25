// components/customers/CustomersTable.tsx
"use client";

import Button from "@/components/ui/Button";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import {
  Download,
  Loader2,
  Eye,
  ListFilter,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Globe,
  Search,
  ChevronLeft,
  ChevronRight,
  Building,
  UserCircle,
  Smartphone,
} from "lucide-react";
import { packagesApi } from "@/lib/api-client";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import { formatNumber } from "@/lib/utils";
import { gregorianToJalali } from "@/lib/jalali";

export interface CustomerData {
  id: string | number;
  name: string;
  slug: string;
  email: string;
  mobile: string;
  personType: string;
  companyName: string;
  websiteUrl: string;
  package: string;
  packagePrice: number;
  purchaseDate: string;
  activationDate: string;
  paymentStatus: string;
  systemStatus: string;
  link: string;
  avatar_urls?: { [key: string]: string };
}

const DEFAULT_AVATAR = "/avatars/profile-circle-svgrepo-com.svg";
const PAGE_SIZE = 15;

const fmtDate = (iso?: string) => {
  if (!iso) return "—";
  const jalali = gregorianToJalali(iso.split("T")[0] || iso);
  if (!jalali) {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }
  const [y, m, d] = jalali.split("-").map(Number);
  const months = [
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند",
  ];
  return `${d} ${months[m - 1]} ${y}`;
};

const normalizeWebsiteUrl = (url?: string) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
};

const paymentOptions: DropdownOption[] = [
  { value: "همه", label: "پرداخت: همه", icon: ListFilter },
  { value: "پرداخت شده", label: "پرداخت شده", icon: CheckCircle2 },
  { value: "در انتظار", label: "در انتظار", icon: Clock },
  { value: "ناموفق", label: "ناموفق", icon: XCircle },
  { value: "استرداد", label: "استرداد", icon: AlertCircle },
];

const systemOptions: DropdownOption[] = [
  { value: "همه", label: "سامانه: همه", icon: ListFilter },
  { value: "فعال", label: "فعال", icon: CheckCircle2 },
  { value: "غیرفعال", label: "غیرفعال", icon: XCircle },
  { value: "در حال نصب", label: "در حال نصب", icon: Clock },
];

export default function CustomersTable() {
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [q, setQ] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [packageFilter, setPackageFilter] = useState<string>("همه");
  const [paymentFilter, setPaymentFilter] = useState<string>("همه");
  const [systemFilter, setSystemFilter] = useState<string>("همه");
  const [sortKey, setSortKey] = useState<string>("purchaseDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [packageOptions, setPackageOptions] = useState<DropdownOption[]>([
    { value: "همه", label: "پکیج: همه", icon: ListFilter },
  ]);

  useEffect(() => {
    const loadPackages = async () => {
      try {
        const result = await packagesApi.getAll();
        if (result.success && result.data) {
          const options: DropdownOption[] = [
            { value: "همه", label: "پکیج: همه", icon: ListFilter },
            ...result.data.map((pkg: any) => ({
              value: pkg.name,
              label: pkg.name,
            })),
          ];
          setPackageOptions(options);
        }
      } catch {}
    };
    loadPackages();
  }, []);

  const PAYMENT_LABELS: Record<string, string> = {
    paid: "پرداخت شده",
    pending: "در انتظار",
    failed: "ناموفق",
    expired: "منقضی شده",
  };

  const STATUS_LABELS: Record<string, string> = {
    active: "فعال",
    inactive: "غیرفعال",
    banned: "مسدود",
  };

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/admin-customers", { cache: "no-store" });
      const users = await res.json();

      if (!res.ok) {
        throw new Error(users?.message || "خطا در دریافت اطلاعات");
      }

      let mapped: CustomerData[] = (Array.isArray(users) ? users : []).map(
        (u: any) => ({
          id: u.id,
          name: `${u.firstName || ""} ${u.familyName || ""}`.trim(),
          slug: u.id,
          email: u.email || "",
          mobile: u.mobile || "",
          personType: u.personType === "legal" ? "حقوقی" : "حقیقی",
          companyName: u.companyName || u.businessName || "",
          websiteUrl: "",
          package: u.plan?.name || "",
          packagePrice: u.planPrice || 0,
          purchaseDate: u.planStartDate || u.createdAt || "",
          activationDate: u.planStartDate || "",
          paymentStatus: PAYMENT_LABELS[u.paymentStatus] || "در انتظار",
          systemStatus: STATUS_LABELS[u.status] || "غیرفعال",
          link: `/customers/${u.id}`,
          avatar_urls: {},
        }),
      );

      // فیلترها (سمت کلاینت، چون بکند یوزر لیست کامل را برمی‌گرداند)
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        mapped = mapped.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.mobile.includes(q) ||
            c.email.toLowerCase().includes(q),
        );
      }
      if (packageFilter !== "همه") {
        mapped = mapped.filter((c) => c.package === packageFilter);
      }
      if (paymentFilter !== "همه") {
        mapped = mapped.filter((c) => c.paymentStatus === paymentFilter);
      }
      if (systemFilter !== "همه") {
        mapped = mapped.filter((c) => c.systemStatus === systemFilter);
      }

      mapped.sort((a: any, b: any) => {
        const av = a[sortKey] ?? "";
        const bv = b[sortKey] ?? "";
        if (av < bv) return sortDir === "asc" ? -1 : 1;
        if (av > bv) return sortDir === "asc" ? 1 : -1;
        return 0;
      });

      const totalCount = mapped.length;
      const start = (currentPage - 1) * PAGE_SIZE;
      const pageItems = mapped.slice(start, start + PAGE_SIZE);

      setCustomers(pageItems);
      setTotal(totalCount);
      setTotalPages(Math.max(1, Math.ceil(totalCount / PAGE_SIZE)));
    } catch (err: any) {
      setCustomers([]);
      setTotal(0);
      setTotalPages(1);
      setError(err?.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    searchQuery,
    packageFilter,
    paymentFilter,
    systemFilter,
    sortKey,
    sortDir,
  ]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, packageFilter, paymentFilter, systemFilter]);

  const handleSort = (key: string) => {
    setCurrentPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("asc");
  };

  const handleSearchClick = () => {
    setCurrentPage(1);
    setSearchQuery(q.trim());
  };
  const handleClearSearch = () => {
    setQ("");
    setSearchQuery("");
    setCurrentPage(1);
  };

  const exportCSV = () => {
    const header = [
      "شناسه",
      "نام",
      "نوع",
      "موبایل",
      "ایمیل",
      "وب‌سایت",
      "پکیج",
      "تاریخ خرید",
      "پرداخت",
      "سامانه",
    ];
    const rows = customers.map((r) => [
      r.id,
      r.name,
      r.personType,
      r.mobile,
      r.email,
      r.websiteUrl,
      r.package,
      fmtDate(r.purchaseDate),
      r.paymentStatus,
      r.systemStatus,
    ]);
    const csvBody = [header, ...rows]
      .map((row) =>
        row.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csvBody], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "customers-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleCount = customers.length;
  const from = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = total === 0 ? 0 : from + visibleCount - 1;

  if (loading && customers.length === 0) {
    return (
      <div className="flex h-64 w-full items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-[#1e1e1e]/50 dark:bg-[#161616]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#3b82f6]" />
          <span className="text-sm text-gray-500">
            در حال دریافت مشتریان...
          </span>
        </div>
      </div>
    );
  }

  if (error && customers.length === 0) {
    return (
      <div className="flex h-64 w-full items-center justify-center rounded-xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-900/10">
        <div className="flex flex-col items-center gap-3">
          <AlertCircle className="h-8 w-8 text-red-500" />
          <span className="text-sm text-red-600 dark:text-red-400">
            {error}
          </span>
          <Button onClick={fetchCustomers} variant="danger" hideIcon className="px-4 py-2">
            تلاش مجدد
          </Button>
        </div>
      </div>
    );
  }

  return (
    <section className="flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[#1e1e1e]/50 dark:bg-[#161616]">
      {/* Filters */}
      <div className="flex flex-col gap-4 border-b border-gray-200 px-5 py-5 dark:border-[#1e1e1e]/50">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-44">
            <CustomDropdown
              options={packageOptions}
              value={packageFilter}
              onChange={(val) => setPackageFilter(val as string)}
              placeholder="انتخاب پکیج"
              label=""
            />
          </div>
          <div className="w-44">
            <CustomDropdown
              options={paymentOptions}
              value={paymentFilter}
              onChange={(val) => setPaymentFilter(val as string)}
              placeholder="وضعیت پرداخت"
              label=""
            />
          </div>
          <div className="w-44">
            <CustomDropdown
              options={systemOptions}
              value={systemFilter}
              onChange={(val) => setSystemFilter(val as string)}
              placeholder="وضعیت سامانه"
              label=""
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="relative h-[42px]">
              <input
                dir="rtl"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearchClick();
                }}
                placeholder="جستجو (نام، موبایل، سایت...)"
                className="h-full w-72 rounded-xl border border-gray-200 bg-white px-3 pr-10 text-[13px] outline-none transition-all placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-600"
              />
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>
            <Button onClick={handleSearchClick} variant="primary" hideIcon className="flex h-[42px] items-center gap-2 px-4">
              <Search size={16} />
              <span>جستجو</span>
            </Button>
            {(q || searchQuery) && (
              <Button onClick={handleClearSearch} variant="primary" hideIcon className="flex h-[42px] items-center gap-2 border px-4 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-300 dark:hover:bg-[#1e1e1e]">
                پاک کردن
              </Button>
            )}
          </div>
          <Button onClick={exportCSV} disabled={customers.length === 0} variant="success" hideIcon className="flex h-[42px] items-center gap-2 px-3">
            <Download className="h-4 w-4" />
            <span>خروجی CSV</span>
          </Button>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          در هر صفحه {formatNumber(PAGE_SIZE)} رکورد نمایش داده می‌شود.
        </div>
      </div>

      {/* Table */}
      <div className="relative w-full overflow-x-auto">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-sm dark:bg-[#161616]/50">
            <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
          </div>
        )}

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-[13px] dark:border-[#1e1e1e]/50 dark:bg-[#1e1e1e]/30">
              {[
                { key: "name", label: "مشتری" },
                { key: "personType", label: "نوع" },
                { key: "package", label: "پکیج" },
                { key: "purchaseDate", label: "تاریخ خرید" },
                { key: "websiteUrl", label: "وب‌سایت" },
                { key: "paymentStatus", label: "پرداخت" },
                { key: "systemStatus", label: "سامانه" },
              ].map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className="cursor-pointer select-none px-4 py-3 text-right font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-[#3b82f6] dark:text-gray-400 dark:hover:bg-[#1e1e1e]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {col.label}
                    {sortKey === col.key && (
                      <span className="text-[11px]">
                        {sortDir === "asc" ? "▲" : "▼"}
                      </span>
                    )}
                  </span>
                </th>
              ))}
              <th className="px-4 py-3 text-right font-medium text-gray-600 dark:text-gray-400">
                جزئیات
              </th>
            </tr>
          </thead>

          <tbody className="text-[13px]">
            {customers.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-6 py-12 text-center text-gray-500"
                >
                  هیچ مشتری یافت نشد
                </td>
              </tr>
            ) : (
              customers.map((row) => {
                const avatar =
                  row.avatar_urls?.["48"] ||
                  row.avatar_urls?.["64"] ||
                  DEFAULT_AVATAR;
                const isLegal = row.personType === "حقوقی";

                return (
                  <tr
                    key={row.id}
                    className="border-b border-gray-100 transition-colors hover:bg-gray-50 dark:border-[#1e1e1e]/50 dark:hover:bg-[#1e1e1e]/30"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={avatar}
                          alt={row.name}
                          className="h-9 w-9 rounded-full object-cover ring-1 ring-gray-100 dark:ring-[#1e1e1e] flex-shrink-0"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-medium text-gray-900 dark:text-white truncate">
                            {row.name || "—"}
                          </span>
                          {isLegal && row.companyName && (
                            <span className="text-[11px] text-[#8b5cf6] dark:text-[#a78bfa] font-medium truncate">
                              {row.companyName}
                            </span>
                          )}
                          {/* 🔥 شماره موبایل برای افراد حقیقی زیر اسم */}
                          {!isLegal && row.mobile && (
                            <span
                              className="text-[11px] text-gray-400 flex items-center gap-1"
                              dir="ltr"
                            >
                              <Smartphone size={10} />
                              {row.mobile}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          isLegal
                            ? "border-[#8b5cf6]/30 bg-[#8b5cf6]/10 text-[#8b5cf6]"
                            : "border-[#3b82f6]/30 bg-[#3b82f6]/10 text-[#3b82f6]"
                        }`}
                      >
                        {isLegal ? (
                          <Building size={11} />
                        ) : (
                          <UserCircle size={11} />
                        )}
                        {row.personType}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          row.package.includes("حرفه")
                            ? "border-[#8b5cf6]/30 bg-[#8b5cf6]/10 text-[#8b5cf6]"
                            : row.package.includes("استاندارد")
                              ? "border-[#3b82f6]/30 bg-[#3b82f6]/10 text-[#3b82f6]"
                              : "border-[#10b981]/30 bg-[#10b981]/10 text-[#10b981]"
                        }`}
                      >
                        {row.package || "—"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                      {fmtDate(row.purchaseDate)}
                    </td>

                    <td className="px-4 py-3">
                      {row.websiteUrl ? (
                        <a
                          href={normalizeWebsiteUrl(row.websiteUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-[12px] text-gray-600 hover:text-gray-800 hover:underline dark:text-gray-400 dark:hover:text-gray-200"
                        >
                          <Globe size={12} />
                          <span dir="ltr">
                            {row.websiteUrl.length > 20
                              ? row.websiteUrl.slice(0, 20) + "..."
                              : row.websiteUrl}
                          </span>
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          row.paymentStatus === "پرداخت شده"
                            ? "border-[#10b981]/30 bg-[#10b981]/10 text-[#10b981]"
                            : row.paymentStatus === "در انتظار"
                              ? "border-[#f59e0b]/30 bg-[#f59e0b]/10 text-[#f59e0b]"
                              : row.paymentStatus === "استرداد"
                                ? "border-[#8b5cf6]/30 bg-[#8b5cf6]/10 text-[#8b5cf6]"
                                : "border-[#ef4444]/30 bg-[#ef4444]/10 text-[#ef4444]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            row.paymentStatus === "پرداخت شده"
                              ? "bg-[#10b981]"
                              : row.paymentStatus === "در انتظار"
                                ? "bg-[#f59e0b]"
                                : row.paymentStatus === "استرداد"
                                  ? "bg-[#8b5cf6]"
                                  : "bg-[#ef4444]"
                          }`}
                        />
                        {row.paymentStatus}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          row.systemStatus === "فعال"
                            ? "border-[#10b981]/30 bg-[#10b981]/10 text-[#10b981]"
                            : row.systemStatus === "در حال نصب"
                              ? "border-[#3b82f6]/30 bg-[#3b82f6]/10 text-[#3b82f6]"
                              : "border-gray-400/30 bg-gray-400/10 text-gray-600"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            row.systemStatus === "فعال"
                              ? "bg-[#10b981]"
                              : row.systemStatus === "در حال نصب"
                                ? "bg-[#3b82f6] animate-pulse"
                                : "bg-gray-400"
                          }`}
                        />
                        {row.systemStatus}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <Link
                        href={`/customers/${row.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-all hover:border-[#3b82f6] hover:text-[#3b82f6] dark:border-[#1e1e1e]/50 dark:bg-[#161616] dark:text-gray-400 dark:hover:border-[#3b82f6] dark:hover:text-[#3b82f6]"
                      >
                        <Eye size={14} />
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 🔥 Pagination - Dark Mode Fixed */}
      <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-200 bg-gray-50 px-5 py-3 sm:flex-row dark:border-[#1e1e1e]/50 dark:bg-[#1e1e1e]/30">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          نمایش {formatNumber(from)} تا {formatNumber(to)} از{" "}
          {formatNumber(total)} مشتری
        </span>

        <div className="flex items-center gap-2">
          <Button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1 || loading} variant="primary" size="icon" hideIcon className="flex h-8 w-8 items-center justify-center border dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-400 dark:hover:bg-[#1e1e1e] dark:hover:text-white dark:disabled:opacity-30">
            <ChevronRight size={16} />
          </Button>

          {Array.from({ length: totalPages }, (_, i) => {
            const page = i + 1;
            const isActive = currentPage === page;

            return (
              <Button key={page} onClick={() => setCurrentPage(page)} disabled={loading} className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-all ${ isActive ? "bg-[#3b82f6] text-white shadow-md dark:shadow-[#3b82f6]/30" : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-400 dark:hover:bg-[#1e1e1e] dark:hover:text-white" }`} variant="secondary" hideIcon>
                {page.toLocaleString("fa-IR")}
              </Button>
            );
          })}

          <Button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || loading} variant="primary" size="icon" hideIcon className="flex h-8 w-8 items-center justify-center border dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-400 dark:hover:bg-[#1e1e1e] dark:hover:text-white dark:disabled:opacity-30">
            <ChevronLeft size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
