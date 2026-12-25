// src/components/flash-offers/OffersList.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Calendar,
  Search,
  Eye,
  Power,
  PowerOff,
  Send,
  TrendingUp,
  Zap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import SuccessNotification from "@/components/ui/SuccessNotification";
import ToggleStatusModal from "@/components/flash-offers/ToggleStatusModal";
import {
  type FlashOffer,
  type OfferStatus,
  recipientLabels,
} from "@/data/flashOffers";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const sortOptions: DropdownOption[] = [
  { value: "date-desc", label: "جدیدترین" },
  { value: "date-asc", label: "قدیمی‌ترین" },
  { value: "name-asc", label: "نام (الف - ی)" },
  { value: "name-desc", label: "نام (ی - الف)" },
  { value: "status", label: "وضعیت" },
];

const getStatusBadge = (status: OfferStatus) => {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]">
        فعال
      </span>
    );
  }
  if (status === "expired") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium border-[#6b7280] bg-[#6b7280]/10 text-[#6b7280]">
        منقضی شده
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b]">
      در انتظار
    </span>
  );
};

export type OffersListProps = {
  offers: FlashOffer[];
  onToggleStatus: (id: string, currentStatus: OfferStatus) => void;
};

export default function OffersList({
  offers,
  onToggleStatus,
}: OffersListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [showStatusSuccess, setShowStatusSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [selectedOffer, setSelectedOffer] = useState<FlashOffer | null>(null);
  const [showToggleModal, setShowToggleModal] = useState(false);

  const pageSize = 5;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredAndSortedOffers = useMemo(() => {
    let filtered = offers.filter((offer) => {
      const query = debouncedSearch.toLowerCase();
      return (
        offer.productName.toLowerCase().includes(query) ||
        offer.message.toLowerCase().includes(query)
      );
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "date-desc":
          return b.id.localeCompare(a.id);
        case "date-asc":
          return a.id.localeCompare(b.id);
        case "name-asc":
          return a.productName.localeCompare(b.productName, "fa");
        case "name-desc":
          return b.productName.localeCompare(a.productName, "fa");
        case "status":
          const statusOrder = { active: 0, pending: 1, expired: 2 };
          return statusOrder[a.status] - statusOrder[b.status];
        default:
          return 0;
      }
    });

    return filtered;
  }, [offers, debouncedSearch, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedOffers.length / pageSize),
  );
  const paginatedOffers = filteredAndSortedOffers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, sortBy]);

  const handleToggleClick = (offer: FlashOffer) => {
    if (offer.status === "expired") {
      setSelectedOffer(offer);
      setShowToggleModal(true);
      return;
    }

    setSelectedOffer(offer);
    setShowToggleModal(true);
  };

  const handleConfirmToggle = () => {
    if (selectedOffer) {
      const action = selectedOffer.status === "active" ? "غیرفعال" : "فعال";
      onToggleStatus(selectedOffer.id, selectedOffer.status);
      setStatusMessage(
        `آفر "${selectedOffer.productName}" با موفقیت ${action} شد.`,
      );
      setShowStatusSuccess(true);
      setShowToggleModal(false);
      setSelectedOffer(null);
    }
  };

  const getToggleButton = (offer: FlashOffer) => {
    if (offer.status === "active") {
      return (
        <Button
          onClick={() => handleToggleClick(offer)}
          title="غیرفعال کردن آفر"
          aria-label="غیرفعال کردن آفر"
          variant="pending"
          size="icon"
          icon={PowerOff}
          className="h-8 w-8"
        />
      );
    } else if (offer.status === "pending") {
      return (
        <Button
          onClick={() => handleToggleClick(offer)}
          title="فعال کردن آفر"
          aria-label="فعال کردن آفر"
          variant="success"
          size="icon"
          icon={Power}
          className="h-8 w-8"
        />
      );
    } else {
      // expired offers
      return (
        <Button
          onClick={() => handleToggleClick(offer)}
          title="آفر منقضی شده"
          aria-label="آفر منقضی شده"
          variant="expired"
          size="icon"
          icon={Power}
          className="h-8 w-8"
        />
      );
    }
  };

  return (
    <>
      <SuccessNotification
        title="وضعیت آفر تغییر کرد"
        message={statusMessage}
        show={showStatusSuccess}
        onClose={() => setShowStatusSuccess(false)}
        duration={3000}
        type="success"
      />

      {selectedOffer && (
        <ToggleStatusModal
          offer={selectedOffer}
          currentStatus={selectedOffer.status}
          onClose={() => {
            setShowToggleModal(false);
            setSelectedOffer(null);
          }}
          onConfirm={handleConfirmToggle}
        />
      )}

      <div className="rounded-2xl border border-border-base bg-bg-panel shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border-base px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Calendar size={20} className="text-text-muted" />
            <h2 className="text-lg font-bold text-text-primary">
              لیست آفرهای ارسال شده
            </h2>
            <span className="rounded-lg bg-bg-page px-2.5 py-0.5 text-sm text-text-muted">
              {toFa(filteredAndSortedOffers.length)}
            </span>
            <span className="rounded-lg border px-2.5 py-0.5 text-xs font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]">
              {toFa(offers.filter((o) => o.status === "active").length)} فعال
            </span>
            <span className="rounded-lg border px-2.5 py-0.5 text-xs font-medium border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b]">
              {toFa(offers.filter((o) => o.status === "pending").length)} در
              انتظار
            </span>
            <span className="rounded-lg border px-2.5 py-0.5 text-xs font-medium border-[#6b7280] bg-[#6b7280]/10 text-[#6b7280]">
              {toFa(offers.filter((o) => o.status === "expired").length)} منقضی
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                size={18}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-xl border border-border-base bg-bg-page py-2 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                placeholder="جستجو در آفرها..."
              />
            </div>

            <div className="w-full sm:w-48">
              <CustomDropdown
                options={sortOptions}
                value={sortBy}
                onChange={setSortBy}
                placeholder="مرتب‌سازی"
              />
            </div>
          </div>
        </div>

        {paginatedOffers.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 p-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-bg-page">
              <Zap size={32} className="text-text-muted" />
            </div>
            <p className="text-sm font-medium text-text-primary">
              {searchQuery ? "نتیجه‌ای یافت نشد" : "هنوز آفری ارسال نشده است"}
            </p>
            <p className="text-xs text-text-muted">
              {searchQuery
                ? "لطفاً عبارت دیگری جستجو کنید"
                : "اولین آفر لحظه‌ای خود را ایجاد کنید"}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border-base bg-bg-page">
                  <tr>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-secondary">
                      نام محصول
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-secondary">
                      قیمت‌ها
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-secondary">
                      مدت
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-secondary">
                      گیرندگان
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-secondary">
                      وضعیت
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-secondary">
                      آمار
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-text-secondary">
                      عملیات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-row">
                  {paginatedOffers.map((offer) => (
                    <tr
                      key={offer.id}
                      className="transition-colors hover:bg-bg-page/50"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <Link
                            href={`/sales-marketing/flash-offers/${offer.id}`}
                            className="text-sm font-medium text-text-primary line-clamp-1 hover:text-brand"
                          >
                            {offer.productName}
                          </Link>
                          <p className="mt-1 text-xs text-text-muted">
                            {offer.sentAt}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-xs text-text-muted line-through">
                            {toFa(offer.originalPrice)} تومان
                          </p>
                          <p className="text-sm font-bold text-[#10b981]">
                            {toFa(offer.discountPrice)} تومان
                          </p>
                          <span className="inline-block rounded border px-1.5 py-0.5 text-xs font-medium border-[#ef4444] bg-[#ef4444]/10 text-[#ef4444]">
                            {toFa(
                              Math.round(
                                ((offer.originalPrice - offer.discountPrice) /
                                  offer.originalPrice) *
                                  100,
                              ),
                            )}
                            ٪
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-full border px-2.5 py-1 text-xs font-medium border-[#3b82f6] bg-[#3b82f6]/10 text-[#3b82f6]">
                          {offer.duration} ساعت
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {offer.recipients.slice(0, 2).map((r) => (
                            <span
                              key={r}
                              className="rounded-lg border border-border-base bg-bg-page px-2 py-0.5 text-xs text-text-secondary"
                            >
                              {recipientLabels[r]}
                            </span>
                          ))}
                          {offer.recipients.length > 2 && (
                            <span className="rounded-lg border border-border-base bg-bg-page px-2 py-0.5 text-xs text-text-muted">
                              +{toFa(offer.recipients.length - 2)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(offer.status)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1 text-xs">
                          <div className="flex items-center gap-1.5">
                            <Send size={12} className="text-brand" />
                            <span className="text-text-primary">
                              {toFa(offer.sentCount)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Eye size={12} className="text-[#3b82f6]" />
                            <span className="text-text-primary">
                              {toFa(offer.viewCount)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <TrendingUp size={12} className="text-[#10b981]" />
                            <span className="text-text-primary">
                              {toFa(offer.clickCount)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            href={`/sales-marketing/flash-offers/${offer.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3b82f6] bg-[#3b82f6]/10"
                            title="مشاهده جزئیات"
                          >
                            <Eye size={14} className="text-[#3b82f6]" />
                          </Link>
                          {getToggleButton(offer)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border-base px-6 py-4">
                <p className="text-sm text-text-muted">
                  نمایش {toFa((currentPage - 1) * pageSize + 1)} تا{" "}
                  {toFa(
                    Math.min(
                      currentPage * pageSize,
                      filteredAndSortedOffers.length,
                    ),
                  )}{" "}
                  از {toFa(filteredAndSortedOffers.length)} آفر
                </p>
                <div className="flex items-center gap-2">
                  <Button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1} variant="secondary" size="icon" hideIcon className="flex h-9 w-9 items-center justify-center">
                    <ChevronRight size={18} className="text-text-secondary" />
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      let pageNumber: number;
                      if (totalPages <= 5) {
                        pageNumber = i + 1;
                      } else if (currentPage <= 3) {
                        pageNumber = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i;
                      } else {
                        pageNumber = currentPage - 2 + i;
                      }
                      return (
                        <button key={pageNumber} onClick={() => setCurrentPage(pageNumber)} className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium transition-all ${ currentPage === pageNumber ? "bg-brand text-white shadow-brand" : "border border-border-base bg-bg-page text-text-secondary" }`}>
                          {toFa(pageNumber)}
                        </button>
                      );
                    })}
                  </div>
                  <Button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1)) } disabled={currentPage >= totalPages} variant="secondary" size="icon" hideIcon className="flex h-9 w-9 items-center justify-center">
                    <ChevronLeft size={18} className="text-text-secondary" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
