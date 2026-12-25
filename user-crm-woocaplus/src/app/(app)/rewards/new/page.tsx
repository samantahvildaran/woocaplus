"use client";

import { useState, useEffect, useCallback } from "react";
import TierForm from "@/components/rewards/TierForm";
import TierList from "@/components/rewards/TierList";
import PageHeader from "@/components/ui/PageHeader";
import { loyaltyApi, LoyaltyTier } from "@/lib/loyalty-api";

// Re-export as Tier so child components can import from here
export type Tier = LoyaltyTier;

export default function RewardsPage() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTiers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await loyaltyApi.getTiers();
      setTiers(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTiers();
  }, [fetchTiers]);

  const handleAddTier = async (newTier: Omit<Tier, "id">) => {
    const created = await loyaltyApi.createTier({
      name: newTier.name,
      fromPoints: newTier.fromPoints,
      toPoints: newTier.toPoints,
      rewards: newTier.rewards,
      isActive: newTier.isActive,
      priority: newTier.priority,
    });
    setTiers((prev) => [...prev, created]);
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    await loyaltyApi.toggleTierStatus(id, !current);
    setTiers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isActive: !current } : t)),
    );
  };

  const handleEdit = async (
    id: string,
    updated: Partial<Omit<Tier, "id">>,
  ) => {
    const result = await loyaltyApi.updateTier(id, updated);
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, ...result } : t)));
  };

  const handleDelete = async (id: string) => {
    await loyaltyApi.deleteTier(id);
    setTiers((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <main className="min-h-screen p-4 sm:p-6">
      <div className="mx-auto max-w-[1680px]">
        <PageHeader
          title="سطح‌بندی و پاداش"
          subtitle="تعریف سطح‌های باشگاه مشتریان بر اساس امتیاز و پاداش هر سطح"
        />
        {error && (
          <div className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <TierForm onAddTier={handleAddTier} existingTiers={tiers} />
          </div>
          <div className="lg:col-span-2">
            <TierList
              tiers={tiers}
              loading={loading}
              onToggleActive={handleToggleActive}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
