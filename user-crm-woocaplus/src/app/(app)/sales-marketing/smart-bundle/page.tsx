"use client";

import PageHeader from "@/components/ui/PageHeader";
import SmartBundleForm from "@/components/sales-marketing/SmartBundleForm";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function SmartBundlePage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="باندل هوشمند"
        subtitle="پیشنهاد محصول مکمل بر اساس تاریخچه خرید — محصول اصلی را انتخاب کنید و کالاهای همراه را تیک بزنید"
      />
      <SiteConnectionGate skeleton="form">
        <SmartBundleForm />
      </SiteConnectionGate>
    </div>
  );
}
