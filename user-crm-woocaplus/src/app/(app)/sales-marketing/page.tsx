import Link from "next/link";
import {
  BellRing,
  CalendarDays,
  Crosshair,
  Flashlight,
  Package,
  Percent,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

const LINKS = [
  {
    href: "/sales-marketing/promotions",
    label: "پروموشن و تخفیف",
    desc: "کمپین‌های تخفیف زمان‌دار",
    icon: Percent,
  },
  {
    href: "/sales-marketing/permanent-discount",
    label: "تخفیف دائمی",
    desc: "تخفیف همیشگی اعضای ویژه",
    icon: Percent,
  },
  {
    href: "/sales-marketing/flash-offers",
    label: "آفرهای لحظه‌ای",
    desc: "پیشنهادهای کوتاه‌مدت",
    icon: Flashlight,
  },
  {
    href: "/sales-marketing/smart-bundle",
    label: "باندل هوشمند",
    desc: "پیشنهاد محصول مکمل",
    icon: Package,
  },
  {
    href: "/sales-marketing/intent-marketing",
    label: "قصد خرید",
    desc: "سیگنال رفتاری قبل از خرید",
    icon: Crosshair,
  },
  {
    href: "/sales-marketing/seasonal-calendar",
    label: "تقویم فصلی",
    desc: "مناسبت‌ها و پیشنهاد AI",
    icon: CalendarDays,
  },
  {
    href: "/sales-marketing/quick-broadcast",
    label: "اطلاع‌رسانی سریع",
    desc: "ارسال سریع پیام به مشتریان",
    icon: BellRing,
  },
];

export default function SalesMarketingHubPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="ابزارهای بازاریابی"
        subtitle="دسترسی سریع به تخفیف‌ها، باندل، قصد خرید و تقویم فصلی"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-2xl border border-border-base bg-bg-panel-alt p-5 transition-colors hover:border-brand-700/40 hover:bg-bg-brand-soft/40"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-bg-brand-soft text-brand-900">
                <Icon size={20} />
              </div>
              <h3 className="text-sm font-bold text-text-primary">
                {item.label}
              </h3>
              <p className="mt-1 text-xs leading-6 text-text-muted">
                {item.desc}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
