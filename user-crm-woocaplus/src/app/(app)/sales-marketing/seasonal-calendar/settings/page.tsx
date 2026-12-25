"use client";

import PageHeader from "@/components/ui/PageHeader";
import SeasonalCalendarSettingsForm from "@/components/sales-marketing/SeasonalCalendarSettingsForm";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function SeasonalCalendarSettingsPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="تنظیمات کلی تقویم هوشمند فصلی"
        subtitle="فعال‌سازی قابلیت، منابع داده AI و نحوه اطلاع‌رسانی به ادمین"
      />
      <SiteConnectionGate skeleton="form">
        <SeasonalCalendarSettingsForm />
      </SiteConnectionGate>
    </div>
  );
}
