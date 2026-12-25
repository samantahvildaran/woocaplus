// قالب‌های کمپین باشگاه مشتریان (جایگزین انواع تستی تبلیغاتی)

export type CampaignKind =
  | "welcome"
  | "winback"
  | "birthday"
  | "abandoned_cart"
  | "referral"
  | "profile_completion";

export type CampaignChannel = "sms" | "email" | "notification" | "social";

export type ShareChannelKey =
  | "telegram"
  | "whatsapp"
  | "instagram"
  | "copy_link"
  | "sms";

export type CampaignFormState = {
  name: string;
  triggerNote: string;
  rewardType: string;
  rewardAmount: string;
  validityDays: string;
  validityBeforeDays: string;
  validityAfterDays: string;
  usageLimit: string;
  usagePeriodDays: string;
  inactiveDays: string;
  abandonHours: string;
  messageValidityHours: string;
  reminderCount: string;
  referrerRewardType: string;
  referrerRewardAmount: string;
  refereeRewardType: string;
  refereeRewardAmount: string;
  referrerGrantCondition: string;
  minPurchaseAmount: string;
  maxInvites: string;
  maxInvitesUnlimited: boolean;
  linkValidityUnlimited: boolean;
  linkValidityDays: string;
  preventDuplicateAbuse: boolean;
  shareChannels: Record<ShareChannelKey, boolean>;
  profileFields: {
    phone: boolean;
    address: boolean;
    birthday: boolean;
  };
  channels: {
    sms: boolean;
    email: boolean;
    notification: boolean;
    social: boolean;
  };
  status: "active" | "paused";
};

export type CampaignTemplate = {
  id: CampaignKind;
  title: string;
  description: string;
  /** نوع API بک‌اند: festival | birthday | promotion | custom */
  apiType: "festival" | "birthday" | "promotion" | "custom";
  defaults: CampaignFormState;
};

export const CAMPAIGN_KIND_LABELS: Record<CampaignKind, string> = {
  welcome: "خوش‌آمدگویی",
  winback: "بازگشت مشتری",
  birthday: "تولد",
  abandoned_cart: "سبد رهاشده",
  referral: "دعوت دوستان",
  profile_completion: "تکمیل پروفایل",
};

const baseChannels = {
  sms: false,
  email: false,
  notification: false,
  social: false,
};

const baseShareChannels: Record<ShareChannelKey, boolean> = {
  telegram: false,
  whatsapp: false,
  instagram: false,
  copy_link: false,
  sms: false,
};

