// components/ui/PriceInput.tsx
"use client";

import React, { useState, useEffect } from "react";

interface PriceInputProps {
  value: number | string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  label?: string;
  icon?: React.ReactNode;
}

export function formatPrice(price: number | string): string {
  if (!price || price === "0") return "";
  const num =
    typeof price === "string" ? parseInt(price.replace(/\D/g, ""), 10) : price;
  if (!num || isNaN(num)) return "";
  return num.toLocaleString("en-US");
}

export function unformatPrice(formatted: string): string {
  return formatted.replace(/\D/g, "");
}

export default function PriceInput({
  value,
  onChange,
  className = "",
  placeholder = "0",
  disabled = false,
  required = false,
  label,
  icon,
}: PriceInputProps) {
  const getDisplayValue = () => {
    if (!value || value === "0" || value === 0) return "";
    const num =
      typeof value === "string"
        ? parseInt(value.replace(/\D/g, ""), 10)
        : value;
    if (!num || isNaN(num)) return "";
    return num.toLocaleString("en-US");
  };

  const [displayValue, setDisplayValue] = useState(getDisplayValue());

  useEffect(() => {
    setDisplayValue(getDisplayValue());
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // فقط عدد نگه دار
    const digits = raw.replace(/\D/g, "");

    if (digits === "") {
      setDisplayValue("");
      onChange("0");
      return;
    }

    const num = parseInt(digits, 10);
    const formatted = num.toLocaleString("en-US");
    setDisplayValue(formatted);
    onChange(String(num));
  };

  return (
    <div>
      {label && (
        <label className="mb-2 block text-right text-sm font-semibold text-gray-700 dark:text-gray-300">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}
        <input
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          className={`w-full rounded-xl border border-gray-200 bg-white py-3 text-right text-sm text-gray-900 outline-none transition-all placeholder:text-right placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-600 ${icon ? "pr-10" : "pr-4"} pl-4 ${className}`}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoComplete="off"
          dir="ltr"
          style={{ textAlign: "right" }}
        />
      </div>
    </div>
  );
}
