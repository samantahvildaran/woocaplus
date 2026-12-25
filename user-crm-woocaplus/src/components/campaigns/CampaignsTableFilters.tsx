// components/campaigns/CampaignsTableFilters.tsx
"use client";

import Button from "@/components/ui/Button";
import { Loader2, Download, Table as TableIcon, BarChart3 } from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import { type CampaignType, type CampaignStatus } from "@/data/campaigns";

interface CampaignsTableFiltersProps {
  type: CampaignType | "همه";
  setType: (val: CampaignType | "همه") => void;
  status: CampaignStatus | "همه";
  setStatus: (val: CampaignStatus | "همه") => void;
  product: string;
  setProduct: (val: string) => void;
  category: string;
  setCategory: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  isSearching: boolean;
  viewMode: "table" | "chart";
  setViewMode: (val: "table" | "chart") => void;
  onExportClick: () => void;
  typeOptions: DropdownOption[];
  statusOptions: DropdownOption[];
  productOptions: DropdownOption[];
  categoryOptions: DropdownOption[];
  loaderColor: string;
}

export default function CampaignsTableFilters({
  type,
  setType,
  status,
  setStatus,
  product,
  setProduct,
  category,
  setCategory,
  searchQuery,
  setSearchQuery,
  isSearching,
  viewMode,
  setViewMode,
  onExportClick,
  typeOptions,
  statusOptions,
  productOptions,
  categoryOptions,
  loaderColor,
}: CampaignsTableFiltersProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border-base px-5 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-40">
          <CustomDropdown
            options={typeOptions}
            value={type}
            onChange={(val) => setType(val as CampaignType | "همه")}
            placeholder="نوع کمپین"
          />
        </div>
        <div className="w-40">
          <CustomDropdown
            options={statusOptions}
            value={status}
            onChange={(val) => setStatus(val as CampaignStatus | "همه")}
            placeholder="وضعیت"
          />
        </div>
        <div className="w-44">
          <CustomDropdown
            options={productOptions}
            value={product}
            onChange={setProduct}
            placeholder="محصول"
          />
        </div>
        <div className="w-44">
          <CustomDropdown
            options={categoryOptions}
            value={category}
            onChange={setCategory}
            placeholder="دسته‌بندی"
          />
        </div>
        <div className="relative h-[42px]">
          <input
            dir="rtl"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو..."
            className="h-full w-48 rounded-xl border border-border-base bg-bg-panel px-3 pr-10 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
          {isSearching && (
            <Loader2
              className={`absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin ${loaderColor}`}
            />
          )}
        </div>
        <Button onClick={onExportClick} variant="primary" hideIcon className="group inline-flex h-[42px] items-center gap-2 px-4">
          <Download size={16} />
          خروجی گزارش
        </Button>
      </div>

      {/* تب‌های نمایش */}
      <div className="flex items-center gap-2">
        <Button
          onClick={() => setViewMode("table")}
          variant={viewMode === "table" ? "primary" : "secondary"}
          icon={TableIcon}
          className="h-10"
        >
          جدول
        </Button>
        <Button
          onClick={() => setViewMode("chart")}
          variant={viewMode === "chart" ? "primary" : "secondary"}
          icon={BarChart3}
          className="h-10"
        >
          نمودار
        </Button>
      </div>
    </div>
  );
}
