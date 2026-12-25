"use client";

import dynamic from "next/dynamic";
import { SkeletonTable, SkeletonKpiRow } from "@/components/ui/Skeleton";

const CustomersTable = dynamic(
  () => import("@/components/customers/CustomersTable"),
  {
    ssr: false,
    loading: () => (
      <SkeletonTable
        rows={8}
        cols={6}
        withToolbar
        withAvatar
        className="rounded-xl shadow-sm"
      />
    ),
  },
);

const CustomersStats = dynamic(
  () => import("@/components/customers/CustomersStats"),
  {
    ssr: false,
    loading: () => <SkeletonKpiRow count={4} />,
  },
);

export default function CustomersListPage() {
  return (
    <main className="min-h-screen bg-bg-page p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px]">
        <CustomersStats />
        <CustomersTable />
      </div>
    </main>
  );
}
