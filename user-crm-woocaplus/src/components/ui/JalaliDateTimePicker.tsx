// components/ui/JalaliDateTimePicker.tsx
"use client";

import React, { useState, useEffect } from "react";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@radix-ui/react-popover";
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import jalaali from "jalaali-js";

interface JalaliDateTimePickerProps {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  label?: string;
  required?: boolean;
}

export const JalaliDateTimePicker = ({
  value,
  onChange,
  placeholder,
  label,
  required = false,
}: JalaliDateTimePickerProps) => {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("00:00");
  const [year, setYear] = useState(1403);
  const [month, setMonth] = useState(1);
  const [selectedDay, setSelectedDay] = useState(1);
  const [viewMode, setViewMode] = useState<"day" | "month" | "year">("day");
  const [yearPage, setYearPage] = useState(0);

  useEffect(() => {
    if (value) {
      const parts = value.split(" ");
      const dateParts = parts[0]?.split("/");
      const timePart = parts[1] || "00:00";

      if (dateParts && dateParts.length === 3) {
        setYear(parseInt(dateParts[0]));
        setMonth(parseInt(dateParts[1]));
        setSelectedDay(parseInt(dateParts[2]));
        setTime(timePart);
      }
    } else {
      const now = new Date();
      const jNow = jalaali.toJalaali(
        now.getFullYear(),
        now.getMonth() + 1,
        now.getDate(),
      );
      setYear(jNow.jy);
      setMonth(jNow.jm);
      setSelectedDay(jNow.jd);
      const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      setTime(timeStr);
    }
  }, [value]);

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

  const weekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

  const getDaysInMonth = (jy: number, jm: number): number => {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return jalaali.isLeapJalaaliYear(jy) ? 30 : 29;
  };

  const handleDateSelect = (day: number) => {
    setSelectedDay(day);
    const dateStr = `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
    onChange(`${dateStr} ${time}`);
  };

  const handleTimeChange = (newTime: string) => {
    setTime(newTime);
    const dateStr = `${year}/${String(month).padStart(2, "0")}/${String(selectedDay).padStart(2, "0")}`;
    onChange(`${dateStr} ${newTime}`);
  };

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  const handleMonthSelect = (m: number) => {
    setMonth(m);
    setViewMode("day");
  };

  const handleYearSelect = (y: number) => {
    setYear(y);
    setViewMode("month");
  };

  const handleToday = () => {
    const now = new Date();
    const jNow = jalaali.toJalaali(
      now.getFullYear(),
      now.getMonth() + 1,
      now.getDate(),
    );
    setYear(jNow.jy);
    setMonth(jNow.jm);
    setSelectedDay(jNow.jd);
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setTime(timeStr);
    const dateStr = `${jNow.jy}/${String(jNow.jm).padStart(2, "0")}/${String(jNow.jd).padStart(2, "0")}`;
    onChange(`${dateStr} ${timeStr}`);
    setViewMode("day");
  };

  const renderYearSelector = () => {
    const baseYear = 1390 + yearPage * 12;
    const years: React.ReactNode[] = [];

    for (let i = 0; i < 12; i++) {
      const y = baseYear + i;
      const isSelected = y === year;
      const now = new Date();
      const jNow = jalaali.toJalaali(
        now.getFullYear(),
        now.getMonth() + 1,
        now.getDate(),
      );
      const isCurrentYear = y === jNow.jy;

      years.push(
        <button
          key={y}
          type="button"
          onClick={() => handleYearSelect(y)}
          className={`rounded-lg p-3 text-sm font-medium transition-all ${
            isSelected
              ? "bg-brand text-white shadow-md"
              : isCurrentYear
                ? "border-2 border-brand text-brand"
                : "text-text-primary hover:bg-brand/10 hover:text-brand"
          }`}
        >
          {y}
        </button>,
      );
    }

    return <div className="grid grid-cols-4 gap-2">{years}</div>;
  };

  const renderMonthSelector = () => {
    const now = new Date();
    const jNow = jalaali.toJalaali(
      now.getFullYear(),
      now.getMonth() + 1,
      now.getDate(),
    );

    return (
      <div className="grid grid-cols-3 gap-2">
        {monthNames.map((name, index) => {
          const m = index + 1;
          const isSelected = m === month;
          const isCurrentMonth = year === jNow.jy && m === jNow.jm;

          return (
            <button
              key={m}
              type="button"
              onClick={() => handleMonthSelect(m)}
              className={`rounded-lg p-3 text-sm font-medium transition-all ${
                isSelected
                  ? "bg-brand text-white shadow-md"
                  : isCurrentMonth
                    ? "border-2 border-brand text-brand"
                    : "text-text-primary hover:bg-brand/10 hover:text-brand"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
    );
  };

  const renderDaySelector = () => {
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = jalaali.toGregorian(year, month, 1);
    const firstDayOfWeek = new Date(
      firstDay.gy,
      firstDay.gm - 1,
      firstDay.gd,
    ).getDay();
    const adjustedFirstDay = firstDayOfWeek === 6 ? 0 : firstDayOfWeek + 1;

    const days: React.ReactNode[] = [];
    for (let i = 0; i < adjustedFirstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-9" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = selectedDay === day;
      const isToday = (() => {
        const now = new Date();
        const jNow = jalaali.toJalaali(
          now.getFullYear(),
          now.getMonth() + 1,
          now.getDate(),
        );
        return jNow.jy === year && jNow.jm === month && jNow.jd === day;
      })();

      days.push(
        <button
          key={day}
          type="button"
          onClick={() => handleDateSelect(day)}
          className={`h-9 rounded-lg text-sm font-medium transition-all ${
            isSelected
              ? "bg-brand text-white shadow-md"
              : isToday
                ? "border-2 border-brand text-brand"
                : "text-text-primary hover:bg-brand/10 hover:text-brand"
          }`}
        >
          {day.toLocaleString("fa-IR")}
        </button>,
      );
    }

    return (
      <>
        <div className="mb-3 grid grid-cols-7 gap-1 text-center text-xs font-bold text-text-muted">
          {weekDays.map((day) => (
            <div key={day} className="h-8 leading-8">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">{days}</div>
      </>
    );
  };

  const renderHeader = () => {
    if (viewMode === "year") {
      const baseYear = 1390 + yearPage * 12;
      const startYear = baseYear;
      const endYear = baseYear + 11;
      return (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-bg-page p-3">
          <button
            type="button"
            onClick={() => setYearPage(yearPage + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-brand/10"
          >
            <ChevronRight
              size={18}
              className="text-text-primary hover:text-brand"
            />
          </button>
          <div className="text-center">
            <div className="text-sm font-bold text-text-primary">
              {startYear} - {endYear}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setYearPage(Math.max(0, yearPage - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-brand/10"
          >
            <ChevronLeft
              size={18}
              className="text-text-primary hover:text-brand"
            />
          </button>
        </div>
      );
    }

    if (viewMode === "month") {
      return (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-bg-page p-3">
          <button
            type="button"
            onClick={() => setYear(year + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-brand/10"
          >
            <ChevronRight
              size={18}
              className="text-text-primary hover:text-brand"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setYearPage(Math.floor((year - 1390) / 12));
              setViewMode("year");
            }}
            className="flex items-center gap-1 rounded-lg px-3 py-1 text-sm font-bold text-text-primary transition hover:bg-brand/10 hover:text-brand"
          >
            {year}
            <ChevronDown size={14} className="text-text-primary" />
          </button>
          <button
            type="button"
            onClick={() => setYear(year - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-brand/10"
          >
            <ChevronLeft
              size={18}
              className="text-text-primary hover:text-brand"
            />
          </button>
        </div>
      );
    }

    return (
      <div className="mb-4 flex items-center justify-between rounded-xl bg-bg-page p-3">
        <button
          type="button"
          onClick={handleNextMonth}
          className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-brand/10"
        >
          <ChevronRight
            size={18}
            className="text-text-primary hover:text-brand"
          />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("month")}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold text-text-primary transition hover:bg-brand/10 hover:text-brand"
          >
            {monthNames[month - 1]}
            <ChevronDown size={14} className="text-text-primary" />
          </button>
          <button
            type="button"
            onClick={() => {
              setYearPage(Math.floor((year - 1390) / 12));
              setViewMode("year");
            }}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold text-text-primary transition hover:bg-brand/10 hover:text-brand"
          >
            {year}
            <ChevronDown size={14} className="text-text-primary" />
          </button>
        </div>
        <button
          type="button"
          onClick={handlePrevMonth}
          className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-brand/10"
        >
          <ChevronLeft
            size={18}
            className="text-text-primary hover:text-brand"
          />
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="px-1 text-[13px] font-medium text-text-primary">
          {label}
          {required && <span className="mr-1 text-[#dc2626]">*</span>}
        </label>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-11 w-full items-center gap-3 rounded-2xl border border-border-base bg-bg-panel px-4 text-right text-text-primary outline-none transition-all hover:border-brand focus:border-brand focus:ring-4 focus:ring-brand/10"
          >
            <Calendar size={18} className="text-text-muted" />
            <span className="flex-1 text-sm">{value || placeholder}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="z-50 w-80 rounded-2xl border border-border-base bg-bg-panel p-4 shadow-2xl"
          sideOffset={5}
        >
          {renderHeader()}

          <div className="mb-4 min-h-[240px]">
            {viewMode === "year" && renderYearSelector()}
            {viewMode === "month" && renderMonthSelector()}
            {viewMode === "day" && renderDaySelector()}
          </div>

          {viewMode === "day" && (
            <div className="mb-4 rounded-xl border border-border-base bg-bg-page p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-text-primary">
                <Clock size={14} className="text-text-muted" />
                <span>انتخاب ساعت</span>
              </div>
              <input
                type="time"
                value={time}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="w-full rounded-lg border border-border-base bg-bg-panel p-2 text-center text-sm text-text-primary outline-none transition focus:border-brand"
              />
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleToday}
              className="flex-1 rounded-lg border border-brand bg-brand/10 py-2 text-xs font-bold text-white transition hover:bg-brand/20"
            >
              امروز
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("day");
                setOpen(false);
              }}
              className="flex-1 rounded-lg py-2 text-xs font-bold transition bg-[#10b981] text-white hover:bg-[#10b981]/90"
            >
              تایید
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
