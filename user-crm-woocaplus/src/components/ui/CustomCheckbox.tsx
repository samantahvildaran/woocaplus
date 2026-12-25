"use client";

import { Check } from "lucide-react";

interface CustomCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export default function CustomCheckbox({
  label,
  checked,
  onChange,
}: CustomCheckboxProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2 group select-none">
      <div className="relative flex items-center">
        <input
          type="checkbox"
          autoComplete="off"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <div
          className={`flex h-5 w-5 items-center justify-center rounded border transition-all duration-200 ${
            checked
              ? "border-brand bg-brand"
              : "border-border-base bg-bg-panel group-hover:border-brand/50"
          }`}
        >
          <Check
            size={14}
            strokeWidth={3}
            className={`text-white transition-transform duration-200 ${
              checked ? "scale-100" : "scale-0"
            }`}
          />
        </div>
      </div>
      <span className="text-[13px] font-medium text-text-secondary transition-colors group-hover:text-text-primary">
        {label}
      </span>
    </label>
  );
}