const baseForm = (partial: Partial<CampaignFormState>): CampaignFormState => {
  const { channels, profileFields, shareChannels, ...rest } = partial;
  return {
    name: "",
    triggerNote: "",
    rewardType: "",
    rewardAmount: "",
    validityDays: "",
    validityBeforeDays: "",
    validityAfterDays: "",
    usageLimit: "once_per_user",
    usagePeriodDays: "",
    inactiveDays: "",
    abandonHours: "",
    messageValidityHours: "",
    reminderCount: "",
    referrerRewardType: "",
    referrerRewardAmount: "",
    refereeRewardType: "",
    refereeRewardAmount: "",
    referrerGrantCondition: "after_first_purchase",
    minPurchaseAmount: "",
    maxInvites: "",
    maxInvitesUnlimited: true,
    linkValidityUnlimited: true,
    linkValidityDays: "30",
    preventDuplicateAbuse: true,
    status: "active",
    ...rest,
    channels: { ...baseChannels, ...(channels || {}) },
    shareChannels: { ...baseShareChannels, ...(shareChannels || {}) },
    profileFields: {
      phone: true,
      address: true,
      birthday: true,
      ...(profileFields || {}),
    },
  };
};

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "welcome",
    title: "خوش‌آمدگویی (Welcome)",
    description: "پاداش عضویت جدید در باشگاه مشتریان",
    apiType: "festival",
    defaults: baseForm({
      name: "خوش‌آمدگویی اعضای جدید",
      triggerNote: "عضویت جدید در باشگاه مشتریان",
      rewardType: "percent_discount",
      rewardAmount: "10",
      validityDays: "7",
      usageLimit: "once_per_user",
      channels: { ...baseChannels, sms: true, email: true, notification: true },
    }),
  },
  {
    id: "winback",
    title: "بازگشت مشتری (Win-back)",
    description: "بازگرداندن مشتریان غیرفعال با تخفیف اختصاصی",
    apiType: "promotion",
    defaults: baseForm({
      name: "بازگشت مشتریان غیرفعال",
      triggerNote: "عدم خرید طی X روز",
      inactiveDays: "60",
      rewardType: "exclusive_percent",
      rewardAmount: "15",
      validityDays: "5",
      usageLimit: "once_per_period",
      usagePeriodDays: "90",
      channels: { ...baseChannels, sms: true, email: true },
    }),
  },
  {
    id: "birthday",
    title: "کمپین تولد",
    description: "هدیه و پاداش در بازه تاریخ تولد کاربر",
    apiType: "birthday",
    defaults: baseForm({
      name: "هدیه تولد",
      triggerNote: "تاریخ تولد کاربر (نیاز به فیلد پروفایل)",
      rewardType: "double_points",
      rewardAmount: "2",
      validityBeforeDays: "3",
      validityAfterDays: "3",
      usageLimit: "once_per_year",
      channels: { ...baseChannels, sms: true, email: true },
    }),
  },
  {
    id: "abandoned_cart",
    title: "سبد خرید رها شده",
    description: "یادآوری و امتیاز تشویقی برای تکمیل خرید",
    apiType: "custom",
    defaults: baseForm({
      name: "یادآوری سبد خرید",
      triggerNote: "رها شدن سبد بیش از ۲۴ ساعت",
      abandonHours: "24",
      rewardType: "bonus_points",
      rewardAmount: "100",
      messageValidityHours: "48",
      reminderCount: "2",
      usageLimit: "per_abandonment",
      channels: { ...baseChannels, sms: true, email: true },
    }),
  },
  {
    id: "referral",
    title: "دعوت از دوستان (Referral)",
    description: "پاداش دعوت‌کننده و دعوت‌شونده پس از خرید اول",
    apiType: "custom",
    defaults: baseForm({
      name: "دعوت از دوستان",
      triggerNote: "ثبت خرید اول کاربر دعوت‌شده",
      referrerRewardType: "fixed_points",
      referrerRewardAmount: "200",
      refereeRewardType: "wallet_credit",
      refereeRewardAmount: "20000",
      referrerGrantCondition: "after_first_purchase",
      minPurchaseAmount: "200000",
      maxInvitesUnlimited: true,
      maxInvites: "10",
      linkValidityUnlimited: true,
      linkValidityDays: "30",
      preventDuplicateAbuse: true,
      shareChannels: {
        telegram: true,
        whatsapp: true,
        instagram: true,
        copy_link: true,
        sms: true,
      },
      channels: { ...baseChannels, social: true },
    }),
  },
  {
    id: "profile_completion",
    title: "تکمیل پروفایل",
    description: "امتیاز ثابت برای تکمیل فیلدهای مشخص پروفایل",
    apiType: "custom",
    defaults: baseForm({
      name: "تکمیل اطلاعات کاربری",
      triggerNote: "تکمیل فیلدهای مشخص‌شده (شماره، آدرس، تولد)",
      rewardType: "fixed_points",
      rewardAmount: "200",
      usageLimit: "once_per_user",
      profileFields: { phone: true, address: true, birthday: true },
      channels: { ...baseChannels, notification: true },
    }),
  },
];

export function getCampaignTemplate(kind: CampaignKind | string | null) {
  return CAMPAIGN_TEMPLATES.find((t) => t.id === kind) || null;
}

export const REWARD_TYPE_OPTIONS: Record<
  CampaignKind,
  { value: string; label: string }[]
> = {
  welcome: [
    { value: "percent_discount", label: "درصد تخفیف" },
    { value: "fixed_points", label: "امتیاز ثابت" },
  ],
  winback: [{ value: "exclusive_percent", label: "درصد تخفیف اختصاصی" }],
  birthday: [
    { value: "double_points", label: "امتیاز دو برابر" },
    { value: "fixed_discount_code", label: "کد تخفیف ثابت" },
  ],
  abandoned_cart: [
    { value: "bonus_points", label: "امتیاز اضافه در صورت تکمیل خرید" },
  ],
  referral: [],
  profile_completion: [{ value: "fixed_points", label: "امتیاز ثابت" }],
};

export const USAGE_LIMIT_OPTIONS: { value: string; label: string }[] = [
  { value: "once_per_user", label: "یک‌بار برای هر کاربر" },
  { value: "once_per_period", label: "یک‌بار در هر بازه زمانی" },
  { value: "once_per_year", label: "یک‌بار در سال" },
  { value: "per_abandonment", label: "به‌ازای هر رهاسازی سبد" },
];

export const REFERRER_REWARD_OPTIONS = [
  { value: "fixed_points", label: "امتیاز ثابت" },
  { value: "wallet_credit", label: "اعتبار کیف پول" },
  { value: "percent_discount", label: "درصد تخفیف" },
];

export const REFEREE_REWARD_OPTIONS = [
  { value: "wallet_credit", label: "اعتبار کیف پول" },
  { value: "first_purchase_code", label: "کد تخفیف اولین خرید" },
];

export const REFERRER_GRANT_OPTIONS = [
  { value: "after_register", label: "بلافاصله بعد از ثبت‌نام" },
  { value: "after_first_purchase", label: "بعد از اولین خرید دعوت‌شونده" },
];

export const SHARE_CHANNEL_OPTIONS: {
  key: ShareChannelKey;
  label: string;
}[] = [
  { key: "telegram", label: "تلگرام" },
  { key: "whatsapp", label: "واتساپ" },
  { key: "instagram", label: "اینستاگرام" },
  { key: "copy_link", label: "کپی لینک" },
  { key: "sms", label: "پیامک" },
];
