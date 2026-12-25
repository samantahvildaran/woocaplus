"use client";

import QuickBroadCastForm from "@/components/sales-marketing/QuickBroadCastForm";
import PageHeader from "@/components/ui/PageHeader";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function NotificationsPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="اطلاع‌رسانی"
        subtitle="ارسال پیام و اطلاع‌رسانی به مشتریان"
      />
      <SiteConnectionGate skeleton="form">
        <QuickBroadCastForm />
      </SiteConnectionGate>
    </div>
  );
}
