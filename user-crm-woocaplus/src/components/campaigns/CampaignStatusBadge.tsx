// components/campaigns/CampaignStatusBadge.tsx
"use client";

import { type CampaignStatus } from "@/data/campaigns";

interface CampaignStatusBadgeProps {
  status: CampaignStatus;
}

export default function CampaignStatusBadge({
  status,
}: CampaignStatusBadgeProps) {
  const getStatusBadgeClass = (s: CampaignStatus) => {
    switch (s) {
      case "فعال":
        return "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#10b981] bg-[#10b981]/10 text-[#10b981]";
      case "زمان‌بندی":
        return "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b]";
      case "تمام‌شده":
        return "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#94a3b8] bg-[#94a3b8]/10 text-[#94a3b8]";
      case "متوقف":
        return "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#dc2626] bg-[#dc2626]/10 text-[#dc2626]";
      default:
        return "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium border-[#94a3b8] bg-[#94a3b8]/10 text-[#94a3b8]";
    }
  };

  const getStatusDotClass = (s: CampaignStatus) => {
    switch (s) {
      case "فعال":
        return "h-1.5 w-1.5 rounded-full bg-[#10b981]";
      case "زمان‌بندی":
        return "h-1.5 w-1.5 rounded-full bg-[#f59e0b]";
      case "تمام‌شده":
        return "h-1.5 w-1.5 rounded-full bg-[#94a3b8]";
      case "متوقف":
        return "h-1.5 w-1.5 rounded-full bg-[#dc2626]";
      default:
        return "h-1.5 w-1.5 rounded-full bg-[#94a3b8]";
    }
  };

  return (
    <span className={getStatusBadgeClass(status)}>
      <span className={getStatusDotClass(status)} />
      {status}
    </span>
  );
}
