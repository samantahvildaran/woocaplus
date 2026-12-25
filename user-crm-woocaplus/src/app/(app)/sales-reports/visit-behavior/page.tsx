import PageHeader from "@/components/ui/PageHeader";
import VisitBehaviorReport from "@/components/sales-marketing/VisitBehaviorReport";

export default function VisitBehaviorPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="تحلیل رفتار بازدید"
        subtitle="ساعات و روزهای پربازدید، نمودار حرارتی و پیشنهاد زمان‌بندی کمپین"
      />
      <VisitBehaviorReport />
    </div>
  );
}
