"use client";

import dynamic from "next/dynamic";
import { useTheme } from "@/theme/ThemeContext";
import { SkeletonTable } from "@/components/ui/Skeleton";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

const CampaignsTable = dynamic(
  () => import("@/components/campaigns/CampaignsTable"),
  {
    ssr: false,
    loading: () => (
      <SkeletonTable
        rows={8}
        cols={6}
        withToolbar
        className="rounded-xl shadow-sm"
      />
    ),
  },
);

export default function CampaignsPage() {
  useTheme();

  return (
    <main className="min-h-screen p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px]">
        <SiteConnectionGate skeleton="table">
          <CampaignsTable />
        </SiteConnectionGate>
      </div>
    </main>
  );
}
