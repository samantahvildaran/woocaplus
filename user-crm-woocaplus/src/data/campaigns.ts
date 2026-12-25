// data/campaigns.ts — فقط تایپ‌ها؛ داده از API می‌آید
export type CampaignType =
  | "خوش‌آمدگویی"
  | "بازگشت مشتری"
  | "تولد"
  | "سبد رهاشده"
  | "دعوت دوستان"
  | "تکمیل پروفایل"
  // سازگاری با کمپین‌های قدیمی
  | "تخفیف"
  | "امتیاز دوبل"
  | "هدیه"
  | "چالش";

export type CampaignStatus = "فعال" | "زمان‌بندی" | "تمام‌شده" | "متوقف";

export type CampaignRow = {
  id: string;
  name: string;
  subtitle: string;
  href: string;
  type: CampaignType;
  status: CampaignStatus;
  startAt: string;
  endAt?: string;
  participantsTotal: number;
  participantsToday: number;
  conversionRate: number;
  totalPurchases?: number;
  totalDiscounts?: number;
  totalDiscountAmount?: number;
  amountPerUser?: number;
  description: string;
  benefits: string[];
  howToEarnSteps: string[];
  conditions: string[];
  termsLink?: string;
  products: string[];
  categories: string[];
  stats?: Record<string, any>;
  metadata?: Record<string, any>;
  rawType?: string;
  rawStatus?: string;
  revenue?: number;
  newMembers?: number;
  memberRevenue?: number;
  occasionId?: string | null;
};

/** @deprecated داده ثابت حذف شد — از clubApi.listCampaigns استفاده کنید */
export const campaigns: CampaignRow[] = [];
