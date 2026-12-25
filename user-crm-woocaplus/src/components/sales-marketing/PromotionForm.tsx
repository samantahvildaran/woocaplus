"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  FileText,
  Image as ImageIcon,
  Loader2,
  Package,
  Percent,
  Save,
  ShoppingCart,
  Tag,
  Users,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PromotionActivationSwitch from "@/components/sales-marketing/PromotionActivationSwitch";
import { JalaliDateTimePicker } from "@/components/ui/JalaliDateTimePicker";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import type {
  MembershipLevel,
  PromotionTarget,
  PromotionType,
} from "@/data/promotions";
import { PROMOTIONS_CHANGED_EVENT } from "@/lib/promotions-storage";
import {
  jalaliDateTimeToSiteIso,
  siteIsoToJalaliDateTime,
} from "@/lib/promotion-date-time";
import { campaignRowToPromotion } from "@/lib/promotion-mapper";
import { woocaplusApi } from "@/lib/woocaplus-api";
import { clubApi, type LoyaltyTierApiRow } from "@/lib/club-api";

interface PromotionFormProps {
  mode?: "create" | "edit";
  campaignId?: string;
}

const promotionTypeOptions: {
  value: PromotionType;
  label: string;
}[] = [
  { value: "percentage", label: "درصد تخفیف" },
  { value: "fixed", label: "مبلغ ثابت (تومان)" },
];

const targetOptions: {
  value: PromotionTarget;
  label: string;
}[] = [
  { value: "all-products", label: "همه محصولات" },
  { value: "specific-products", label: "محصولات خاص" },
  { value: "categories", label: "دسته‌بندی‌ها" },
];

