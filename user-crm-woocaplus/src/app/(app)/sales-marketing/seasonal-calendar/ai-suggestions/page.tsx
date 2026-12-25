"use client";

import PageHeader from "@/components/ui/PageHeader";
import SeasonalAiSuggestions from "@/components/sales-marketing/SeasonalAiSuggestions";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function SeasonalAiSuggestionsPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="پیشنهادات AI"
        subtitle="منطق پایش و کارت‌های پیشنهاد اقدام برای مناسبت‌های نزدیک"
      />
      <SiteConnectionGate skeleton="form">
        <SeasonalAiSuggestions />
      </SiteConnectionGate>
    </div>
  );
}
