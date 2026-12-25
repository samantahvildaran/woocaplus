"use client";

import PageHeader from "@/components/ui/PageHeader";
import SeasonalAlertHistory from "@/components/sales-marketing/SeasonalAlertHistory";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function SeasonalAlertHistoryPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="تاریخچه هشدارها"
        subtitle="مقایسه پیش‌بینی AI با فروش واقعی برای بهبود مدل"
      />
      <SiteConnectionGate skeleton="form">
        <SeasonalAlertHistory />
      </SiteConnectionGate>
    </div>
  );
}
