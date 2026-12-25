"use client";
import Button from "@/components/ui/Button";

import React, { useState } from "react";
import { X } from "lucide-react";
import { Tier } from "@/app/(app)/rewards/new/page";
import { TierReward, TierRewardType } from "@/lib/loyalty-api";
import InputField from "@/components/ui/InputField";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import FieldValidation from "@/components/ui/FieldValidation";

interface EditTierModalProps {
  tier: Tier;
  onClose: () => void;
  onSave: (id: string, updated: Partial<Omit<Tier, "id">>) => void;
}

const REWARD_OPTIONS: { type: TierRewardType; label: string; needsValue: boolean }[] = [
  { type: "cashback", label: "کش‌بک", needsValue: true },
  { type: "free_shipping", label: "ارسال رایگان", needsValue: false },
  { type: "discount", label: "تخفیف", needsValue: true },
];

export default function EditTierModal({ tier, onClose, onSave }: EditTierModalProps) {
  const [name, setName] = useState(tier.name);
  const [fromPoints, setFromPoints] = useState(tier.fromPoints.toString());
  const [toPoints, setToPoints] = useState(tier.toPoints.toString());
  const [selectedRewards, setSelectedRewards] = useState<Record<TierRewardType, boolean>>({
    cashback: tier.rewards.some((r) => r.type === "cashback"),
    free_shipping: tier.rewards.some((r) => r.type === "free_shipping"),
    discount: tier.rewards.some((r) => r.type === "discount"),
  });
  const [rewardValues, setRewardValues] = useState<Record<TierRewardType, string>>({
    cashback: tier.rewards.find((r) => r.type === "cashback")?.value?.toString() || "",
    free_shipping: "",
    discount: tier.rewards.find((r) => r.type === "discount")?.value?.toString() || "",
  });
  const [error, setError] = useState("");

  const toggleReward = (type: TierRewardType) => {
    setSelectedRewards((prev) => ({ ...prev, [type]: !prev[type] }));
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) return setError("نام سطح الزامی است.");
    if (!fromPoints || !toPoints) return setError("محدوده امتیاز الزامی است.");

    const from = Number(fromPoints);
    const to = Number(toPoints);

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

    onSave(tier.id, {
      name: name.trim(),
      fromPoints: from,
      toPoints: to,
      rewards,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-bg p-4 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog" aria-modal="true" onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 bg-gradient-brand px-6 py-4" dir="rtl">
          <Button onClick={onClose} type="button" variant="ghost" size="icon" hideIcon className="p-1">
            <X size={20} />
          </Button>
          <h2 className="text-lg font-bold text-text-inverse">ویرایش سطح</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6" dir="rtl">
          <InputField
            label="نام سطح"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(""); }}
          />

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="از امتیاز"
              type="number"
              value={fromPoints}
              onChange={(e) => { setFromPoints(e.target.value); setError(""); }}
            />
            <InputField
              label="تا امتیاز"
              type="number"
              value={toPoints}
              onChange={(e) => { setToPoints(e.target.value); setError(""); }}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-text-secondary">پاداش‌های این سطح</label>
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
                          setRewardValues((prev) => ({ ...prev, [opt.type]: e.target.value }));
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

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button type="submit" variant="primary" size="lg" hideIcon className="px-6 py-3">
              ثبت ویرایش
            </Button>
            <Button type="button" onClick={onClose} variant="secondary" size="lg" hideIcon className="px-6 py-3">
              انصراف
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
