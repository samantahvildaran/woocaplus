// utils/export-excel.ts
import * as XLSX from "xlsx";
import type { CampaignRow } from "@/data/campaigns";
import type {
  LoyaltyBackupCustomer,
  LoyaltyBackupData,
} from "@/lib/woocaplus-api";

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("fa-IR") : "—";

const fmtRate = (rate: number) => `${(rate * 100).toFixed(1)}٪`;
const yesNo = (value: boolean) => (value ? "بله" : "خیر");

const rewardTypeLabels: Record<string, string> = {
  cashback: "کش‌بک",
  free_shipping: "ارسال رایگان",
  discount: "تخفیف",
};

function jsonText(value: unknown): string {
  if (value === null || value === undefined) return "—";

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function normalizeText(value: string | null | undefined): string {
  return value?.trim() || "—";
}

function byCustomerName(
  left: LoyaltyBackupCustomer,
  right: LoyaltyBackupCustomer,
): number {
  return (
    (left.fullName || "").localeCompare(right.fullName || "", "fa") ||
    Number(left.wpCustomerId || 0) - Number(right.wpCustomerId || 0)
  );
}

function setSheetLayout(
  worksheet: XLSX.WorkSheet,
  widths: number[],
  hasHeader = true,
) {
  worksheet["!cols"] = widths.map((wch) => ({ wch }));

  if (hasHeader && worksheet["!ref"]) {
    worksheet["!autofilter"] = {
      ref: worksheet["!ref"],
    };
  }

  // نمایش راست‌به‌چپ در Excel
  (
    worksheet as XLSX.WorkSheet & {
      "!views"?: Array<{ RTL: boolean }>;
    }
  )["!views"] = [{ RTL: true }];
}

function appendJsonSheet(
  workbook: XLSX.WorkBook,
  sheetName: string,
  rows: Record<string, unknown>[],
  widths: number[],
) {
  const worksheet = XLSX.utils.json_to_sheet(
    rows.length > 0 ? rows : [{ پیام: "داده‌ای ثبت نشده است" }],
  );

  setSheetLayout(worksheet, widths);
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
}

function appendSummarySheet(
  workbook: XLSX.WorkBook,
  rows: Array<[string, string | number]>,
) {
  const worksheet = XLSX.utils.aoa_to_sheet([["عنوان", "مقدار"], ...rows]);

  setSheetLayout(worksheet, [38, 30]);
  XLSX.utils.book_append_sheet(workbook, worksheet, "خلاصه");
}

export const exportCampaignsToExcel = (data: CampaignRow[]) => {
  const exportData = data.map((row) => ({
    شناسه: row.id,
    "نام کمپین": row.name,
    توضیح: row.subtitle,
    نوع: row.type,
    وضعیت: row.status,
    "تاریخ شروع": fmtDate(row.startAt),
    "تاریخ پایان": fmtDate(row.endAt),
    "کل شرکت‌کنندگان": row.participantsTotal,
    "شرکت‌کنندگان امروز": row.participantsToday,
    "نرخ تبدیل": fmtRate(row.conversionRate),
    "کل خریدها": row.totalPurchases || 0,
    "تعداد تخفیف": row.totalDiscounts || 0,
    "مبلغ تخفیف (تومان)": row.totalDiscountAmount || 0,
    "میانگین به ازای کاربر": row.amountPerUser || 0,
  }));

  const workbook = XLSX.utils.book_new();

  appendJsonSheet(
    workbook,
    "کمپین‌ها",
    exportData,
    [12, 20, 40, 12, 12, 20, 20, 18, 20, 14, 14, 14, 22, 22],
  );

  const fileDate = new Date().toLocaleDateString("fa-IR").replaceAll("/", "-");

  XLSX.writeFile(workbook, `گزارش-کمپین‌ها-${fileDate}.xlsx`, {
    compression: true,
  });
};

export const exportLoyaltyBackupToExcel = (data: LoyaltyBackupData) => {
  const workbook = XLSX.utils.book_new();

  const customers = [...data.customers].sort(byCustomerName);
  const members = [...data.members].sort(
    (left, right) =>
      (left.loyaltyTier || left.loyaltyLevel || "بدون سطح").localeCompare(
        right.loyaltyTier || right.loyaltyLevel || "بدون سطح",
        "fa",
      ) ||
      right.totalPoints - left.totalPoints ||
      byCustomerName(left, right),
  );

  appendSummarySheet(workbook, [
    ["نسخه ساختار فایل", data.schemaVersion],
    ["تاریخ تهیه نسخه پشتیبان", fmtDate(data.exportedAt)],
    ["تعداد کل مشتریان", data.summary.customersCount],
    ["تعداد اعضای باشگاه", data.summary.clubMembersCount],
    ["تعداد مشتریان عادی", data.summary.regularCustomersCount],
    ["اعضای فعال باشگاه", data.summary.activeClubMembersCount],
    ["اعضای غیرفعال باشگاه", data.summary.inactiveClubMembersCount],
    ["اعضای دارای شماره موبایل", data.summary.membersWithPhoneCount],
    ["اعضای دارای ایمیل", data.summary.membersWithEmailCount],
    ["تعداد سطح‌ها", data.summary.tiersCount],
    ["تعداد پاداش سطح‌ها", data.summary.rewardsCount],
    ["مجموع امتیاز کل اعضا", data.summary.totalPoints],
    ["مجموع امتیاز قابل استفاده", data.summary.totalUsablePoints],
    ["مجموع امتیاز مصرف‌شده", data.summary.totalSpentPoints],
    ["مجموع موجودی کش‌بک باشگاه (تومان)", data.summary.totalCashbackBalance],
    [
      "مجموع موجودی کیف پول باشگاه (تومان)",
      data.summary.totalClubWalletBalance,
    ],
    ["مجموع خرید همه مشتریان (تومان)", data.summary.totalCustomerSpend],
    ["مجموع سفارش همه مشتریان", data.summary.totalCustomerOrders],
    [
      "توضیح",
      "هر مشتری در Sheetهای مشتریان و اعضای باشگاه، یک ردیف مستقل دارد.",
    ],
  ]);

  appendJsonSheet(
    workbook,
    "همه مشتریان",
    customers.map((customer) => ({
      "شناسه داخلی ووکاپلاس": customer.id,
      "شناسه مشتری ووکامرس": customer.wpCustomerId ?? "—",
      "شناسه کاربر وردپرس": customer.wpUserId ?? "—",
      نام: normalizeText(customer.firstName),
      "نام خانوادگی": normalizeText(customer.lastName),
      "نام کامل": normalizeText(customer.fullName),
      موبایل: normalizeText(customer.phone),
      ایمیل: normalizeText(customer.email),
      "تاریخ تولد": fmtDate(customer.dateOfBirth),
      استان: normalizeText(customer.province),
      شهر: normalizeText(customer.city),
      آدرس: normalizeText(customer.address),
      "کد پستی": normalizeText(customer.postalCode),
      "عضو باشگاه": yesNo(customer.isMember),
      "کد عضویت": normalizeText(customer.memberCode),
      سطح: customer.loyaltyTier || customer.loyaltyLevel || "عادی",
      "امتیاز کل": customer.totalPoints,
      "امتیاز قابل استفاده": customer.usablePoints,
      "موجودی کش‌بک": customer.loyaltyCashbackBalance,
      "مجموع خرید (تومان)": customer.totalSpent,
      "تعداد سفارش": customer.orderCount,
      "اولین سفارش": fmtDate(customer.firstOrderAt),
      "آخرین سفارش": fmtDate(customer.lastOrderAt),
      فعال: yesNo(customer.isActive),
      "تاریخ ایجاد": fmtDate(customer.createdAt),
      "آخرین بروزرسانی": fmtDate(customer.updatedAt),
    })),
    [
      38, 22, 22, 18, 20, 28, 18, 30, 20, 16, 16, 40, 16, 14, 18, 18, 16, 22,
      20, 24, 16, 22, 22, 12, 22, 24,
    ],
  );

  appendJsonSheet(
    workbook,
    "اعضای باشگاه",
    members.map((member) => ({
      "شناسه داخلی ووکاپلاس": member.id,
      "شناسه مشتری ووکامرس": member.wpCustomerId ?? "—",
      "شناسه کاربر وردپرس": member.wpUserId ?? "—",
      "نام و نام خانوادگی": normalizeText(member.fullName),
      موبایل: normalizeText(member.phone),
      ایمیل: normalizeText(member.email),
      "کد عضویت": normalizeText(member.memberCode),
      "سطح فعلی": member.loyaltyTier || member.loyaltyLevel || "بدون سطح",
      "عضو ثبت‌شده": yesNo(member.isMember),
      فعال: yesNo(member.isActive),
      "تاریخ عضویت": fmtDate(member.joinedAt),
      "آخرین سفارش باشگاهی": fmtDate(member.loyaltyLastOrderAt),
      "امتیاز جاری": member.loyaltyPoints,
      "امتیاز کل": member.totalPoints,
      "امتیاز قابل استفاده": member.usablePoints,
      "امتیاز مصرف‌شده": member.spentPoints,
      "موجودی کش‌بک (تومان)": member.loyaltyCashbackBalance,
      "موجودی کیف پول باشگاه": member.walletBalance,
      "مجموع خرید (تومان)": member.totalSpent,
      "تعداد سفارش": member.orderCount,
    })),
    [
      38, 22, 22, 28, 18, 30, 18, 20, 16, 12, 22, 24, 16, 16, 22, 20, 26, 26,
      24, 16,
    ],
  );

  appendJsonSheet(
    workbook,
    "امتیاز و سطح اعضا",
    members.map((member) => ({
      "شناسه مشتری ووکامرس": member.wpCustomerId ?? "—",
      "کد عضویت": normalizeText(member.memberCode),
      "نام و نام خانوادگی": normalizeText(member.fullName),
      "سطح نمایشی": normalizeText(member.loyaltyLevel),
      "سطح فنی": normalizeText(member.loyaltyTier),
      "امتیاز جاری": member.loyaltyPoints,
      "امتیاز کل": member.totalPoints,
      "امتیاز قابل استفاده": member.usablePoints,
      "امتیاز مصرف‌شده": member.spentPoints,
      "آخرین سفارش باشگاهی": fmtDate(member.loyaltyLastOrderAt),
    })),
    [22, 18, 28, 18, 18, 16, 16, 22, 20, 24],
  );

  appendJsonSheet(
    workbook,
    "کیف پول و کش‌بک",
    members.map((member) => ({
      "شناسه مشتری ووکامرس": member.wpCustomerId ?? "—",
      "کد عضویت": normalizeText(member.memberCode),
      "نام و نام خانوادگی": normalizeText(member.fullName),
      "موجودی کش‌بک باشگاه (تومان)": member.loyaltyCashbackBalance,
      "موجودی کیف پول باشگاه (تومان)": member.walletBalance,
      "مجموع واریز کیف پول": member.walletDeposit,
      "مجموع برداشت کیف پول": member.walletWithdraw,
    })),
    [22, 18, 28, 30, 30, 24, 24],
  );

  appendJsonSheet(
    workbook,
    "خلاصه خرید اعضا",
    members.map((member) => ({
      "شناسه مشتری ووکامرس": member.wpCustomerId ?? "—",
      "کد عضویت": normalizeText(member.memberCode),
      "نام و نام خانوادگی": normalizeText(member.fullName),
      "مجموع خرید (تومان)": member.totalSpent,
      "تعداد سفارش": member.orderCount,
      "اولین سفارش": fmtDate(member.firstOrderAt),
      "آخرین سفارش": fmtDate(member.lastOrderAt),
      "آخرین سفارش باشگاهی": fmtDate(member.loyaltyLastOrderAt),
    })),
    [22, 18, 28, 24, 16, 22, 22, 24],
  );

  appendJsonSheet(
    workbook,
    "توزیع سطح اعضا",
    data.tierDistribution.map((row) => ({
      "نام سطح": row.tierName,
      "تعداد اعضا": row.membersCount,
    })),
    [24, 18],
  );

  appendJsonSheet(
    workbook,
    "تعریف سطح‌بندی",
    data.tiers.map((tier) => ({
      "شناسه سطح": tier.id,
      "نام سطح": tier.name,
      "از امتیاز": tier.fromPoints,
      "تا امتیاز": tier.toPoints,
      اولویت: tier.priority,
      فعال: yesNo(tier.isActive),
      "تعداد پاداش": tier.rewards.length,
      "تاریخ ایجاد": fmtDate(tier.createdAt),
      "آخرین بروزرسانی": fmtDate(tier.updatedAt),
    })),
    [38, 22, 16, 16, 14, 12, 16, 22, 24],
  );

  appendJsonSheet(
    workbook,
    "پاداش سطح‌ها",
    data.tiers.flatMap((tier) =>
      tier.rewards.map((reward) => ({
        "شناسه پاداش": reward.id,
        "شناسه سطح": tier.id,
        "نام سطح": tier.name,
        "نوع پاداش": rewardTypeLabels[reward.type] || reward.type,
        مقدار: reward.value ?? "—",
        "تاریخ ایجاد": fmtDate(reward.createdAt),
      })),
    ),
    [38, 38, 22, 20, 16, 22],
  );

  appendJsonSheet(
    workbook,
    "تنظیمات امتیاز",
    data.settings
      ? [
          {
            "شناسه تنظیمات": data.settings.id,
            "واحد امتیاز": data.settings.pointsUnit,
            "ارزش هر واحد (تومان)": data.settings.amountPerUnit,
            "Point Value قدیمی": data.settings.pointValue,
            ارز: data.settings.currency,
            فعال: yesNo(data.settings.isActive),
            "دریافت امتیاز فعال": yesNo(data.settings.earningEnabled),
            "مصرف امتیاز فعال": yesNo(data.settings.redeemEnabled),
            "دوره رتبه‌بندی (روز)":
              data.settings.rankingPeriodDays ?? "مادام‌العمر",
            "آستانه ریزش (روز)": data.settings.churnDays,
            "تاریخ حذف": fmtDate(data.settings.deletedAt),
            "تاریخ ایجاد": fmtDate(data.settings.createdAt),
            "آخرین بروزرسانی": fmtDate(data.settings.updatedAt),
          },
        ]
      : [],
    [38, 16, 24, 24, 12, 12, 22, 22, 24, 20, 22, 22, 24],
  );

  appendJsonSheet(
    workbook,
    "اطلاعات فنی",
    customers.map((customer) => ({
      "شناسه داخلی ووکاپلاس": customer.id,
      "شناسه مشتری ووکامرس": customer.wpCustomerId ?? "—",
      "نام و نام خانوادگی": normalizeText(customer.fullName),
      "نوع محل ذخیره": normalizeText(customer.storageType),
      "آخرین بروزرسانی منبع": fmtDate(customer.sourceUpdatedAt),
      "آخرین مشاهده": fmtDate(customer.lastSeenAt),
      "تاریخ حذف در منبع": fmtDate(customer.sourceDeletedAt),
      "تاریخ ایجاد در پنل": fmtDate(customer.createdAt),
      "آخرین بروزرسانی پنل": fmtDate(customer.updatedAt),
      "متادیتای خام": jsonText(customer.metadata),
    })),
    [38, 22, 28, 18, 24, 22, 22, 22, 24, 60],
  );

  const fileDate = new Date().toLocaleDateString("fa-IR").replaceAll("/", "-");

  XLSX.writeFile(
    workbook,
    `نسخه-پشتیبان-مرتب-مشتریان-و-باشگاه-${fileDate}.xlsx`,
    {
      compression: true,
    },
  );
};
