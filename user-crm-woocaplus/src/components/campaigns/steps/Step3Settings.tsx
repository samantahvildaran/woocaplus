// src/components/campaigns/steps/Step3Settings.tsx
"use client";

import React from "react";
import { JalaliDateTimePicker } from "@/components/ui/JalaliDateTimePicker";
import InputField from "@/components/ui/InputField";

interface Step3Props {
  settings: { name: string; start: string; end: string; link: string };
  setSettings: (val: {
    name: string;
    start: string;
    end: string;
    link: string;
  }) => void;
}

export default function Step3Settings({ settings, setSettings }: Step3Props) {
  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-border-panel bg-bg-panel p-8 shadow-sm">
      <h2 className="mb-4 border-b border-border-row pb-4 text-xl font-bold text-text-primary">
        تنظیمات پایه کمپین
      </h2>

      <InputField
        label="نام کمپین"
        required
        placeholder="مثلاً: کمپین تابستانه ۱۴۰۳"
        value={settings.name}
        onChange={(e) => setSettings({ ...settings, name: e.target.value })}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <JalaliDateTimePicker
          value={settings.start}
          onChange={(val) => setSettings({ ...settings, start: val })}
          placeholder="انتخاب تاریخ و ساعت شروع"
          label="تاریخ و ساعت شروع"
          required
        />
        <JalaliDateTimePicker
          value={settings.end}
          onChange={(val) => setSettings({ ...settings, end: val })}
          placeholder="انتخاب تاریخ و ساعت پایان"
          label="تاریخ و ساعت پایان"
          required
        />
      </div>

      <InputField
        label="لینک صفحه فرود (Landing Page)"
        type="text"
        dir="ltr"
        placeholder="https://example.com/landing"
        value={settings.link}
        onChange={(e) => setSettings({ ...settings, link: e.target.value })}
      />
    </div>
  );
}
