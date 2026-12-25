import Link from "next/link";
import {
  CalendarDays,
  History,
  Settings2,
  Sparkles,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

const LINKS = [
  {
    href: "/sales-marketing/seasonal-calendar/settings",
    label: "تنظیمات کلی",
    desc: "فعال‌سازی، منابع داده AI و اطلاع‌رسانی",
    icon: Settings2,
  },
  {
    href: "/sales-marketing/seasonal-calendar/occasions",
    label: "تقویم مناسبت‌ها",
    desc: "تعریف مناسبت‌ها و دسته‌بندی‌های مرتبط",
    icon: CalendarDays,
  },
  {
    href: "/sales-marketing/seasonal-calendar/ai-suggestions",
    label: "پیشنهادات AI",
    desc: "کارت‌های پیشنهاد و منطق پایش",
    icon: Sparkles,
  },
  {
    href: "/sales-marketing/seasonal-calendar/alert-history",
    label: "تاریخچه هشدارها",
    desc: "ارزیابی دقت پیش‌بینی AI",
    icon: History,
  },
];

export default function SeasonalCalendarHubPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="تقویم هوشمند فصلی"
        subtitle="از اینجا به تنظیمات، مناسبت‌ها، پیشنهادات AI و تاریخچه هشدارها بروید"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
