// components/campaigns/CampaignsTableFooter.tsx
"use client";

import Button from "@/components/ui/Button";
import { PlusCircle, MessageSquare } from "lucide-react";

const toFa = (n: number) => n.toLocaleString("fa-IR");

interface CampaignsTableFooterProps {
  displayCount: number;
  totalMatching: number;
}

export default function CampaignsTableFooter({
  displayCount,
  totalMatching,
}: CampaignsTableFooterProps) {
  return (
    <div className="border-t border-border-base px-5 py-4 z-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-center text-[13px] text-text-muted sm:text-right">
          نمایش {toFa(displayCount)} رکورد
          {totalMatching > 30 && (
            <span className="mr-1 text-text-subtle">
              (از مجموع {toFa(totalMatching)} رکورد)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end">
          <Button
            href="/campaigns/new-campaigns"
            variant="primary"
            icon={PlusCircle}
          >
            ساخت کمپین جدید
          </Button>

          <Button
            href="/sales-marketing/send-lists"
            variant="progress"
            icon={MessageSquare}
          >
            ایجاد لیست ارسال پیامک
          </Button>
        </div>
      </div>
    </div>
  );
}
