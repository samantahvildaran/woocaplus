"use client";
import Button from "@/components/ui/Button";

import React, { useState } from "react";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import {
  MapPin,
  Users,
  ShoppingBag,
  CreditCard,
  Calendar,
  Smartphone,
  Star,
  Globe,
} from "lucide-react";

const IconCheck = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3}
      d="M5 13l4 4L19 7"
    />
  </svg>
);
const IconBrand = () => (
  <svg
    className="w-6 h-6"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"
    />
  </svg>
);

const FilterSection = ({ title, children, isOpen, onToggle }: any) => (
  <div className="border border-border-panel rounded-xl bg-bg-panel mb-4 shadow-sm">
    <Button onClick={onToggle} variant="secondary" hideIcon className="w-full flex items-center justify-between p-4">
      <div className="flex items-center gap-3">
        <span
          className={`w-1.5 h-1.5 rounded-full ${isOpen ? "bg-brand-700" : "bg-text-muted"}`}
        ></span>
        <span className="font-bold text-text-primary text-sm md:text-base">
          {title}
        </span>
      </div>
      <span
        className={`transform transition-transform duration-200 ${isOpen ? "rotate-180 text-brand-700" : "text-text-muted"}`}
      >
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </span>
    </Button>
    {isOpen && (
      <div className="p-5 border-t border-border-panel bg-bg-page animate-in fade-in slide-in-from-top-1 rounded-b-xl">
        {children}
      </div>
    )}
  </div>
);

const locationOptions: DropdownOption[] = [
  { value: "all", label: "همه استان‌ها", icon: MapPin },
  { value: "tehran", label: "تهران" },
  { value: "khorasan", label: "خراسان رضوی" },
  { value: "isfahan", label: "اصفهان" },
  { value: "fars", label: "فارس" },
  { value: "tabriz", label: "آذربایجان شرقی" },
];

const maritalOptions: DropdownOption[] = [
  { value: "all", label: "همه", icon: Users },
  { value: "single", label: "مجرد" },
  { value: "married", label: "متأهل" },
];

const purchaseCountOptions: DropdownOption[] = [
  { value: "all", label: "همه مشتریان", icon: ShoppingBag },
  { value: "new", label: "مشتریان جدید (۱ خرید)" },
  { value: "repeat", label: "مشتریان تکراری (۲-۵ خرید)" },
  { value: "loyal", label: "مشتریان وفادار (بالای ۵ خرید)" },
];

const lastPurchaseOptions: DropdownOption[] = [
  { value: "all", label: "همه زمان‌ها", icon: Calendar },
  { value: "recent", label: "کمتر از ۳۰ روز پیش (فعال)" },
  { value: "mid", label: "۳۰ تا ۹۰ روز پیش" },
  { value: "churn", label: "بیش از ۹۰ روز (Win-back)" },
];

const avgAmountOptions: DropdownOption[] = [
  { value: "all", label: "همه مبالغ", icon: CreditCard },
  { value: "low", label: "کمتر از ۵۰۰ هزار تومان" },
  { value: "mid", label: "۵۰۰ هزار تا ۲ میلیون تومان" },
  { value: "high", label: "بالای ۲ میلیون تومان" },
];

const joinDateOptions: DropdownOption[] = [
  { value: "all", label: "همه زمان‌ها", icon: Calendar },
  { value: "new", label: "کمتر از ۳۰ روز (جدید)" },
  { value: "old", label: "بیشتر از ۳۰ روز (قدیمی)" },
];

const channelOptions: DropdownOption[] = [
  { value: "all", label: "همه کانال‌ها", icon: Globe },
  { value: "organic", label: "جستجوی ارگانیک" },
  { value: "ads", label: "تبلیغات" },
  { value: "referral", label: "معرفی دوستان" },
];

const pointsOptions: DropdownOption[] = [
  { value: "all", label: "همه", icon: Star },
  { value: "low", label: "۰ تا ۱۰۰ امتیاز" },
  { value: "mid", label: "۱۰۰ تا ۱۰۰۰ امتیاز" },
  { value: "high", label: "بالای ۱۰۰۰ امتیاز" },
];

