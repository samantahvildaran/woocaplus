"use client";
import Button from "@/components/ui/Button";

import Link from "next/link";
import React, { useMemo, useState, useEffect } from "react";
import {
  Gift,
  Clock,
  CheckCircle2,
  XCircle,
  ListFilter,
  Package,
  FolderTree,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  List,
  Calendar,
  Users,
  ShoppingCart,
  TrendingUp,
  Tag,
  Cake,
  RotateCcw,
  UserRoundCheck,
} from "lucide-react";

import {
  type CampaignRow,
  type CampaignStatus,
  type CampaignType,
} from "@/data/campaigns";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import { useTheme } from "@/theme/ThemeContext";
import ExportReportModal from "./ExportReportModal";
import WidgetChartBars from "@/components/widgets/WidgetChartBars";
import CampaignTypeBadge from "./CampaignTypeBadge";
import CampaignStatusBadge from "./CampaignStatusBadge";
import CampaignTagsList from "./CampaignTagsList";
import CampaignActionsMenu from "./CampaignActionsMenu";
import CampaignsTableFilters from "./CampaignsTableFilters";
import CampaignsTableFooter from "./CampaignsTableFooter";
import { clubApi } from "@/lib/club-api";
import { SkeletonTable } from "@/components/ui/Skeleton";
import ConfirmModal from "@/components/ui/ConfirmModal";

const toFa = (n: number) => n.toLocaleString("fa-IR");
const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fa-IR") : "—";
const fmtRate = (r: number) => `${(r * 100).toFixed(1)}٪`;
const fmtCurrency = (n?: number) => (n ? `${toFa(n)} تومان` : "—");
const rewardGrantCount = (campaign: CampaignRow) =>
  Number(campaign.stats?.grantCount ?? campaign.totalPurchases ?? 0);

type SortKey = keyof Pick<
  CampaignRow,
  | "name"
  | "type"
  | "status"
  | "startAt"
  | "endAt"
  | "participantsTotal"
  | "conversionRate"
  | "totalPurchases"
  | "totalDiscountAmount"
>;

type ViewMode = "table" | "chart";

const products = ["همه محصولات"];

const categories = ["همه دسته‌بندی‌ها"];

const typeOptions: DropdownOption[] = [
  { value: "همه", label: "نوع: همه", icon: ListFilter },
  { value: "خوش‌آمدگویی", label: "خوش‌آمدگویی", icon: Gift },
  { value: "بازگشت مشتری", label: "بازگشت مشتری", icon: RotateCcw },
  { value: "تولد", label: "تولد", icon: Cake },
  { value: "سبد رهاشده", label: "سبد رهاشده", icon: ShoppingCart },
  { value: "دعوت دوستان", label: "دعوت دوستان", icon: Users },
  { value: "تکمیل پروفایل", label: "تکمیل پروفایل", icon: UserRoundCheck },
];

const statusOptions: DropdownOption[] = [
  { value: "همه", label: "وضعیت: همه", icon: ListFilter },
  { value: "فعال", label: "فعال", icon: CheckCircle2 },
  { value: "زمان‌بندی", label: "زمان‌بندی", icon: Clock },
  { value: "تمام‌شده", label: "تمام‌شده", icon: CheckCircle2 },
  { value: "متوقف", label: "متوقف", icon: XCircle },
];

const productOptions: DropdownOption[] = products.map((p) => ({
  value: p,
  label: p,
  icon: Package,
}));

const categoryOptions: DropdownOption[] = categories.map((c) => ({
  value: c,
  label: c,
  icon: FolderTree,
}));

const PAGE_SIZE_OPTIONS = [5, 10, 15, 20, 25];

const pageSizeOptions: DropdownOption[] = PAGE_SIZE_OPTIONS.map((size) => ({
  value: String(size),
  label: `${toFa(size)} ردیف`,
  icon: List,
}));

