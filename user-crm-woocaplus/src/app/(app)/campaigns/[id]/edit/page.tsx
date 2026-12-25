"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import CampaignWizard from "@/components/campaigns/CampaignWizard";
import { SkeletonForm } from "@/components/ui/Skeleton";

function EditCampaignInner() {
  const params = useParams();
  const id = String(params.id || "");
  return <CampaignWizard mode="edit" campaignId={id} />;
}

export default function EditCampaignPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl p-6">
          <SkeletonForm fields={6} />
        </div>
      }
    >
      <EditCampaignInner />
    </Suspense>
  );
}
