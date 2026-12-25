"use client";

import React from "react";
import {
  Cake,
  ShoppingCart,
  UserPlus,
  UserRoundCheck,
  Users,
  RotateCcw,
} from "lucide-react";
import CampaignTypeCard from "@/components/campaigns/CampaignTypeCard";
import {
  CAMPAIGN_TEMPLATES,
  type CampaignKind,
} from "@/data/campaign-templates";

const ICONS: Record<CampaignKind, React.ReactNode> = {
  welcome: <UserPlus className="h-6 w-6" />,
  winback: <RotateCcw className="h-6 w-6" />,
  birthday: <Cake className="h-6 w-6" />,
  abandoned_cart: <ShoppingCart className="h-6 w-6" />,
  referral: <Users className="h-6 w-6" />,
  profile_completion: <UserRoundCheck className="h-6 w-6" />,
};

interface Step1Props {
  selectedType: string | null;
  setSelectedType: (id: string) => void;
}

export default function Step1Selection({
  selectedType,
  setSelectedType,
}: Step1Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-1 text-xl font-bold text-text-primary">
          انتخاب نوع کمپین
        </h2>
        <p className="mb-6 text-sm text-text-secondary">
          یکی از کمپین‌های باشگاه مشتریان را انتخاب کنید تا فرم تنظیمات مربوط
          باز شود.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CAMPAIGN_TEMPLATES.map((t) => (
          <CampaignTypeCard
            key={t.id}
            title={t.title}
            description={t.description}
            icon={ICONS[t.id]}
            isSelected={selectedType === t.id}
            onClick={() => setSelectedType(t.id)}
          />
        ))}
      </div>
    </div>
  );
}
