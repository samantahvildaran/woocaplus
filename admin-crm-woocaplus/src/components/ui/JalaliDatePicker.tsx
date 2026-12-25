"use client";
import Button from "@/components/ui/Button";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";

interface JalaliDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
}

const J_MONTHS = [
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

const J_WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

// -----------------------------
// Jalali / Gregorian Conversion
// -----------------------------

function div(a: number, b: number) {
  return Math.floor(a / b);
}

function gregorianToJalali(gy: number, gm: number, gd: number) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

  let jy: number;
  if (gy > 1600) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }

  const gy2 = gm > 2 ? gy + 1 : gy;

  let days =
    365 * gy +
    div(gy2 + 3, 4) -
    div(gy2 + 99, 100) +
    div(gy2 + 399, 400) -
    80 +
    gd +
    g_d_m[gm - 1];

  jy += 33 * div(days, 12053);
  days %= 12053;

  jy += 4 * div(days, 1461);
  days %= 1461;

  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }

  const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);

  return { year: jy, month: jm, day: jd };
}

function jalaliToGregorian(jy: number, jm: number, jd: number) {
  let gy: number;

  if (jy > 979) {
    gy = 1600;
    jy -= 979;
  } else {
    gy = 621;
  }

  let days =
    365 * jy +
    div(jy, 33) * 8 +
    div((jy % 33) + 3, 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  gy += 400 * div(days, 146097);
  days %= 146097;

  if (days > 36524) {
    gy += 100 * div(--days, 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * div(days, 1461);
  days %= 1461;

  if (days > 365) {
    gy += div(days - 1, 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;

  const sal_a = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  let gm = 0;
  for (gm = 1; gm <= 12 && gd > sal_a[gm]; gm++) {
    gd -= sal_a[gm];
  }

  return { year: gy, month: gm, day: gd };
}

// -----------------------------
// Date Utilities
// -----------------------------

function toPersianDigits(value: number | string) {
  return String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

function isLeapGregorian(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function isLeapJalali(year: number) {
  const g1 = jalaliToGregorian(year, 1, 1);
  const g2 = jalaliToGregorian(year + 1, 1, 1);

  const d1 = Date.UTC(g1.year, g1.month - 1, g1.day);
  const d2 = Date.UTC(g2.year, g2.month - 1, g2.day);

  return (d2 - d1) / 86400000 === 366;
}

function daysInJalaliMonth(year: number, month: number) {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isLeapJalali(year) ? 30 : 29;
}

// Saturday = 0 ... Friday = 6
function getFirstDayOfWeek(year: number, month: number) {
  const g = jalaliToGregorian(year, month, 1);
  const jsDay = new Date(Date.UTC(g.year, g.month - 1, g.day)).getUTCDay();
  return (jsDay + 1) % 7;
}

function getTodayJalali() {
  const now = new Date();
  return gregorianToJalali(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate(),
  );
}

function formatDisplayDate(year: number, month: number, day: number) {
  return `${toPersianDigits(day)} ${J_MONTHS[month - 1]} ${toPersianDigits(year)}`;
}

function parseValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

// -----------------------------
// Component
// -----------------------------

export default function JalaliDatePicker({
  value,
  onChange,
  label,
  placeholder = "انتخاب تاریخ",
  disabled = false,
  required = false,
}: JalaliDatePickerProps) {
  const ref = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [display, setDisplay] = useState("");
  const [year, setYear] = useState<number>(1405);
  const [month, setMonth] = useState<number>(2);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const today = useMemo(() => getTodayJalali(), []);
  const selectedDate = parseValue(value);

  useEffect(() => {
    if (selectedDate) {
      setYear(selectedDate.year);
      setMonth(selectedDate.month);
      setDisplay(
        formatDisplayDate(
          selectedDate.year,
          selectedDate.month,
          selectedDate.day,
        ),
      );
    } else {
      setYear(today.year);
      setMonth(today.month);
      setDisplay("");
    }
  }, [value, today.year, today.month, today.day]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setShowYearPicker(false);
        setShowMonthPicker(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const totalDays = daysInJalaliMonth(year, month);
  const firstDayOffset = getFirstDayOfWeek(year, month);
  const years = Array.from({ length: 151 }, (_, i) => 1300 + i);

  const handleSelectDate = (
    selectedYear: number,
    selectedMonth: number,
    selectedDay: number,
  ) => {
    const formattedValue = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;

    onChange(formattedValue);
    setDisplay(formatDisplayDate(selectedYear, selectedMonth, selectedDay));
    setYear(selectedYear);
    setMonth(selectedMonth);
    setOpen(false);
    setShowYearPicker(false);
    setShowMonthPicker(false);
  };

  const goToPrevMonth = () => {
    setShowYearPicker(false);
    setShowMonthPicker(false);

    if (month === 1) {
      setYear((prev) => prev - 1);
      setMonth(12);
    } else {
      setMonth((prev) => prev - 1);
    }
  };

  const goToNextMonth = () => {
    setShowYearPicker(false);
    setShowMonthPicker(false);

    if (month === 12) {
      setYear((prev) => prev + 1);
      setMonth(1);
    } else {
      setMonth((prev) => prev + 1);
    }
  };

  return (
    <div className="relative" ref={ref}>
      {label && (
        <label className="mb-2 block text-right text-sm font-semibold text-gray-700 dark:text-gray-300">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="relative">
        <Calendar
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          size={18}
        />
        <input
          type="text"
          value={display}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          readOnly
          placeholder={placeholder}
          disabled={disabled}
          className="w-full cursor-pointer rounded-xl border border-gray-200 bg-white py-3 pl-4 pr-10 text-right text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-600"
        />
      </div>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-3 shadow-xl dark:border-[#1e1e1e]/50 dark:bg-[#161616]">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <Button type="button" onClick={goToNextMonth} variant="primary" hideIcon className="px-2 py-1 dark:text-gray-300 dark:hover:bg-[#1e1e1e]">
              بعد
            </Button>

            <div className="flex items-center gap-1">
              {/* Year Selector */}
              <div className="relative">
                <Button type="button" onClick={(e) => { e.stopPropagation(); setShowYearPicker((prev) => !prev); setShowMonthPicker(false); }} variant="primary" hideIcon className="flex items-center gap-1 px-2 py-1.5 dark:text-white dark:hover:bg-[#1e1e1e]">
                  {toPersianDigits(year)}
                  <ChevronDown size={14} />
                </Button>

                {showYearPicker && (
                  <div className="absolute right-0 top-full z-20 mt-1 max-h-40 w-24 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-[#1e1e1e]/50 dark:bg-[#161616]">
                    {years.map((y) => (
                      <Button key={y} type="button" onClick={() => { setYear(y); setShowYearPicker(false); }} className={`w-full px-3 py-1.5 text-center text-sm ${ y === year ? "bg-[#3b82f6] text-white" : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#1e1e1e]" }`} variant="secondary" hideIcon>
                        {toPersianDigits(y)}
                      </Button>
                    ))}
                  </div>
                )}
              </div>

              {/* Month Selector */}
              <div className="relative">
                <Button type="button" onClick={(e) => { e.stopPropagation(); setShowMonthPicker((prev) => !prev); setShowYearPicker(false); }} variant="primary" hideIcon className="flex items-center gap-1 px-2 py-1.5 dark:text-white dark:hover:bg-[#1e1e1e]">
                  {J_MONTHS[month - 1]}
                  <ChevronDown size={14} />
                </Button>

                {showMonthPicker && (
                  <div className="absolute right-0 top-full z-20 mt-1 w-28 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-[#1e1e1e]/50 dark:bg-[#161616]">
                    {J_MONTHS.map((name, i) => (
                      <Button key={name} type="button" onClick={() => { setMonth(i + 1); setShowMonthPicker(false); }} className={`w-full px-3 py-1.5 text-right text-sm ${ i + 1 === month ? "bg-[#3b82f6] text-white" : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#1e1e1e]" }`} variant="secondary" hideIcon>
                        {name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Button type="button" onClick={goToPrevMonth} variant="primary" hideIcon className="px-2 py-1 dark:text-gray-300 dark:hover:bg-[#1e1e1e]">
              قبل
            </Button>
          </div>

          {/* Weekdays */}
          <div className="mb-2 grid grid-cols-7 gap-1">
            {J_WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-xs font-bold text-gray-500 dark:text-gray-400"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9" />
            ))}

            {Array.from({ length: totalDays }, (_, i) => {
              const day = i + 1;

              const isToday =
                year === today.year &&
                month === today.month &&
                day === today.day;

              const isSelected =
                !!selectedDate &&
                year === selectedDate.year &&
                month === selectedDate.month &&
                day === selectedDate.day;

              return (
                <Button key={day} type="button" onClick={() => handleSelectDate(year, month, day)} className={`h-9 rounded-lg text-sm transition-all ${ isSelected ? "bg-[#3b82f6] font-bold text-white" : isToday ? "border border-[#3b82f6] text-[#3b82f6]" : "text-gray-800 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-[#1e1e1e]" }`} variant="secondary" hideIcon>
                  {toPersianDigits(day)}
                </Button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3 dark:border-[#1e1e1e]">
            <Button type="button" onClick={() => { handleSelectDate(today.year, today.month, today.day); }} variant="primary" size="sm" hideIcon className="px-3 py-1.5">
              امروز
            </Button>

            <Button type="button" onClick={() => { onChange(""); setDisplay(""); setYear(today.year); setMonth(today.month); setOpen(false); setShowYearPicker(false); setShowMonthPicker(false); }} variant="danger" size="sm" hideIcon className="px-3 py-1.5 dark:hover:bg-red-500/10">
              پاک کردن
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