const loginOptions: DropdownOption[] = [
  { value: "all", label: "مهم نیست", icon: Smartphone },
  { value: "active", label: "حداقل ۱ بار در ماه اخیر" },
  { value: "inactive", label: "بدون لاگین در ۲ ماه اخیر" },
];

interface Step2Props {
  showTargetingForm: boolean;
  setShowTargetingForm: (val: boolean) => void;
  filters: any;
  setFilters: (val: any) => void;
}

export default function Step2Targeting({
  showTargetingForm,
  setShowTargetingForm,
  filters,
  setFilters,
}: Step2Props) {
  const [expandedSection, setExpandedSection] = useState<string | null>("demo");

  const toggleSection = (id: string) =>
    setExpandedSection(expandedSection === id ? null : id);
  const toggleSet = (set: Set<string>, val: string) => {
    const newSet = new Set(set);
    newSet.has(val) ? newSet.delete(val) : newSet.add(val);
    return newSet;
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold mb-2 text-text-primary">
            هدفمندسازی مخاطبان
          </h1>
          <p className="text-text-secondary text-sm">
            تبلیغات خود را به گروه خاصی از کاربران نمایش دهید تا بازدهی بیشتری
            داشته باشید.
          </p>
        </div>
        {showTargetingForm && (
          <div className="bg-bg-brand-soft px-4 py-2 rounded-lg text-brand-700 font-medium text-sm border border-brand-700/10 shadow-sm">
            ۱۲,۴۵۰ مخاطب انتخاب شده
          </div>
        )}
      </div>

      {!showTargetingForm ? (
        <div className="flex flex-col gap-4">
          <Button variant="secondary" hideIcon className="flex items-center justify-between p-6 border-2 border-dashed border-border-panel group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-700/10 text-brand-700 flex items-center justify-center group-hover:scale-110 transition-transform">
                <IconCheck />
              </div>
              <div className="text-right">
                <h3 className="font-bold text-lg text-text-primary group-hover:text-brand-700 transition-colors">
                  افزودن تنظیمات هدفمند
                </h3>
                <p className="text-sm text-text-secondary">
                  فیلتر بر اساس سن، جنسیت، رفتار خرید و ...
                </p>
              </div>
            </div>
          </Button>
          <Button onClick={() => setShowTargetingForm(true)} variant="secondary" hideIcon className="flex items-center justify-between p-6 border-2 border-dashed border-border-panel group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-700/10 text-brand-700 flex items-center justify-center group-hover:scale-110 transition-transform">
                <IconBrand />
              </div>
              <div className="text-right">
                <h3 className="font-bold text-lg text-text-primary group-hover:text-brand-700 transition-colors">
                  افزودن تنظیمات ریتارگتینگ
                </h3>
                <p className="text-sm text-text-secondary">
                  نمایش تبلیغ به کاربرانی که قبلا تعامل داشته‌اند{" "}
                  <span className="text-xs bg-color-danger/10 text-color-danger px-2 py-0.5 rounded-full mr-2">
                    نیازمند اسکریپت
                  </span>
                </p>
              </div>
            </div>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end mb-2">
            <Button onClick={() => setShowTargetingForm(false)} variant="primary" size="sm" hideIcon className="px-3 py-1">
              حذف تمام فیلترها
            </Button>
          </div>

          <FilterSection
            title="۱. اطلاعات دموگرافیک"
            isOpen={expandedSection === "demo"}
            onToggle={() => toggleSection("demo")}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-bold text-text-primary mb-3">
                  جنسیت
                </label>
                <div className="flex flex-col gap-3">
                  <CustomCheckbox
                    label="مرد"
                    checked={filters.genderMale}
                    onChange={(c) => setFilters({ ...filters, genderMale: c })}
                  />
                  <CustomCheckbox
                    label="زن"
                    checked={filters.genderFemale}
                    onChange={(c) =>
                      setFilters({ ...filters, genderFemale: c })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-text-primary mb-3">
                  محدوده سنی
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {["۱۸-۲۴", "۲۵-۳۴", "۳۵-۴۴", "۴۵-۵۴", "۵۵+"].map((age) => (
                    <CustomCheckbox
                      key={age}
                      label={age}
                      checked={filters.ageRanges.has(age)}
                      onChange={() =>
                        setFilters({
                          ...filters,
                          ageRanges: toggleSet(filters.ageRanges, age),
                        })
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="col-span-full border-t border-border-panel pt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                <CustomDropdown
                  label="استان / شهر"
                  options={locationOptions}
                  value={filters.location}
                  onChange={(v) => setFilters({ ...filters, location: v })}
                />
                <CustomDropdown
                  label="وضعیت تأهل"
                  options={maritalOptions}
                  value={filters.marital}
                  onChange={(v) => setFilters({ ...filters, marital: v })}
                />
              </div>
            </div>
          </FilterSection>

          <FilterSection
            title="۲. رفتار خرید"
            isOpen={expandedSection === "buy"}
            onToggle={() => toggleSection("buy")}
          >
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-text-primary mb-3">
                  مجموع مبلغ خرید (Lifetime Value)
                </label>
                <div className="flex flex-wrap gap-4">
                  {["کمتر از ۱ میلیون", "۱ تا ۵ میلیون", "بالای ۵ میلیون"].map(
                    (l) => (
                      <label
                        key={l}
                        className="flex items-center gap-2 cursor-pointer group"
                      >
                        <div className="relative flex items-center justify-center w-5 h-5 rounded-full border border-border-base bg-bg-panel group-hover:border-brand-700 transition-colors">
                          <input
                            type="radio"
                            name="ltv"
                            className="peer sr-only"
                            checked={filters.ltv === l}
                            onChange={() => setFilters({ ...filters, ltv: l })}
                          />
                          {filters.ltv === l && (
                            <div className="w-2.5 h-2.5 rounded-full bg-brand-700"></div>
                          )}
                        </div>
                        <span className="text-sm text-text-secondary group-hover:text-text-primary">
                          {l}
                        </span>
                      </label>
                    )
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-panel">
                <CustomDropdown
                  label="تعداد خرید"
                  options={purchaseCountOptions}
                  value={filters.purchaseCount}
                  onChange={(v) => setFilters({ ...filters, purchaseCount: v })}
                />
                <CustomDropdown
                  label="آخرین خرید (Recency)"
                  options={lastPurchaseOptions}
                  value={filters.lastPurchase}
                  onChange={(v) => setFilters({ ...filters, lastPurchase: v })}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CustomDropdown
                  label="میانگین مبلغ هر فاکتور"
                  options={avgAmountOptions}
                  value={filters.avgAmount}
                  onChange={(v) => setFilters({ ...filters, avgAmount: v })}
                />
                <div>
                  <label className="block text-sm font-bold text-text-primary mb-2">
                    دسته‌بندی‌های مورد علاقه
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["پوشاک", "الکترونیک", "زیبایی", "خانه", "ورزشی"].map(
                      (cat) => (
                        <label
                          key={cat}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border-base bg-bg-panel cursor-pointer hover:border-brand-700/50 transition-colors"
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={filters.topCategories.has(cat)}
                            onChange={() =>
                              setFilters({
                                ...filters,
                                topCategories: toggleSet(
                                  filters.topCategories,
                                  cat
                                ),
                              })
                            }
                          />
                          <span
                            className={`text-xs font-medium ${filters.topCategories.has(cat) ? "text-brand-700" : "text-text-secondary"}`}
                          >
                            {cat}
                          </span>
                          {filters.topCategories.has(cat) && (
                            <div className="w-1.5 h-1.5 rounded-full bg-brand-700"></div>
                          )}
                        </label>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </FilterSection>

          <FilterSection
            title="۳. امتیاز و سطح عضویت"
            isOpen={expandedSection === "lvl"}
            onToggle={() => toggleSection("lvl")}
          >
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-text-primary mb-3">
                  سطح کاربری
                </label>
                <div className="flex gap-4 flex-wrap">
                  {["برنز", "نقره‌ای", "طلایی", "پلاتین"].map((lvl) => (
                    <CustomCheckbox
                      key={lvl}
                      label={lvl}
                      checked={filters.levels.has(lvl)}
                      onChange={() =>
                        setFilters({
                          ...filters,
                          levels: toggleSet(filters.levels, lvl),
                        })
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-panel">
                <CustomDropdown
                  label="مجموع امتیاز فعلی"
                  options={pointsOptions}
                  value={filters.pointsRange}
                  onChange={(v) => setFilters({ ...filters, pointsRange: v })}
                />
                <div className="flex flex-col justify-end gap-3 pb-2">
                  <CustomCheckbox
                    label="فقط کاربران دارای امتیاز مصرف‌نشده"
                    checked={filters.unusedPoints}
                    onChange={(c) =>
                      setFilters({ ...filters, unusedPoints: c })
                    }
                  />
                  <CustomCheckbox
                    label="کاربران نزدیک به سطح بعدی (کمتر از ۲۰۰ امتیاز)"
                    checked={filters.nearNextLevel}
                    onChange={(c) =>
                      setFilters({ ...filters, nearNextLevel: c })
                    }
                  />
                </div>
              </div>
            </div>
          </FilterSection>

          <FilterSection
            title="۴. رفتار در اپلیکیشن / سایت"
            isOpen={expandedSection === "app"}
            onToggle={() => toggleSection("app")}
          >
            <div className="space-y-6">
              <CustomDropdown
                label="تعداد ورود به اپلیکیشن (لاگین)"
                options={loginOptions}
                value={filters.loginActivity}
                onChange={(v) => setFilters({ ...filters, loginActivity: v })}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 border border-border-base rounded-xl bg-bg-panel hover:border-brand-700/30 transition-colors">
                  <CustomCheckbox
                    label="مشتریان فعال (بازدید در ۳۰ روز اخیر)"
                    checked={filters.activeApp}
                    onChange={(c) => setFilters({ ...filters, activeApp: c })}
                  />
                </div>
                <div className="p-3 border border-border-base rounded-xl bg-bg-panel hover:border-brand-700/30 transition-colors">
                  <CustomCheckbox
                    label="سبد خرید رها شده (Abandoned Cart)"
                    checked={filters.abandonedCart}
                    onChange={(c) =>
                      setFilters({ ...filters, abandonedCart: c })
                    }
                  />
                </div>
                <div className="p-3 border border-border-base rounded-xl bg-bg-panel hover:border-brand-700/30 transition-colors col-span-full">
                  <CustomCheckbox
                    label="کسانی که کمپین قبلی را دیده‌اند اما شرکت نکرده‌اند"
                    checked={filters.viewedNotJoined}
                    onChange={(c) =>
                      setFilters({ ...filters, viewedNotJoined: c })
                    }
                  />
                </div>
              </div>
            </div>
          </FilterSection>

          <FilterSection
            title="۵. فیلترهای پیشرفته"
            isOpen={expandedSection === "adv"}
            onToggle={() => toggleSection("adv")}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <CustomDropdown
                label="تاریخ عضویت"
                options={joinDateOptions}
                value={filters.joinDate}
                onChange={(v) => setFilters({ ...filters, joinDate: v })}
              />
              <CustomDropdown
                label="کانال جذب"
                options={channelOptions}
                value={filters.channel}
                onChange={(v) => setFilters({ ...filters, channel: v })}
              />
              <div className="col-span-full grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border-panel">
                <CustomCheckbox
                  label="تولد در ماه جاری"
                  checked={filters.birthday}
                  onChange={(c) => setFilters({ ...filters, birthday: c })}
                />
                <CustomCheckbox
                  label="دارای کد معرف (Referral)"
                  checked={filters.referral}
                  onChange={(c) => setFilters({ ...filters, referral: c })}
                />
                <CustomCheckbox
                  label="امتیاز NPS بالا (مشتریان راضی)"
                  checked={filters.nps}
                  onChange={(c) => setFilters({ ...filters, nps: c })}
                />
              </div>
            </div>
          </FilterSection>
        </div>
      )}
    </div>
  );
}
