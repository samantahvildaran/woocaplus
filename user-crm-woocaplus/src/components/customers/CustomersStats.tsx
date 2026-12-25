"use client";

import { useEffect, useState } from "react";
import { Users, UserCheck, UserRound, UserX } from "lucide-react";
import { SkeletonKpiRow } from "@/components/ui/Skeleton";
import { customersApi } from "@/lib/customers-api";

type Summary = { total: number; members: number; ordinaryUsers: number; active: number; inactive: number };
const emptySummary: Summary = { total: 0, members: 0, ordinaryUsers: 0, active: 0, inactive: 0 };
const toFa = (n: number) => n.toLocaleString("fa-IR");

export default function CustomersStats() {
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    customersApi.getCustomerSummary()
      .then((result) => {
        if (active && result.success) setSummary(result.data);
      })
      .catch(() => active && setError("دریافت آمار مشتریان ناموفق بود."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  if (loading) return <SkeletonKpiRow count={4} />;
  if (error) return <p className="mb-5 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">{error}</p>;

  const cards = [
    { label: "کل کاربران سایت", value: summary.total, icon: Users },
    { label: "اعضای باشگاه", value: summary.members, icon: UserCheck },
    { label: "کاربران عادی", value: summary.ordinaryUsers, icon: UserRound },
    { label: "کاربران غیرفعال", value: summary.inactive, icon: UserX },
  ];

  return <div className="mb-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
    {cards.map(({ label, value, icon: Icon }) => <section key={label} className="flex items-center gap-4 rounded-xl border border-border-base bg-bg-panel-alt p-5">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand"><Icon size={21} /></span>
      <div><h3 className="text-sm font-normal text-text-secondary">{label}</h3><p className="mt-1 text-2xl font-bold text-text-primary">{toFa(value)}</p></div>
    </section>)}
  </div>;
}
