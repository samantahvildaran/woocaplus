"use client";

import PageHeader from "@/components/ui/PageHeader";
import PermanentDiscountForm from "@/components/sales-marketing/PermanentDiscountForm";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function PermanentDiscountPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="تخفیف دائمی"
        subtitle="تنظیم تخفیف همیشگی اعضای ویژه باشگاه و پیش‌نمایش نمایش کاربر"
      />
      <SiteConnectionGate skeleton="form">
        <PermanentDiscountForm />
      </SiteConnectionGate>
    </div>
  );
}
