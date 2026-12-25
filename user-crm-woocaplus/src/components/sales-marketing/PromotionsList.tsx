"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Edit,
  Eye,
  FileText,
  Loader2,
  Percent,
  Power,
  PowerOff,
  Search,
  Trash2,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PromotionActivationSwitch from "@/components/sales-marketing/PromotionActivationSwitch";
import CustomDropdown, {
  type DropdownOption,
} from "@/components/ui/CustomDropdown";
import DeletePromotionModal from "@/components/modals/DeletePromotionModal";
import { SkeletonTable } from "@/components/ui/Skeleton";
import {
  getMembershipLevelLabel,
  promotionTargetLabels,
  type Promotion,
  type PromotionScheduleStatus,
} from "@/data/promotions";
import { formatPromotionDateTime } from "@/lib/promotion-date-time";
import { campaignRowToPromotion } from "@/lib/promotion-mapper";
import { clubApi } from "@/lib/club-api";
import { PROMOTIONS_CHANGED_EVENT } from "@/lib/promotions-storage";

const toFa = (value: number) => value.toLocaleString("fa-IR");

const statusOptions: DropdownOption[] = [
  { value: "all", label: "همه وضعیت‌ها" },
  { value: "active", label: "فعال" },
  { value: "inactive", label: "غیرفعال" },
  { value: "scheduled", label: "زمان‌بندی‌شده" },
  { value: "expired", label: "منقضی یا پایان‌یافته" },
];

const sortOptions: DropdownOption[] = [
  { value: "date-desc", label: "جدیدترین" },
  { value: "date-asc", label: "قدیمی‌ترین" },
  { value: "name-asc", label: "نام (الف - ی)" },
  { value: "name-desc", label: "نام (ی - الف)" },
  { value: "usage-desc", label: "بیشترین استفاده" },
];

function ScheduleBadge({ status }: { status: PromotionScheduleStatus }) {
  if (status === "scheduled") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-info/30 bg-info/10 px-2.5 py-1 text-xs font-medium text-info">
        <Clock size={12} />
        زمان‌بندی‌شده
      </span>
    );
  }

  if (status === "running") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
        <CalendarCheck2 size={12} />
        در بازه اجرا
      </span>
    );
  }

  if (status === "ended") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-text-muted/30 bg-text-muted/10 px-2.5 py-1 text-xs font-medium text-text-muted">
        <XCircle size={12} />
        پایان‌یافته
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-text-muted/30 bg-text-muted/10 px-2.5 py-1 text-xs font-medium text-text-muted">
      <XCircle size={12} />
      منقضی‌شده
    </span>
  );
}

