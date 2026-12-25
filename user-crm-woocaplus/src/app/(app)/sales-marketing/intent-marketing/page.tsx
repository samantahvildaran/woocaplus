"use client";

import PageHeader from "@/components/ui/PageHeader";
import IntentMarketingForm from "@/components/sales-marketing/IntentMarketingForm";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function IntentMarketingPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="بازاریابی مبتنی بر قصد خرید"
        subtitle="تعریف سیگنال‌های رفتاری و اقدام خودکار قبل از خرید"
      />
      <SiteConnectionGate skeleton="form">
        <IntentMarketingForm />
      </SiteConnectionGate>
    </div>
  );
}
