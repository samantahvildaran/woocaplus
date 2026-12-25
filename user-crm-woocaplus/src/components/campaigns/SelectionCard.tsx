"use client";

import React from "react";

interface SelectionCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick: () => void;
}

export default function SelectionCard({
  title,
  description,
  icon,
  isSelected,
  onClick,
}: SelectionCardProps) {
  return (
    <div
      onClick={onClick}
      className={`group flex cursor-pointer items-start gap-4 rounded-xl border p-5 transition-all duration-200 hover:shadow-md ${
        isSelected
          ? "border-[var(--color-brand-700)] bg-[var(--color-bg-brand-soft)] ring-1 ring-[var(--color-brand-700)]"
          : "border-[var(--color-border-panel)] bg-[var(--color-bg-panel)] hover:border-[var(--color-brand-700)/50]"
      }`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${
          isSelected
            ? "bg-[var(--color-brand-700)] text-[var(--color-text-inverse)]"
            : "bg-[var(--color-bg-page)] text-[var(--color-brand-700)] group-hover:bg-[var(--color-bg-brand-soft)]"
        }`}
      >
        {icon}
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <h3
          className={`font-bold text-lg ${
            isSelected
              ? "text-[var(--color-brand-900)]"
              : "text-[var(--color-text-primary)]"
          }`}
        >
          {title}
        </h3>
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
          {description}
        </p>
      </div>
      <div className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-base)] bg-[var(--color-bg-page)]">
        {isSelected && (
          <div className="h-2.5 w-2.5 rounded-full bg-[var(--color-brand-700)] shadow-[var(--shadow-brand)]" />
        )}
      </div>
    </div>
  );
}