export default function CampaignsTable() {
  const { themeName } = useTheme();
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [type, setType] = useState<CampaignType | "همه">("همه");
  const [status, setStatus] = useState<CampaignStatus | "همه">("همه");
  const [product, setProduct] = useState("همه محصولات");
  const [category, setCategory] = useState("همه دسته‌بندی‌ها");
  const [sortKey, setSortKey] = useState<SortKey>("startAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [showReportModal, setShowReportModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CampaignRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loaderColor = themeName === "dark" ? "text-white" : "text-brand";

  const reloadCampaigns = async () => {
    const payload = (await clubApi.campaignsOverview()) as {
      campaigns?: CampaignRow[];
    };
    setCampaigns(Array.isArray(payload?.campaigns) ? payload.campaigns : []);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingList(true);
        setLoadError(null);
        const payload = (await clubApi.campaignsOverview()) as {
          campaigns?: CampaignRow[];
        };
        if (!cancelled)
          setCampaigns(
            Array.isArray(payload?.campaigns) ? payload.campaigns : [],
          );
      } catch (e: any) {
        if (!cancelled) {
          setLoadError(e.message || "خطا در دریافت کمپین‌ها");
          setCampaigns([]);
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleStatus = async (row: CampaignRow) => {
    try {
      const next =
        row.rawStatus === "active" || row.status === "فعال"
          ? "paused"
          : "active";
      await clubApi.updateCampaign(row.id, { status: next });
      await reloadCampaigns();
    } catch (e: any) {
      setLoadError(e.message || "تغییر وضعیت ناموفق بود");
    }
  };

  const handleCopy = async (row: CampaignRow) => {
    try {
      const start = new Date();
      const end = new Date(Date.now() + 7 * 86400000);
      const created = (await clubApi.createCampaign({
        title: `${row.name} (کپی)`,
        type: row.rawType || "festival",
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        description: row.description || undefined,
        status: "draft",
        metadata: row.metadata || undefined,
      })) as { id: string };
      await reloadCampaigns();
      window.location.href = `/campaigns/${created.id}/edit`;
    } catch (e: any) {
      setLoadError(e.message || "کپی کمپین ناموفق بود");
    }
  };

  const handleDeleteRequest = (row: CampaignRow) => {
    setDeleteTarget(row);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await clubApi.deleteCampaign(deleteTarget.id);
      setDeleteTarget(null);
      await reloadCampaigns();
    } catch (e: any) {
      setLoadError(e.message || "حذف کمپین ناموفق بود");
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    setIsSearching(true);
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setIsSearching(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQ, type, status, product, category, pageSize]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const filteredData = useMemo(() => {
    const qn = debouncedQ.trim().toLowerCase();
    let result = campaigns.filter((r) => {
      const okType = type === "همه" ? true : r.type === type;
      const okStatus = status === "همه" ? true : r.status === status;
      const okProduct =
        product === "همه محصولات"
          ? true
          : (r.products || []).length === 0
            ? true
            : (r.products || []).includes(product);
      const okCategory =
        category === "همه دسته‌بندی‌ها"
          ? true
          : (r.categories || []).length === 0
            ? true
            : (r.categories || []).includes(category);
      const hay =
        `${r.id} ${r.name} ${r.subtitle} ${r.type} ${r.status} ${(r.products || []).join(" ")} ${(r.categories || []).join(" ")}`.toLowerCase();
      const okQ = qn ? hay.includes(qn) : true;
      return okType && okStatus && okProduct && okCategory && okQ;
    });

    result.sort((a, b) => {
      const va = a[sortKey] as any;
      const vb = b[sortKey] as any;
      let res = 0;
      if (typeof va === "number" && typeof vb === "number") res = va - vb;
      else res = String(va ?? "").localeCompare(String(vb ?? ""), "fa");
      return sortDir === "asc" ? res : -res;
    });

    return result;
  }, [campaigns, debouncedQ, type, status, product, category, sortKey, sortDir]);

  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const displayData = filteredData.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(totalPages);
  const goToPrevPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  const getPageNumbers = () => {
    const pages: (number | "...")[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const chartData = useMemo(() => {
    return filteredData.slice(0, 30).map((c) => ({
      name: c.name.length > 10 ? c.name.slice(0, 10) + "..." : c.name,
      participants: c.participantsTotal,
      purchases: rewardGrantCount(c),
    }));
  }, [filteredData]);

  const totalParticipants = useMemo(() => {
    return filteredData.reduce((sum, c) => sum + c.participantsTotal, 0);
  }, [filteredData]);

  const tableColumns = [
    { key: "name", label: "نام کمپین" },
    { key: "type", label: "نوع" },
    { key: "status", label: "وضعیت" },
    { key: "startAt", label: "شروع" },
    { key: "endAt", label: "پایان" },
    { key: "participantsTotal", label: "دریافت‌کننده" },
    { key: "conversionRate", label: "نرخ تبدیل" },
    { key: "totalPurchases", label: "پاداش اعطا شده" },
    { key: "totalDiscountAmount", label: "مبلغ تخفیف" },
  ] as const;

  return (
    <>
      {loadError && (
        <div className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {loadError}
        </div>
      )}
      {loadingList && (
        <div className="mb-4">
          <SkeletonTable rows={8} cols={6} withToolbar withAvatar />
        </div>
      )}
      <section className="flex flex-col rounded-xl border border-border-base bg-bg-panel-alt text-text-primary shadow-sm">
        <CampaignsTableFilters
          type={type}
          setType={setType}
          status={status}
          setStatus={setStatus}
          product={product}
          setProduct={setProduct}
          category={category}
          setCategory={setCategory}
          searchQuery={q}
          setSearchQuery={setQ}
          isSearching={isSearching}
          viewMode={viewMode}
          setViewMode={setViewMode}
          onExportClick={() => setShowReportModal(true)}
          typeOptions={typeOptions}
          statusOptions={statusOptions}
          productOptions={productOptions}
          categoryOptions={categoryOptions}
          loaderColor={loaderColor}
        />

        <div className="relative w-full">
          {isSearching && (
            <div className="absolute inset-0 z-10 overflow-hidden bg-bg-panel-alt/95 backdrop-blur-[1px]">
              <SkeletonTable
                rows={8}
                cols={6}
                dense
                className="rounded-none border-0 shadow-none"
              />
            </div>
          )}

          {viewMode === "table" ? (
            <div className="">
              <div className="hidden min-w-full overflow-x-auto md:block">
                <table className="w-full border-collapse table-fixed">
                  <thead>
                    <tr className="border-b border-border-base bg-bg-header-alt text-[13px]">
                      {tableColumns.map((col) => (
                        <th
                          key={col.key}
                          onClick={() => handleSort(col.key as SortKey)}
                          className="cursor-pointer select-none whitespace-nowrap px-3 py-4 text-right font-medium text-text-secondary transition-colors hover:bg-bg-brand-soft hover:text-brand"
                        >
                          <span className="inline-flex items-center gap-1">
                            {col.label}
                            {sortKey === col.key && (
                              <span className="text-[11px] text-brand">
                                {sortDir === "asc" ? "▲" : "▼"}
                              </span>
                            )}
                          </span>
                        </th>
                      ))}
                      <th className="w-24 px-3 py-4 text-right font-medium text-text-secondary">
                        محصولات
                      </th>
                      <th className="w-24 px-3 py-4 text-right font-medium text-text-secondary">
                        دسته‌بندی
                      </th>
                      <th className="w-16 px-3 py-4 text-center font-medium text-text-secondary">
                        عملیات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-[14px]">
                    {displayData.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-border-row transition-colors hover:bg-bg-brand-soft"
                      >
                        <td className="px-3 py-4">
                          <Link href={row.href} className="block">
                            <div className="truncate font-medium text-text-primary transition-colors hover:text-brand">
                              {row.name}
                            </div>
                            <div className="mt-0.5 truncate text-[12px] text-text-muted">
                              {row.subtitle}
                            </div>
                          </Link>
                        </td>
                        <td className="px-3 py-4">
                          <CampaignTypeBadge type={row.type} />
                        </td>
                        <td className="px-3 py-4">
                          <CampaignStatusBadge status={row.status} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-[13px] text-text-muted">
                          {fmtDate(row.startAt)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-[13px] text-text-muted">
                          {fmtDate(row.endAt)}
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex flex-col">
                            <span className="font-medium text-text-primary">
                              {toFa(row.participantsTotal)}
                            </span>
                            <span className="text-[12px] text-text-muted">
                              +{toFa(row.participantsToday)} امروز
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-4 font-medium text-text-primary">
                          {fmtRate(row.conversionRate)}
                        </td>
                        <td className="px-3 py-4 text-[13px] text-text-primary">
                          {toFa(rewardGrantCount(row))}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-[13px] text-text-primary">
                          {row.totalDiscountAmount
                            ? fmtCurrency(row.totalDiscountAmount)
                            : "—"}
                        </td>
                        <td className="px-3 py-4">
                          <CampaignTagsList
                            items={row.products}
                            variant="product"
                            emptyText="همه"
                            maxShow={1}
                          />
                        </td>
                        <td className="px-3 py-4">
                          <CampaignTagsList
                            items={row.categories}
                            variant="category"
                            emptyText="همه"
                            maxShow={1}
                          />
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex justify-center">
                            <CampaignActionsMenu
                              campaignId={row.id}
                              campaignHref={row.href}
                              status={row.status}
                              onStop={() => handleToggleStatus(row)}
                              onCopy={() => handleCopy(row)}
                              onDelete={() => handleDeleteRequest(row)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                    {displayData.length === 0 && !isSearching && (
                      <tr>
                        <td
                          colSpan={12}
                          className="px-4 py-12 text-center text-[14px] text-text-muted"
                        >
                          نتیجه‌ای یافت نشد
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
                {displayData.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-col gap-4 rounded-xl border border-border-row bg-bg-panel p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex flex-col gap-1">
                        <Link href={row.href}>
                          <span className="font-medium text-text-primary transition-colors hover:text-brand">
                            {row.name}
                          </span>
                        </Link>
                        <span className="text-xs text-text-muted">
                          {row.subtitle}
                        </span>
                      </div>
                      <CampaignActionsMenu
                        campaignId={row.id}
                        campaignHref={row.href}
                        status={row.status}
                        onStop={() => handleToggleStatus(row)}
                        onCopy={() => handleCopy(row)}
                        onDelete={() => handleDeleteRequest(row)}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <CampaignStatusBadge status={row.status} />
                      <CampaignTypeBadge type={row.type} />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[13px]">
                      <div className="flex flex-col gap-1 rounded-lg bg-bg-main p-2">
                        <span className="flex items-center gap-1.5 text-text-muted">
                          <Calendar size={14} /> شروع
                        </span>
                        <span className="font-medium text-text-primary">
                          {fmtDate(row.startAt)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 rounded-lg bg-bg-main p-2">
                        <span className="flex items-center gap-1.5 text-text-muted">
                          <Calendar size={14} /> پایان
                        </span>
                        <span className="font-medium text-text-primary">
                          {fmtDate(row.endAt)}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1 rounded-lg bg-bg-main p-2">
                        <span className="flex items-center gap-1.5 text-text-muted">
                          <Users size={14} /> شرکت‌کنندگان
                        </span>
                        <span className="font-medium text-text-primary">
                          {toFa(row.participantsTotal)}
                          <span className="mr-1 text-[11px] text-text-muted">
                            (+{toFa(row.participantsToday)})
                          </span>
                        </span>
                      </div>

                      <div className="flex flex-col gap-1 rounded-lg bg-bg-main p-2">
                        <span className="flex items-center gap-1.5 text-text-muted">
                          <TrendingUp size={14} /> نرخ تبدیل
                        </span>
                        <span className="font-medium text-text-primary">
                          {fmtRate(row.conversionRate)}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1 rounded-lg bg-bg-main p-2">
                        <span className="flex items-center gap-1.5 text-text-muted">
                          <ShoppingCart size={14} /> پاداش اعطا شده
                        </span>
                        <span className="font-medium text-text-primary">
                          {toFa(rewardGrantCount(row))}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1 rounded-lg bg-bg-main p-2">
                        <span className="flex items-center gap-1.5 text-text-muted">
                          <Tag size={14} /> مبلغ تخفیف
                        </span>
                        <span className="font-medium text-text-primary">
                          {row.totalDiscountAmount
                            ? fmtCurrency(row.totalDiscountAmount)
                            : "—"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-border-base pt-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-muted">
                          محصولات:
                        </span>
                        <CampaignTagsList
                          items={row.products}
                          variant="product"
                          emptyText="همه"
                          maxShow={2}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-muted">
                          دسته‌بندی:
                        </span>
                        <CampaignTagsList
                          items={row.categories}
                          variant="category"
                          emptyText="همه"
                          maxShow={2}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {displayData.length === 0 && !isSearching && (
                  <div className="flex flex-col items-center justify-center py-12 text-text-muted">
                    <span className="text-sm">نتیجه‌ای یافت نشد</span>
                  </div>
                )}
              </div>

              {totalItems > 0 && (
                <div className="relative z-10 flex flex-col gap-4 border-t border-border-base bg-bg-panel-alt px-5 py-4 md:flex-row md:items-center md:justify-between">
                  <div className="relative z-20 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <span className="text-center text-[13px] text-text-muted sm:text-right">
                      نمایش {toFa(startIndex + 1)} تا {toFa(endIndex)} از{" "}
                      {toFa(totalItems)} رکورد
                    </span>
                    <div className="flex items-center justify-center gap-2 sm:justify-start">
                      <span className="text-[13px] text-text-muted">
                        تعداد در صفحه:
                      </span>
                      <div className="relative z-30 w-32">
                        <CustomDropdown
                          options={pageSizeOptions}
                          value={String(pageSize)}
                          onChange={(val) => setPageSize(Number(val))}
                          placeholder="انتخاب تعداد"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1">
                    <Button onClick={goToFirstPage} disabled={currentPage === 1} title="صفحه اول" variant="primary" size="icon" hideIcon className="flex h-9 w-9 items-center justify-center">
                      <ChevronsRight
                        size={16}
                        className="text-text-muted hover:text-brand"
                      />
                    </Button>

                    <Button onClick={goToPrevPage} disabled={currentPage === 1} title="صفحه قبل" variant="primary" size="icon" hideIcon className="flex h-9 w-9 items-center justify-center">
                      <ChevronRight
                        size={16}
                        className="text-text-muted hover:text-brand"
                      />
                    </Button>

                    <div className="hidden items-center gap-1 sm:flex">
                      {getPageNumbers().map((page, index) =>
                        page === "..." ? (
                          <span
                            key={`ellipsis-${index}`}
                            className="flex h-9 w-9 items-center justify-center text-[13px] text-text-muted"
                          >
                            ...
                          </span>
                        ) : (
                          <button key={page} onClick={() => goToPage(page as number)} className={`flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2 text-[13px] font-medium transition-all ${ currentPage === page ? "border-brand bg-brand text-white shadow-lg shadow-brand/30" : "border-border-base bg-bg-panel text-text-muted hover:border-brand hover:bg-bg-brand-soft hover:text-brand" }`}>
                            {toFa(page as number)}
                          </button>
                        ),
                      )}
                    </div>
                    <div className="flex items-center justify-center sm:hidden">
                      <span className="mx-2 text-[13px] font-medium text-text-primary">
                        {toFa(currentPage)} / {toFa(totalPages)}
                      </span>
                    </div>

                    <Button onClick={goToNextPage} disabled={currentPage === totalPages} title="صفحه بعد" variant="primary" size="icon" hideIcon className="flex h-9 w-9 items-center justify-center">
                      <ChevronLeft
                        size={16}
                        className="text-text-muted hover:text-brand"
                      />
                    </Button>

                    <Button onClick={goToLastPage} disabled={currentPage === totalPages} title="صفحه آخر" variant="primary" size="icon" hideIcon className="flex h-9 w-9 items-center justify-center">
                      <ChevronsLeft
                        size={16}
                        className="text-text-muted hover:text-brand"
                      />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 md:p-6">
              <div id="campaign-chart-container">
                <WidgetChartBars
                  title="مقایسه دریافت‌کنندگان و پاداش‌های اعطا شده"
                  totalText="کل دریافت‌کنندگان"
                  totalValue={totalParticipants}
                  data={chartData}
                  xKey="name"
                  series={[
                    {
                      key: "participants",
                      label: "دریافت‌کننده",
                      color: "#3b82f6",
                    },
                    { key: "purchases", label: "پاداش", color: "#10b981" },
                  ]}
                  legendsOrder={["first", "second"]}
                />
              </div>
            </div>
          )}
        </div>

        <CampaignsTableFooter
          displayCount={displayData.length}
          totalMatching={totalItems}
        />
      </section>

      <ExportReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        data={filteredData}
        chartData={chartData}
        totalParticipants={totalParticipants}
      />

      <ConfirmModal
        open={!!deleteTarget}
        title="حذف کمپین"
        description={
          deleteTarget
            ? `آیا از حذف کمپین «${deleteTarget.name}» اطمینان دارید؟`
            : "آیا از حذف این کمپین اطمینان دارید؟"
        }
        warning="این عملیات قابل بازگشت نیست و داده‌های مرتبط با کمپین حذف می‌شود."
        confirmText="بله، حذف شود"
        cancelText="انصراف"
        tone="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </>
  );
}
