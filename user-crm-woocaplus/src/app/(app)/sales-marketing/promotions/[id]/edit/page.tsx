"use client";

import { useParams } from "next/navigation";
import PromotionForm from "@/components/sales-marketing/PromotionForm";
import PageHeader from "@/components/ui/PageHeader";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";
import Button from "@/components/ui/Button";

export default function EditPromotionPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="ویرایش پروموشن"
        subtitle="تغییر مشخصات، زمان‌بندی و وضعیت اجرای پروموشن"
        actions={
          <Button
            href={`/sales-marketing/promotions/${id}`}
            variant="secondary"
            hideIcon
          >
            بازگشت به جزئیات
          </Button>
        }
      />

      <SiteConnectionGate skeleton="form">
        <PromotionForm mode="edit" campaignId={id} />
      </SiteConnectionGate>
    </div>
  );
}
