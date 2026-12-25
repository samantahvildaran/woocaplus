"use client";
import Button from "@/components/ui/Button";

import React, { useState } from "react";
import { Edit2, Eye, EyeOff, Trash2, Award } from "lucide-react";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { Tier } from "@/app/(app)/rewards/new/page";
import { TierRewardType } from "@/lib/loyalty-api";
import EditTierModal from "./EditTierModal";
import DeleteTierModal from "./DeleteTierModal";
import { THEME_COLORS } from "@/constants/themeColors";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const REWARD_LABELS: Record<TierRewardType, string> = {
  cashback: "کش‌بک",
  free_shipping: "ارسال رایگان",
  discount: "تخفیف",
};

interface TierListProps {
  tiers: Tier[];
  loading?: boolean;
  onToggleActive: (id: string, current: boolean) => void;
  onEdit: (id: string, updated: Partial<Omit<Tier, "id">>) => void;
  onDelete: (id: string) => void;
}

export default function TierList({
  tiers,
  loading,
  onToggleActive,
  onEdit,
  onDelete,
}: TierListProps) {
  const [editingTier, setEditingTier] = useState<Tier | null>(null);
  const [deletingTier, setDeletingTier] = useState<Tier | null>(null);

  const handleSaveEdit = (id: string, updated: Partial<Omit<Tier, "id">>) => {
    onEdit(id, updated);
    setEditingTier(null);
  };

  const confirmDelete = () => {
    if (deletingTier) {
      onDelete(deletingTier.id);
      setDeletingTier(null);
    }
  };

  return (
    <>
      <div className="w-full overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
        <div className="flex items-center justify-between border-b border-border-base px-6 py-5">
          <h2 className="text-xl font-bold text-text-primary">لیست سطح‌ها</h2>
          {loading && <Skeleton className="h-5 w-5 rounded-full border-0" />}
        </div>

        <div className="w-full overflow-x-auto">
          <table className="min-w-full w-full table-auto">
            <thead className="border-b border-border-base bg-bg-header-alt">
              <tr>
                <th className="px-6 py-4 text-right text-sm font-semibold text-text-secondary">نام سطح</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-text-secondary">وضعیت</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-text-secondary">بازه امتیاز</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-text-secondary">پاداش‌ها</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-text-secondary">عملیات</th>
              </tr>
            </thead>

            <tbody>
              {loading && tiers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4">
                    <SkeletonList rows={4} />
                  </td>
                </tr>
              ) : tiers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-text-muted">
                    هیچ سطحی ثبت نشده است
                  </td>
                </tr>
              ) : (
                tiers.map((tier) => (
                  <tr
                    key={tier.id}
                    className="border-b border-border-row transition-colors hover:bg-bg-brand-soft last:border-b-0"
                  >
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-text-inverse shadow-lg"
                          style={{
                            background: `linear-gradient(135deg, ${THEME_COLORS.brand800} 0%, ${THEME_COLORS.brand700} 100%)`,
                          }}
                        >
                          <Award size={22} strokeWidth={2.5} />
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="text-base font-bold text-text-primary">{tier.name}</div>
                          <div className="text-sm text-text-muted">اولویت: {toFa(tier.priority)}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-6 text-center">
                      <Button onClick={() => onToggleActive(tier.id, tier.isActive)} variant="primary" size="sm" hideIcon className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5">
                        {tier.isActive ? <><Eye size={14} /> فعال</> : <><EyeOff size={14} /> غیرفعال</>}
                      </Button>
                    </td>

                    <td className="px-6 py-6 text-center">
                      <div className="text-base font-semibold text-text-primary">
                        {toFa(tier.fromPoints)} - {toFa(tier.toPoints)}
                      </div>
                    </td>

                    <td className="px-6 py-6 text-center">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {tier.rewards.length === 0 ? (
                          <span className="text-sm text-text-muted">—</span>
                        ) : (
                          tier.rewards.map((r, idx) => (
                            <span
                              key={`${r.type}-${idx}`}
                              className="rounded-full border border-brand/30 bg-bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand"
                            >
                              {REWARD_LABELS[r.type]}
                              {r.value !== null ? ` ${toFa(r.value)}٪` : ""}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          type="button"
                          title="ویرایش"
                          aria-label="ویرایش"
                          onClick={() => setEditingTier(tier)}
                          variant="primary"
                          size="icon"
                          icon={Edit2}
                        />

                        <Button
                          type="button"
                          title="حذف"
                          aria-label="حذف"
                          onClick={() => setDeletingTier(tier)}
                          variant="danger"
                          size="icon"
                          icon={Trash2}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingTier && (
        <EditTierModal
          tier={editingTier}
          onClose={() => setEditingTier(null)}
          onSave={handleSaveEdit}
        />
      )}

      {deletingTier && (
        <DeleteTierModal
          tier={deletingTier}
          onClose={() => setDeletingTier(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}
