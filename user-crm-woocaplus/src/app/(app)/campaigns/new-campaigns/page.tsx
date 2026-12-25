"use client";

import { Suspense } from "react";
import CampaignWizard from "@/components/campaigns/CampaignWizard";
import { SkeletonForm } from "@/components/ui/Skeleton";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";

export default function CreateCampaignPage() {
  return (
    <SiteConnectionGate skeleton="form">
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl p-6">
            <SkeletonForm fields={6} />
          </div>
        }
      >
        <CampaignWizard mode="create" />
      </Suspense>
    </SiteConnectionGate>
  );
}
