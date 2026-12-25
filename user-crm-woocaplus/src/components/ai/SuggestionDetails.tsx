// components/ai/SuggestionDetails.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState } from "react";
import {
  Users,
  MessageSquare,
  Megaphone,
  TrendingUp,
  Phone,
  Calendar,
  ShoppingBag,
  ArrowRight,
  Send,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import type { AISuggestion } from "@/data/ai-sales-assistant";
import { THEME_COLORS } from "@/constants/themeColors";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const formatCurrency = (amount: number) => {
  if (amount >= 1000000) {
    return `${toFa(Math.round(amount / 1000000))} میلیون`;
  }
  if (amount >= 1000) {
    return `${toFa(Math.round(amount / 1000))} هزار`;
  }
  return toFa(amount);
};

interface KPICardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  bgColor: string;
}

function KPICard({ title, value, icon, bgColor }: KPICardProps) {
  return (
    <div
      className={`rounded-xl border border-border-base bg-bg-panel-alt p-4 transition-all hover:border-[${THEME_COLORS.brand800}] hover:shadow-lg`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: bgColor }}
        >
          {icon}
        </div>
      </div>
      <div className="text-[13px] text-text-muted">{title}</div>
      <div className="mt-1 text-xl font-bold text-text-primary">{value}</div>
    </div>
  );
}

interface SuggestionDetailsProps {
  suggestion: AISuggestion;
}

export default function SuggestionDetails({
  suggestion,
}: SuggestionDetailsProps) {
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCustomers(suggestion.customers.map((c) => c.id));
    } else {
      setSelectedCustomers([]);
    }
    setSelectAll(checked);
  };

  const handleSelectCustomer = (customerId: string, checked: boolean) => {
    setSelectedCustomers((prev) =>
      checked ? [...prev, customerId] : prev.filter((id) => id !== customerId),
    );
  };

  const displayedCustomers = suggestion.customers.slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className={`flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-panel transition-colors hover:bg-[${THEME_COLORS.brand800}]/10 hover:text-[${THEME_COLORS.brand800}]`}
          >
            <ArrowRight size={20} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-text-primary">
              {suggestion.title}
            </h1>
            <p className="text-[13px] text-text-muted">
              {suggestion.description}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
              style={{ backgroundColor: THEME_COLORS.success }}
            />
            <span
              className="relative inline-flex h-3 w-3 rounded-full"
              style={{ backgroundColor: THEME_COLORS.success }}
            />
          </span>
          <span
            className="text-sm font-medium"
            style={{ color: THEME_COLORS.success }}
          >
            فعال
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2 border-b border-border-base pb-4">
          <TrendingUp size={18} style={{ color: THEME_COLORS.brand800 }} />
          <h3 className="text-[15px] font-semibold text-text-primary">
            آمار و اطلاعات کمپین
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="تعداد کل مشتریان"
            value={`${toFa(suggestion.stats.totalCustomers)} نفر`}
            icon={<Users size={20} style={{ color: THEME_COLORS.brand800 }} />}
            bgColor={`${THEME_COLORS.brand800}15`}
          />
          <KPICard
            title="هزینه ارسال پیامک"
            value={`${formatCurrency(suggestion.stats.smsCost)} تومان`}
            icon={
              <MessageSquare size={20} style={{ color: THEME_COLORS.info }} />
            }
            bgColor={`${THEME_COLORS.info}15`}
          />
          <KPICard
            title="هزینه تبلیغات"
            value={`${formatCurrency(suggestion.stats.adsCost)} تومان`}
            icon={<Megaphone size={20} style={{ color: THEME_COLORS.warn }} />}
            bgColor={`${THEME_COLORS.warn}15`}
          />
          <KPICard
            title="درصد نرخ تبدیل"
            value={`${toFa(suggestion.stats.conversionRate)}٪`}
            icon={
              <TrendingUp size={20} style={{ color: THEME_COLORS.success }} />
            }
            bgColor={`${THEME_COLORS.success}15`}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
        <div className="mb-6 flex flex-col gap-5 border-b border-border-base pb-4">
          <div className="flex items-center gap-2">
            <Users size={18} style={{ color: THEME_COLORS.brand800 }} />
            <h3 className="text-[15px] font-semibold text-text-primary">
              لیست مشتریان
            </h3>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: `${THEME_COLORS.brand800}15`,
                color: THEME_COLORS.brand800,
              }}
            >
              {toFa(suggestion.customers.length)} نفر
            </span>
          </div>
          <CustomCheckbox
            label="انتخاب همه"
            checked={selectAll}
            onChange={handleSelectAll}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border-base">
                <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted">
                  انتخاب
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted">
                  نام مشتری
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted">
                  شماره تماس
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted">
                  آخرین خرید
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted">
                  تعداد خرید
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted">
                  مبلغ آخرین خرید
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedCustomers.map((customer, index) => (
                <tr
                  key={customer.id}
                  className={`border-b border-border-base transition-colors hover:bg-[${THEME_COLORS.brand800}]/10`}
                  style={
                    selectedCustomers.includes(customer.id)
                      ? { backgroundColor: `${THEME_COLORS.brand800}08` }
                      : undefined
                  }
                >
                  <td className="px-4 py-3">
                    <CustomCheckbox
                      label=""
                      checked={selectedCustomers.includes(customer.id)}
                      onChange={(checked) =>
                        handleSelectCustomer(customer.id, checked)
                      }
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          backgroundColor: `${THEME_COLORS.brand800}15`,
                          color: THEME_COLORS.brand800,
                        }}
                      >
                        {toFa(index + 1)}
                      </div>
                      <span className="text-sm font-medium text-text-primary">
                        {customer.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Phone size={14} className="text-text-muted" />
                      <span dir="ltr">{customer.phone}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Calendar size={14} className="text-text-muted" />
                      <span>{customer.lastPurchaseDate}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <ShoppingBag size={14} className="text-text-muted" />
                      <span>{toFa(customer.totalPurchases)} سفارش</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm font-medium text-text-primary">
                      {formatCurrency(customer.lastPurchaseAmount)} تومان
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {suggestion.customers.length > 10 && (
          <div className="mt-4 text-center">
            <span className="text-sm text-text-muted">
              و {toFa(suggestion.customers.length - 10)} مشتری دیگر...
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-4 border-t border-border-base pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} style={{ color: THEME_COLORS.success }} />
            <span className="text-sm text-text-secondary">
              <span
                className="font-bold"
                style={{ color: THEME_COLORS.brand800 }}
              >
                {toFa(selectedCustomers.length)}
              </span>{" "}
              مشتری انتخاب شده
            </span>
          </div>

          <Button type="button" disabled title="ارسال به مشتریان انتخاب‌شده هنوز در دسترس نیست." variant="secondary" size="lg" hideIcon className="flex items-center justify-center gap-2 px-6 py-3">
            <Send size={18} />
            <span>ارسال به مشتریان انتخاب‌شده در دسترس نیست</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
