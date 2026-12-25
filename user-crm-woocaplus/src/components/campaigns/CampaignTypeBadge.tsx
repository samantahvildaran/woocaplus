// components/campaigns/CampaignTypeBadge.tsx
"use client";

import { type CampaignType } from "@/data/campaigns";

interface CampaignTypeBadgeProps {
  type: CampaignType;
}

const STYLES: Record<string, string> = {
  خوش‌آمدگویی:
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#3b82f6] bg-[#3b82f6]/10 text-[#3b82f6]",
  "بازگشت مشتری":
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b]",
  تولد:
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]",
  "سبد رهاشده":
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#ef4444] bg-[#ef4444]/10 text-[#ef4444]",
  "دعوت دوستان":
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#8b5cf6] bg-[#8b5cf6]/10 text-[#8b5cf6]",
  "تکمیل پروفایل":
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#06b6d4] bg-[#06b6d4]/10 text-[#06b6d4]",
  تخفیف:
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#3b82f6] bg-[#3b82f6]/10 text-[#3b82f6]",
  "امتیاز دوبل":
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b]",
  هدیه:
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]",
  چالش:
    "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#8b5cf6] bg-[#8b5cf6]/10 text-[#8b5cf6]",
};

const FALLBACK =
  "inline-flex rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#94a3b8] bg-[#94a3b8]/10 text-[#94a3b8]";

export default function CampaignTypeBadge({ type }: CampaignTypeBadgeProps) {
  return <span className={STYLES[type] || FALLBACK}>{type}</span>;
}
