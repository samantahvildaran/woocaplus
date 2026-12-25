export type PromotionType = "percentage" | "fixed";

export type PromotionTarget =
  | "all-products"
  | "specific-products"
  | "categories";

/**
 * نام سطح وفاداری توسط کاربر ساخته می‌شود و enum ثابت نیست.
 * مقدار ویژه `all` تنها گزینه سیستمی برای «همه مشتریان» است.
 */
export type MembershipLevel = string;

export type PromotionActivationStatus = "active" | "inactive";

export type PromotionScheduleStatus =
  | "scheduled"
  | "running"
  | "expired"
  | "ended";

export type PromotionStatus =
  | PromotionActivationStatus
  | "scheduled"
  | "expired"
  | "ended";

export interface Promotion {
  id: string;
  name: string;
  description: string;
  type: PromotionType;
  target: PromotionTarget;
  discountPercentage?: number;
  discountAmount?: number;
  minPurchase: number;

  /** شناسه‌های پایدار سطح‌های انتخاب‌شده */
  membershipTierIds: string[];

  /** نام سطح‌ها برای نمایش و سازگاری با افزونه */
  membershipLevels: MembershipLevel[];

  imageUrl?: string;
  startDate: string;
  endDate: string;
  activationStatus: PromotionActivationStatus;
  scheduleStatus: PromotionScheduleStatus;
  status: PromotionStatus;
  usageCount: number;
  usageLimit?: number;
  createdAt: string;
  updatedAt: string;
  rawStatus: "draft" | "active" | "paused" | "ended";
  metadata: Record<string, any>;
  stats: Record<string, any>;
}

export const promotionTypeLabels: Record<PromotionType, string> = {
  percentage: "درصد تخفیف",
  fixed: "مبلغ ثابت",
};

export const promotionTargetLabels: Record<PromotionTarget, string> = {
  "all-products": "همه محصولات",
  "specific-products": "محصولات خاص",
  categories: "دسته‌بندی‌ها",
};

export function getMembershipLevelLabel(level: MembershipLevel) {
  return level === "all" ? "همه مشتریان" : level;
}

export const initialPromotions: Promotion[] = [];
