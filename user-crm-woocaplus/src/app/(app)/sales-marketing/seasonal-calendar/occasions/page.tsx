"use client";

import PageHeader from "@/components/ui/PageHeader";
import SeasonalOccasionsPanel from "@/components/sales-marketing/SeasonalOccasionsPanel";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function SeasonalOccasionsPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="تقویم مناسبت‌ها"
        subtitle="تعریف مناسبت‌ها، دسته‌بندی‌های مرتبط و اولویت هشدار"
      />
      <SiteConnectionGate skeleton="form">
        <SeasonalOccasionsPanel />
      </SiteConnectionGate>
    </div>
  );
}
