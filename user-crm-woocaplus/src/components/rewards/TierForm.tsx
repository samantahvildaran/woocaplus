"use client";
import Button from "@/components/ui/Button";

import React, { useState } from "react";
import { Tier } from "@/app/(app)/rewards/new/page";
import { TierReward, TierRewardType } from "@/lib/loyalty-api";
import InputField from "@/components/ui/InputField";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import FieldValidation from "@/components/ui/FieldValidation";

interface TierFormProps {
  onAddTier: (tier: Omit<Tier, "id">) => Promise<void>;
  existingTiers?: Tier[];
}

const REWARD_OPTIONS: { type: TierRewardType; label: string; needsValue: boolean }[] = [
  { type: "cashback", label: "کش‌بک", needsValue: true },
  { type: "free_shipping", label: "ارسال رایگان", needsValue: false },
  { type: "discount", label: "تخفیف", needsValue: true },
];

export default function TierForm({
  onAddTier,
  existingTiers = [],
}: TierFormProps) {
  const [name, setName] = useState("");
  const [fromPoints, setFromPoints] = useState("");
  const [toPoints, setToPoints] = useState("");
  const [selectedRewards, setSelectedRewards] = useState<
    Record<TierRewardType, boolean>
  >({ cashback: false, free_shipping: false, discount: false });
  const [rewardValues, setRewardValues] = useState<
    Record<TierRewardType, string>
  >({ cashback: "", free_shipping: "", discount: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleReward = (type: TierRewardType) => {
    setSelectedRewards((prev) => ({ ...prev, [type]: !prev[type] }));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) return setError("نام سطح الزامی است.");
    if (!fromPoints || !toPoints) return setError("محدوده امتیاز الزامی است.");

    const from = Number(fromPoints);
    const to = Number(toPoints);

    if (isNaN(from) || isNaN(to)) return setError("امتیاز باید عدد باشد.");
    if (from < 0) return setError("امتیاز شروع نمی‌تواند منفی باشد.");
    if (to <= from) return setError("امتیاز پایانی باید بیشتر از امتیاز شروع باشد.");

    const rewards: TierReward[] = [];
    for (const opt of REWARD_OPTIONS) {
      if (!selectedRewards[opt.type]) continue;

      if (opt.needsValue) {
        const value = Number(rewardValues[opt.type]);
        if (!rewardValues[opt.type] || isNaN(value) || value <= 0 || value > 100) {
          return setError(`درصد ${opt.label} باید بین ۱ تا ۱۰۰ باشد.`);
        }
        rewards.push({ type: opt.type, value });
      } else {
        rewards.push({ type: opt.type, value: null });
      }
    }

    if (rewards.length === 0) {
      return setError("حداقل یک پاداش را انتخاب کنید.");
    }

    // بررسی تداخل بازه با سطح‌های موجود
    const overlap = existingTiers.find(
      (t) => from <= t.toPoints && to >= t.fromPoints,
    );
    if (overlap) {
      return setError(
        `بازه امتیاز با سطح «${overlap.name}» (${overlap.fromPoints}–${overlap.toPoints}) تداخل دارد.`,
      );
    }

    try {
      setLoading(true);
      await onAddTier({
        name: name.trim(),
        fromPoints: from,
        toPoints: to,
        rewards,
        isActive: true,
        priority: 0,
      });
      setName("");
      setFromPoints("");
      setToPoints("");
      setSelectedRewards({ cashback: false, free_shipping: false, discount: false });
      setRewardValues({ cashback: "", free_shipping: "", discount: "" });
    } catch (err: any) {
      setError(err.message || "خطا در ثبت سطح");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
      <div className="bg-gradient-brand px-6 py-4">
        <h2 className="text-[15px] font-bold text-text-inverse">ثبت سطح جدید</h2>
        <p className="mt-0.5 text-[12px] text-text-inverse/70">
          تعریف نام سطح، بازه امتیاز و پاداش‌های آن
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-6" dir="rtl">
        <InputField
          label="نام سطح"
          placeholder="مثال: برنز"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
        />

        <div className="grid grid-cols-2 gap-4">
          <InputField
            label="از امتیاز"
            type="number"
            inputMode="numeric"
            placeholder="0"
            value={fromPoints}
            onChange={(e) => {
              setFromPoints(e.target.value);
              setError("");
            }}
          />
          <InputField
            label="تا امتیاز"
            type="number"
            inputMode="numeric"
            placeholder="100"
            value={toPoints}
            onChange={(e) => {
              setToPoints(e.target.value);
              setError("");
            }}
          />
        </div>

        {/* پاداش‌ها (چک‌باکسی) */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-text-secondary">
            پاداش‌های این سطح
          </label>
          <div className="space-y-3">
            {REWARD_OPTIONS.map((opt) => (
              <div
                key={opt.type}
                className={`rounded-xl border px-4 py-3 transition-all ${
                  selectedRewards[opt.type]
                    ? "border-brand bg-bg-brand-soft"
                    : "border-border-base bg-bg-panel"
                }`}
              >
                <CustomCheckbox
                  label={opt.label}
                  checked={selectedRewards[opt.type]}
                  onChange={() => toggleReward(opt.type)}
                />

                {opt.needsValue && selectedRewards[opt.type] && (
                  <div className="mt-3">
                    <InputField
                      label="درصد"
                      type="number"
                      inputMode="numeric"
                      placeholder="10"
                      value={rewardValues[opt.type]}
                      onChange={(e) => {
                        setRewardValues((prev) => ({
                          ...prev,
                          [opt.type]: e.target.value,
                        }));
                        setError("");
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <FieldValidation message={error} show={!!error} type="error" />

        <Button type="submit" disabled={loading} variant="primary" size="lg" hideIcon className="w-full px-4 py-3">
          {loading ? "در حال ثبت..." : "ثبت سطح"}
        </Button>
      </form>
    </div>
  );
}
