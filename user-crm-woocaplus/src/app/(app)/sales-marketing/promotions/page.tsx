"use client";

import PromotionForm from "@/components/sales-marketing/PromotionForm";
import PromotionsList from "@/components/sales-marketing/PromotionsList";
import PageHeader from "@/components/ui/PageHeader";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function PromotionsPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="پروموشن و تخفیف"
        subtitle="مدیریت کمپین‌های تخفیف و پروموشن محصولات"
      />
      <SiteConnectionGate skeleton="form">
        <PromotionForm />
        <div className="mt-6">
          <PromotionsList />
        </div>
      </SiteConnectionGate>
    </div>
  );
}
