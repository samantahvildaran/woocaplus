// src/data/finance-history.ts
import type { DropdownOption } from "@/components/ui/CustomDropdown";
import { BadgeCheck, Clock3, ListFilter, XCircle } from "lucide-react";

export type FinanceStatus = "paid" | "pending" | "failed";
export type FinanceStatusFilter = FinanceStatus | "all";

export type FinanceTx = {
  id: string;
  amountToman: number;
  status: FinanceStatus;
  createdAt: string;
  description?: string;
  gateway: string;
  trackingCode: string;
  type?: "deposit" | "withdraw";
};

export const financeStatusOptions: DropdownOption[] = [
  { value: "all", label: "همه وضعیت‌ها", icon: ListFilter },
  { value: "paid", label: "پرداخت شده", icon: BadgeCheck },
  { value: "pending", label: "در انتظار", icon: Clock3 },
  { value: "failed", label: "ناموفق", icon: XCircle },
];

export const financeHistoryTransactions: FinanceTx[] = [];