function formatMoneyInput(raw: string) {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

export default function PromotionForm({
  mode = "create",
  campaignId,
}: PromotionFormProps) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [promotionType, setPromotionType] =
    useState<PromotionType>("percentage");
  const [target, setTarget] = useState<PromotionTarget>("all-products");
  const [discountPercentage, setDiscountPercentage] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [minPurchase, setMinPurchase] = useState("");
  const [audienceMode, setAudienceMode] = useState<"all" | "tiers">("all");
  const [selectedTierIds, setSelectedTierIds] = useState<string[]>([]);
  const [loyaltyTiers, setLoyaltyTiers] = useState<LoyaltyTierApiRow[]>([]);
  const [tiersLoading, setTiersLoading] = useState(true);
  const [tiersError, setTiersError] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [hasUsageLimit, setHasUsageLimit] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [baseMetadata, setBaseMetadata] = useState<Record<string, any>>({});

  const [isInitialLoading, setIsInitialLoading] = useState(mode === "edit");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [siteTimezone, setSiteTimezone] = useState<string | null>(null);

  const selectedTiers = loyaltyTiers.filter((tier) =>
    selectedTierIds.includes(tier.id),
  );

  const selectableTiers = loyaltyTiers.filter(
    (tier) => tier.isActive || selectedTierIds.includes(tier.id),
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (mode === "edit") setIsInitialLoading(true);
      setTiersLoading(true);
      setFormError("");
      setTiersError("");

      try {
        const [siteInfo, tiersResponse, campaignRow] = await Promise.all([
          woocaplusApi.getSiteInfo(),
          clubApi.getLoyaltyTiers(),
          mode === "edit" && campaignId
            ? clubApi.getCampaign(campaignId)
            : Promise.resolve(null),
        ]);

        const timezone =
          siteInfo.success && siteInfo.data?.timezone
            ? siteInfo.data.timezone
            : null;

        const tiers = Array.isArray(tiersResponse.data)
          ? tiersResponse.data
          : [];

        if (cancelled) return;

        setSiteTimezone(timezone);
        setLoyaltyTiers(tiers);

        if (!campaignRow) return;

        if (campaignRow.rawType !== "promotion") {
          throw new Error("این رکورد از نوع پروموشن نیست.");
        }

        const promotion = campaignRowToPromotion(campaignRow);
        const displayTimezone = timezone || "Asia/Tehran";

        setName(promotion.name);
        setPromotionType(promotion.type);
        setTarget(promotion.target);
        setDiscountPercentage(
          promotion.discountPercentage !== undefined
            ? String(promotion.discountPercentage)
            : "",
        );
        setDiscountAmount(
          promotion.discountAmount !== undefined
            ? Number(promotion.discountAmount).toLocaleString("en-US")
            : "",
        );
        setMinPurchase(
          promotion.minPurchase
            ? Number(promotion.minPurchase).toLocaleString("en-US")
            : "",
        );
        setImageUrl(promotion.imageUrl || "");
        setDescription(promotion.description);
        setStartDate(
          siteIsoToJalaliDateTime(promotion.startDate, displayTimezone),
        );
        setEndDate(siteIsoToJalaliDateTime(promotion.endDate, displayTimezone));
        setUsageLimit(
          promotion.usageLimit !== undefined
            ? String(promotion.usageLimit)
            : "",
        );
        setHasUsageLimit(promotion.usageLimit !== undefined);
        setIsActive(promotion.activationStatus === "active");
        setBaseMetadata(campaignRow.metadata || {});

        const allCustomers = promotion.membershipLevels.includes("all");

        if (allCustomers) {
          setAudienceMode("all");
          setSelectedTierIds([]);
        } else {
          const idsFromMetadata = promotion.membershipTierIds.filter((id) =>
            tiers.some((tier) => tier.id === id),
          );

          const idsFromLegacyNames = tiers
            .filter((tier) => promotion.membershipLevels.includes(tier.name))
            .map((tier) => tier.id);

          const resolvedIds = idsFromMetadata.length
            ? idsFromMetadata
            : idsFromLegacyNames;

          setAudienceMode(resolvedIds.length ? "tiers" : "all");
          setSelectedTierIds(resolvedIds);
        }
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error
              ? error.message
              : "دریافت اطلاعات فرم ناموفق بود.";

          if (/سطح|tier/i.test(message)) {
            setTiersError(message);
          } else {
            setFormError(message);
          }
        }
      } finally {
        if (!cancelled) {
          setTiersLoading(false);
          setIsInitialLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [mode, campaignId]);

  const handleTierToggle = (tierId: string) => {
    setAudienceMode("tiers");
    setSelectedTierIds((current) =>
      current.includes(tierId)
        ? current.filter((id) => id !== tierId)
        : [...current, tierId],
    );
  };

  const clearForm = () => {
    setName("");
    setPromotionType("percentage");
    setTarget("all-products");
    setDiscountPercentage("");
    setDiscountAmount("");
    setMinPurchase("");
    setAudienceMode("all");
    setSelectedTierIds([]);
    setImageUrl("");
    setDescription("");
    setStartDate("");
    setEndDate("");
    setUsageLimit("");
    setHasUsageLimit(false);
    setIsActive(true);
    setBaseMetadata({});
    setFormError("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (
      !name.trim() ||
      !description.trim() ||
      !startDate ||
      !endDate ||
      (audienceMode === "tiers" && selectedTierIds.length === 0)
    ) {
      setFormError("لطفاً تمام فیلدهای ضروری را تکمیل کنید.");
      return;
    }

    if (
      promotionType === "percentage" &&
      (!Number.isFinite(Number(discountPercentage)) ||
        Number(discountPercentage) <= 0 ||
        Number(discountPercentage) > 100)
    ) {
      setFormError("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.");
      return;
    }

    const fixedAmount = Number(discountAmount.replace(/,/g, ""));
    if (
      promotionType === "fixed" &&
      (!Number.isFinite(fixedAmount) || fixedAmount <= 0)
    ) {
      setFormError("مبلغ تخفیف باید بیشتر از صفر باشد.");
      return;
    }

    if (!siteTimezone) {
      setFormError(
        "منطقه زمانی سایت متصل قابل دریافت نیست؛ ابتدا اتصال سایت را بررسی کنید.",
      );
      return;
    }

    const startAt = jalaliDateTimeToSiteIso(startDate, siteTimezone);
    const endAt = jalaliDateTimeToSiteIso(endDate, siteTimezone);

    if (!startAt || !endAt || new Date(endAt) <= new Date(startAt)) {
      setFormError("تاریخ و ساعت پایان باید بعد از شروع باشد.");
      return;
    }

    let parsedUsageLimit: number | null = null;

    if (hasUsageLimit) {
      const numericUsageLimit = Number(usageLimit);

      if (!Number.isInteger(numericUsageLimit) || numericUsageLimit < 1) {
        setFormError("حداکثر تعداد استفاده باید یک عدد صحیح مثبت باشد.");
        return;
      }

      parsedUsageLimit = numericUsageLimit;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      const selectedTierNames = selectedTiers.map((tier) => tier.name);

      const metadata = {
        ...baseMetadata,
        promotion: {
          ...(baseMetadata.promotion || {}),
          type: promotionType,
          target,
          discountPercentage:
            promotionType === "percentage" ? Number(discountPercentage) : null,
          discountAmount: promotionType === "fixed" ? fixedAmount : null,
          minPurchase: Number(minPurchase.replace(/,/g, "")) || 0,
          membershipTierIds: audienceMode === "all" ? [] : selectedTierIds,
          membershipLevels:
            audienceMode === "all" ? ["all"] : selectedTierNames,
          imageUrl: imageUrl.trim() || null,
          usageLimit: parsedUsageLimit,
        },
      };

      const payload = {
        title: name.trim(),
        type: "promotion" as const,
        startAt,
        endAt,
        description: description.trim(),
        status: isActive ? ("active" as const) : ("paused" as const),
        metadata,
      };

      if (mode === "edit") {
        if (!campaignId) {
          throw new Error("شناسه پروموشن مشخص نشده است.");
        }
        await clubApi.updateCampaign(campaignId, payload);
      } else {
        await clubApi.createCampaign(payload);
      }

      window.dispatchEvent(new CustomEvent(PROMOTIONS_CHANGED_EVENT));

      if (mode === "edit" && campaignId) {
        router.push(`/sales-marketing/promotions/${campaignId}`);
        router.refresh();
      } else {
        clearForm();
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : mode === "edit"
            ? "ویرایش پروموشن ناموفق بود."
            : "ایجاد پروموشن ناموفق بود.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isInitialLoading) {
    return (
      <div className="mx-auto flex min-h-64 max-w-5xl items-center justify-center rounded-2xl border border-border-base bg-bg-panel">
        <Loader2 className="h-7 w-7 animate-spin text-brand" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10">
          <Percent size={20} className="text-brand" />
        </div>
        <h2 className="text-lg font-bold text-text-primary">
          {mode === "edit" ? "ویرایش پروموشن" : "ایجاد پروموشن و تخفیف جدید"}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            نام پروموشن <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <Tag
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
              size={18}
            />
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="مثال: تخفیف ویژه بهاره"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-text-secondary">
              نوع تخفیف <span className="text-danger">*</span>
            </label>
            <div className="flex flex-col gap-2">
              {promotionTypeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPromotionType(option.value)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                    promotionType === option.value
                      ? "bg-brand text-white shadow-lg shadow-brand/30"
                      : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand"
                  }`}
                >
                  {option.value === "percentage" ? (
                    <Percent size={16} />
                  ) : (
                    <DollarSign size={16} />
                  )}
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-text-secondary">
              محدوده اعمال <span className="text-danger">*</span>
            </label>
            <div className="flex flex-col gap-2">
              {targetOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTarget(option.value)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                    target === option.value
                      ? "bg-brand text-white shadow-lg shadow-brand/30"
                      : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand"
                  }`}
                >
                  <Package size={16} />
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {promotionType === "percentage" ? (
            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                درصد تخفیف <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <Percent
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                  size={18}
                />
                <input
                  type="number"
                  value={discountPercentage}
                  onChange={(event) =>
                    setDiscountPercentage(event.target.value)
                  }
                  min="1"
                  max="100"
                  className="w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                  placeholder="مثال: ۲۰"
                  required
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                مبلغ تخفیف (تومان) <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <DollarSign
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                  size={18}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={discountAmount}
                  onChange={(event) =>
                    setDiscountAmount(formatMoneyInput(event.target.value))
                  }
                  className="w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                  placeholder="مثال: ۱۵۰,۰۰۰"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-text-secondary">
              حداقل خرید (تومان)
            </label>
            <div className="relative">
              <ShoppingCart
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                size={18}
              />
              <input
                type="text"
                inputMode="numeric"
                value={minPurchase}
                onChange={(event) =>
                  setMinPurchase(formatMoneyInput(event.target.value))
                }
                className="w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                placeholder="مثال: ۵۰۰,۰۰۰"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border-base bg-bg-page p-4">
          <div>
            <h3 className="text-sm font-semibold text-text-secondary">
              مشتریان مشمول <span className="text-danger">*</span>
            </h3>
            <p className="mt-1 text-xs leading-6 text-text-muted">
              سطح‌ها از بخش سطح‌بندی باشگاه خوانده می‌شوند و برای هر حساب متفاوت
              هستند.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setAudienceMode("all");
                setSelectedTierIds([]);
              }}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                audienceMode === "all"
                  ? "bg-brand text-white shadow-lg shadow-brand/30"
                  : "border border-border-base bg-bg-panel text-text-secondary hover:border-brand hover:text-brand"
              }`}
            >
              <Users size={16} />
              همه مشتریان
            </button>

            {tiersLoading ? (
              <span className="inline-flex items-center gap-2 rounded-xl border border-border-base bg-bg-panel px-4 py-2.5 text-sm text-text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                دریافت سطح‌ها...
              </span>
            ) : null}

            {!tiersLoading &&
              selectableTiers.map((tier) => {
                const selected = selectedTierIds.includes(tier.id);

                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={!tier.isActive && !selected}
                    onClick={() => handleTierToggle(tier.id)}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "bg-brand text-white shadow-lg shadow-brand/30"
                        : "border border-border-base bg-bg-panel text-text-secondary hover:border-brand hover:text-brand"
                    }`}
                  >
                    <Users size={16} />
                    {tier.name}
                    {!tier.isActive ? (
                      <span className="text-[10px] opacity-80">(غیرفعال)</span>
                    ) : null}
                  </button>
                );
              })}
          </div>

          {!tiersLoading && selectableTiers.length === 0 ? (
            <p className="rounded-lg border border-warn/20 bg-warn/10 p-3 text-xs leading-6 text-warn">
              هنوز سطح فعالی ساخته نشده است. فعلاً فقط «همه مشتریان» قابل انتخاب
              است.
            </p>
          ) : null}

          {tiersError ? (
            <p className="text-xs text-danger">{tiersError}</p>
          ) : null}

          {audienceMode === "tiers" && selectedTierIds.length === 0 ? (
            <p className="text-xs text-danger">حداقل یک سطح را انتخاب کنید.</p>
          ) : null}
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            تصویر پروموشن
          </label>
          <div className="relative">
            <ImageIcon
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
              size={18}
            />
            <input
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              className="w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="https://example.com/image.jpg"
            />
          </div>

          {imageUrl ? (
            <div className="mt-3 rounded-xl border border-border-base bg-bg-page p-2">
              <img
                src={imageUrl}
                alt="پیش‌نمایش تصویر پروموشن"
                className="h-40 w-full rounded-lg object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
          ) : null}
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            توضیحات تبلیغات <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <FileText
              className="absolute right-3 top-3 text-text-subtle"
              size={18}
            />
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="min-h-[110px] w-full rounded-xl border border-border-base bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="توضیحات کامل پروموشن را بنویسید..."
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <JalaliDateTimePicker
            value={startDate}
            onChange={setStartDate}
            placeholder="انتخاب تاریخ شروع"
            label="تاریخ شروع"
            required
          />

          <JalaliDateTimePicker
            value={endDate}
            onChange={setEndDate}
            placeholder="انتخاب تاریخ پایان"
            label="تاریخ پایان"
            required
          />

          <div className="rounded-xl border border-border-base bg-bg-page p-4">
            <div className="flex min-h-[76px] items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-text-secondary">
                  وضعیت اجرا
                </p>
                <p className="mt-1 text-xs leading-6 text-text-muted">
                  روشن یا خاموش بودن پروموشن مستقل از زمان‌بندی است.
                </p>
              </div>

              <PromotionActivationSwitch
                checked={isActive}
                onCheckedChange={setIsActive}
                size="md"
                ariaLabel="روشن یا خاموش کردن پروموشن"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border-base bg-bg-page p-4">
          <div className="mb-3">
            <CustomCheckbox
              checked={hasUsageLimit}
              onChange={setHasUsageLimit}
              label="محدودیت تعداد استفاده"
            />
          </div>

          {hasUsageLimit ? (
            <div>
              <label className="mb-2 block text-xs font-medium text-text-muted">
                حداکثر تعداد استفاده
              </label>
              <input
                type="number"
                value={usageLimit}
                onChange={(event) => setUsageLimit(event.target.value)}
                min="1"
                className="w-full rounded-xl border border-border-base bg-bg-panel px-4 py-2.5 text-sm text-text-primary outline-none transition-all focus:border-brand focus:ring-4 focus:ring-brand/10"
                placeholder="مثال: ۱۰۰۰"
                required
              />
            </div>
          ) : null}
        </div>

        {formError ? (
          <p role="alert" className="text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 border-t border-border-base pt-5">
          <Button
            type="submit"
            disabled={isSubmitting}
            loading={isSubmitting}
            variant="primary"
            size="lg"
            icon={Save}
          >
            {mode === "edit" ? "ذخیره تغییرات" : "ایجاد پروموشن"}
          </Button>

          {mode === "create" ? (
            <Button
              type="button"
              onClick={clearForm}
              variant="secondary"
              size="lg"
              hideIcon
            >
              پاک کردن فرم
            </Button>
          ) : (
            <Button
              type="button"
              href={`/sales-marketing/promotions/${campaignId}`}
              variant="secondary"
              size="lg"
              hideIcon
            >
              انصراف
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
