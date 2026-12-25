"use client";

import { useState, useRef, useEffect, useId } from "react";
import { Calendar } from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";

interface JalaliDatePickerProps {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const toPersian = (num: number) =>
  String(num)
    .split("")
    .map((d) => persianDigits[parseInt(d)])
    .join("");

const monthNames = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const getDaysInMonth = (year: number, month: number) => {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return year % 4 === 3 ? 30 : 29;
};

const monthOptions: DropdownOption[] = monthNames.map((name, idx) => ({
  value: String(idx + 1),
  label: name,
}));

const yearOptions: DropdownOption[] = Array.from({ length: 100 }, (_, i) => {
  const year = 1350 + i;
  return {
    value: String(year),
    label: toPersian(year),
  };
});

export default function JalaliDatePicker({
  label,
  required,
  value,
  onChange,
  placeholder = "انتخاب تاریخ",
}: JalaliDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const getTodayParts = () => {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(new Date());

    const readPart = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((part) => part.type === type)?.value || 0);

    return [readPart("year"), readPart("month"), readPart("day")] as const;
  };

  const parseValue = (input: string) => {
    const parsed = input.split("-").map(Number);
    return parsed.length === 3 && parsed.every(Boolean)
      ? ([parsed[0], parsed[1], parsed[2]] as const)
      : getTodayParts();
  };

  const initialDate = parseValue(value);
  const [selectedYear, setSelectedYear] = useState(initialDate[0]);
  const [selectedMonth, setSelectedMonth] = useState(initialDate[1]);
  const [selectedDay, setSelectedDay] = useState<number | null>(
    value ? initialDate[2] : null,
  );
  const pickerId = useId().replace(/:/g, "");
  const labelId = `${pickerId}-label`;

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [year, month, day] = parseValue(value);
    setSelectedYear(year);
    setSelectedMonth(month);
    setSelectedDay(value ? day : null);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const displayedYear = selectedYear;
  const displayedMonth = selectedMonth;
  const displayedDay = selectedDay;

  const handleDateSelect = (day: number) => {
    setSelectedDay(day);
    const dateStr = `${displayedYear}-${String(displayedMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    onChange(dateStr);
    setIsOpen(false);
  };

  const displayValue = displayedDay
    ? `${toPersian(displayedDay)} ${monthNames[displayedMonth - 1]} ${toPersian(displayedYear)}`
    : "";

  const daysInMonth = getDaysInMonth(displayedYear, displayedMonth);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="relative" ref={dropdownRef}>
      {label && (
        <label id={labelId} className="mb-2 block text-sm font-semibold text-text-secondary">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-labelledby={label ? labelId : undefined}
        aria-label={label || placeholder}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="flex h-11 w-full items-center justify-between rounded-xl border border-border-base bg-bg-panel px-4 text-sm text-text-primary outline-none transition-all hover:border-brand focus:border-brand focus:ring-4 focus:ring-brand/10"
      >
        <span
          className={displayValue ? "text-text-primary" : "text-text-subtle"}
        >
          {displayValue || placeholder}
        </span>
        <Calendar size={18} className="text-text-subtle" />
      </button>

      {isOpen && (
        <div role="dialog" aria-label={label || "انتخاب تاریخ"} className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-border-base bg-bg-panel shadow-2xl">
          <div className="flex items-center gap-2 border-b border-border-base p-4">
            <div className="flex-1">
              <CustomDropdown
                options={monthOptions}
                value={String(displayedMonth)}
                onChange={(val) => {
                  setSelectedMonth(Number(val));
                  setSelectedDay(null);
                }}
                placeholder="ماه"
              />
            </div>

            <div className="flex-1">
              <CustomDropdown
                options={yearOptions}
                value={String(displayedYear)}
                onChange={(val) => {
                  setSelectedYear(Number(val));
                  setSelectedDay(null);
                }}
                placeholder="سال"
              />
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 p-4">
            {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day) => (
              <div
                key={day}
                className="flex h-8 items-center justify-center text-xs font-semibold text-text-muted"
              >
                {day}
              </div>
            ))}

            {days.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => handleDateSelect(day)}
                className={`flex h-8 items-center justify-center rounded-lg text-sm transition ${
                  day === displayedDay
                    ? "bg-brand font-bold text-white"
                    : "text-text-primary hover:bg-bg-brand-soft"
                }`}
              >
                {toPersian(day)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