export default function PromotionsList() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");
  const [isSearching, setIsSearching] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [toggleLoadingId, setToggleLoadingId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(
    null,
  );

  const pageSize = 6;

  const load = async () => {
    setListLoading(true);
    setListError("");

    try {
      const rows = await clubApi.listCampaigns();
      setPromotions(
        rows
          .filter((row) => row.rawType === "promotion")
          .map(campaignRowToPromotion),
      );
    } catch (error) {
      setListError(
        error instanceof Error
          ? error.message
          : "دریافت پروموشن‌ها ناموفق بود.",
      );
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    void load();

    const onChange = () => {
      void load();
    };

    window.addEventListener(PROMOTIONS_CHANGED_EVENT, onChange);
    return () => {
      window.removeEventListener(PROMOTIONS_CHANGED_EVENT, onChange);
    };
  }, []);

  useEffect(() => {
    setIsSearching(true);
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setIsSearching(false);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, statusFilter, sortBy]);

  const handleActivationChange = async (
    promotion: Promotion,
    enabled: boolean,
  ) => {
    const currentlyEnabled = promotion.activationStatus === "active";
    if (currentlyEnabled === enabled) return;

    setToggleLoadingId(promotion.id);
    setListError("");

    try {
      const response = await clubApi.setCampaignActivation(
        promotion.id,
        enabled,
      );

      setPromotions((current) =>
        current.map((item) =>
          item.id === promotion.id ? campaignRowToPromotion(response) : item,
        ),
      );
    } catch (error) {
      setListError(
        error instanceof Error
          ? error.message
          : "تغییر وضعیت پروموشن ناموفق بود.",
      );
    } finally {
      setToggleLoadingId(null);
    }
  };

  const openDeleteModal = (promotion: Promotion) => {
    setSelectedPromotion(promotion);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedPromotion(null);
  };

  const handleDelete = async () => {
    if (!selectedPromotion) return;

    try {
      await clubApi.deleteCampaign(selectedPromotion.id);
      setPromotions((current) =>
        current.filter((promotion) => promotion.id !== selectedPromotion.id),
      );
      closeDeleteModal();
    } catch (error) {
      setListError(
        error instanceof Error ? error.message : "حذف پروموشن ناموفق بود.",
      );
    }
  };

  const filteredAndSortedPromotions = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    const filtered = promotions.filter((promotion) => {
      const matchesSearch =
        !query ||
        promotion.name.toLowerCase().includes(query) ||
        promotion.description.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" &&
          promotion.activationStatus === "active") ||
        (statusFilter === "inactive" &&
          promotion.activationStatus === "inactive") ||
        (statusFilter === "scheduled" &&
          promotion.scheduleStatus === "scheduled") ||
        (statusFilter === "expired" &&
          (promotion.scheduleStatus === "expired" ||
            promotion.scheduleStatus === "ended"));

      return matchesSearch && matchesStatus;
    });

    filtered.sort((left, right) => {
      switch (sortBy) {
        case "date-asc":
          return left.createdAt.localeCompare(right.createdAt);
        case "name-asc":
          return left.name.localeCompare(right.name, "fa");
        case "name-desc":
          return right.name.localeCompare(left.name, "fa");
        case "usage-desc":
          return right.usageCount - left.usageCount;
        case "date-desc":
        default:
          return right.createdAt.localeCompare(left.createdAt);
      }
    });

    return filtered;
  }, [promotions, debouncedSearch, statusFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedPromotions.length / pageSize),
  );

  const paginatedPromotions = filteredAndSortedPromotions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  if (listLoading) {
    return <SkeletonTable rows={5} cols={5} withToolbar />;
  }

  return (
    <>
      <section className="rounded-2xl border border-border-base bg-bg-panel shadow-sm">
        <div className="border-b border-border-base px-6 py-5">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-brand" />
            <h2 className="text-[16px] font-semibold text-text-primary">
              لیست پروموشن‌ها
            </h2>
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
              {toFa(filteredAndSortedPromotions.length)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] max-w-md flex-1">
              <Search
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                size={18}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="جستجو در پروموشن‌ها..."
                className="w-full rounded-xl border border-border-base bg-bg-page py-2.5 pl-10 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
              {isSearching ? (
                <Loader2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand" />
              ) : null}
            </div>

            <div className="w-48">
              <CustomDropdown
                options={statusOptions}
                value={statusFilter}
                onChange={setStatusFilter}
                placeholder="وضعیت"
              />
            </div>

            <div className="w-44">
              <CustomDropdown
                options={sortOptions}
                value={sortBy}
                onChange={setSortBy}
                placeholder="مرتب‌سازی"
              />
            </div>
          </div>
        </div>

        {listError ? (
          <div
            role="alert"
            className="mx-6 mt-4 rounded-lg bg-danger/10 p-3 text-sm text-danger"
          >
            {listError}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
          {paginatedPromotions.map((promotion) => {
            const active = promotion.activationStatus === "active";
            const toggleLoading = toggleLoadingId === promotion.id;

            return (
              <article
                key={promotion.id}
                className="group flex flex-col rounded-xl border border-border-base bg-bg-panel-alt p-4 transition-all hover:border-brand hover:shadow-lg"
              >
                {promotion.imageUrl ? (
                  <div className="mb-4 overflow-hidden rounded-lg">
                    <img
                      src={promotion.imageUrl}
                      alt={promotion.name}
                      className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                ) : null}

                <h3 className="mb-3 line-clamp-1 text-[15px] font-bold text-text-primary">
                  {promotion.name}
                </h3>

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <ScheduleBadge status={promotion.scheduleStatus} />

                  <PromotionActivationSwitch
                    checked={active}
                    loading={toggleLoading}
                    disabled={toggleLoading}
                    size="sm"
                    ariaLabel={`روشن یا خاموش کردن ${promotion.name}`}
                    onCheckedChange={(enabled) => {
                      void handleActivationChange(promotion, enabled);
                    }}
                  />
                </div>

                <p className="mb-4 line-clamp-3 whitespace-pre-wrap break-words text-[13px] leading-6 text-text-secondary">
                  {promotion.description}
                </p>

                <div className="mb-4 space-y-2 rounded-lg border border-border-base bg-bg-page p-3">
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="text-text-muted">نوع تخفیف:</span>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <span className="flex items-center gap-1 font-bold text-text-primary">
                        {promotion.type === "percentage" ? (
                          <Percent size={13} className="text-violet-500" />
                        ) : (
                          <DollarSign size={13} className="text-success" />
                        )}
                        {promotion.type === "percentage"
                          ? `${toFa(promotion.discountPercentage || 0)}٪`
                          : `${toFa(promotion.discountAmount || 0)} تومان`}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-success/10 text-success"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {active ? <Power size={11} /> : <PowerOff size={11} />}
                        {active ? "فعال" : "غیرفعال"}
                      </span>
                    </div>
                  </div>

                  {promotion.minPurchase > 0 ? (
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-text-muted">حداقل خرید:</span>
                      <span className="font-medium text-text-primary">
                        {toFa(promotion.minPurchase)} تومان
                      </span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-text-muted">محدوده:</span>
                    <span className="font-medium text-text-primary">
                      {promotionTargetLabels[promotion.target]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="text-text-muted">اعضا:</span>
                    <span className="line-clamp-1 text-left font-medium text-text-primary">
                      {promotion.membershipLevels
                        .map((level) => getMembershipLevelLabel(level))
                        .join("، ")}
                    </span>
                  </div>
                </div>

                <div className="mb-4 space-y-2 text-[12px]">
                  <div className="flex items-start gap-2 text-text-muted">
                    <Calendar size={14} className="mt-0.5 shrink-0" />
                    <span className="leading-6">
                      {formatPromotionDateTime(promotion.startDate)} تا{" "}
                      {formatPromotionDateTime(promotion.endDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-text-muted">
                    <Users size={14} />
                    <span>
                      {toFa(promotion.usageCount)} استفاده
                      {promotion.usageLimit
                        ? ` از ${toFa(promotion.usageLimit)}`
                        : ""}
                    </span>
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-2">
                  <Button
                    type="button"
                    href={`/sales-marketing/promotions/${promotion.id}`}
                    variant="primary"
                    icon={Eye}
                    className="h-9 flex-1"
                  >
                    مشاهده
                  </Button>

                  <Button
                    type="button"
                    href={`/sales-marketing/promotions/${promotion.id}/edit`}
                    title="ویرایش"
                    aria-label="ویرایش"
                    variant="review"
                    size="icon"
                    icon={Edit}
                  />

                  <Button
                    type="button"
                    title="حذف"
                    aria-label="حذف"
                    onClick={() => openDeleteModal(promotion)}
                    variant="danger"
                    size="icon"
                    icon={Trash2}
                  />
                </div>
              </article>
            );
          })}

          {paginatedPromotions.length === 0 && !isSearching ? (
            <div className="col-span-full py-12 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-text-muted/10">
                <FileText size={32} className="text-text-muted" />
              </div>
              <p className="text-[14px] text-text-muted">پروموشنی یافت نشد</p>
            </div>
          ) : null}
        </div>

        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-border-base px-6 py-4">
            <div className="text-[13px] text-text-muted">
              صفحه {toFa(currentPage)} از {toFa(totalPages)}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                variant="secondary"
                size="icon"
                icon={ChevronRight}
              />

              <Button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={currentPage === totalPages}
                variant="secondary"
                size="icon"
                icon={ChevronLeft}
              />
            </div>
          </div>
        ) : null}
      </section>

      <DeletePromotionModal
        isOpen={showDeleteModal}
        promotion={selectedPromotion}
        onClose={closeDeleteModal}
        onConfirm={handleDelete}
      />
    </>
  );
}
