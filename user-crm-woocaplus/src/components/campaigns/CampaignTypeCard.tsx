"use client";

import React from "react";

interface CampaignTypeCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick: () => void;
  badge?: string;
}

export default function CampaignTypeCard({
  title,
  description,
  icon,
  isSelected,
  onClick,
  badge,
}: CampaignTypeCardProps) {
  return (
    <div
      onClick={onClick}
      className={`relative flex cursor-pointer flex-col items-center text-center gap-3 rounded-xl border p-4 transition-all duration-200 hover:shadow-md h-full ${
        isSelected
          ? "border-[var(--color-brand-700)] bg-[var(--color-bg-brand-soft)] ring-1 ring-[var(--color-brand-700)]"
          : "border-[var(--color-border-panel)] bg-[var(--color-bg-panel)] hover:border-[var(--color-brand-700)/50]"
      }`}
    >
      {badge && (
        <span className="absolute top-3 right-3 rounded-full bg-[var(--color-danger)/10] text-[var(--color-danger)] border border-[var(--color-danger)/20] px-2 py-0.5 text-[10px] font-bold">
          {badge}
        </span>
      )}
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors mb-2 ${
          isSelected
            ? "bg-[var(--color-brand-700)] text-[var(--color-text-inverse)]"
            : "bg-[var(--color-bg-page)] text-[var(--color-brand-700)] group-hover:bg-[var(--color-bg-brand-soft)]"
        }`}
      >
        {icon}
      </div>
      <div className="flex flex-col gap-1">
        <h3
          className={`font-bold text-sm ${
            isSelected
              ? "text-[var(--color-brand-900)]"
              : "text-[var(--color-text-primary)]"
          }`}
        >
          {title}
        </h3>
        <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed px-1">
          {description}
        </p>
      </div>
    </div>
  );
}
