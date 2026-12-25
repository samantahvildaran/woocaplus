import type { Plan } from "@/lib/plans-api";

const DAY_MS = 86_400_000;

export function getPlanListPrice(
  plan: Pick<Plan, "monthlyPrice" | "yearlyPrice" | "discountPrice">,
  cycle: "monthly" | "yearly",
): number {
  if (cycle === "yearly") return Math.max(0, Number(plan.yearlyPrice) || 0);
  const discount = Number(plan.discountPrice) || 0;
  if (discount > 0) return discount;
  return Math.max(0, Number(plan.monthlyPrice) || 0);
}

export function getPlanPeriodDays(
  plan: Pick<Plan, "durationDays">,
  cycle: "monthly" | "yearly",
): number {
  // هم‌راستا با بک‌اند: سالانه همیشه ۳۶۵ روز
  return cycle === "yearly" ? 365 : Math.max(1, Number(plan.durationDays) || 30);
}

export function getRemainingPlanDays(planEndDate?: string | Date | null): number {
  if (!planEndDate) return 0;
  const end = new Date(planEndDate);
  if (Number.isNaN(end.getTime()) || end.getTime() <= Date.now()) return 0;
  return Math.max(0, Math.ceil((end.getTime() - Date.now()) / DAY_MS));
}

/** اعتبار باقی‌مانده پلن فعلی برای کسر از قیمت ارتقا */
export function calcRemainingPlanCredit(params: {
  currentPlan: Pick<
    Plan,
    "monthlyPrice" | "yearlyPrice" | "discountPrice" | "durationDays"
  >;
  billingCycle: "monthly" | "yearly";
  planEndDate?: string | Date | null;
}): number {
  const remainingDays = getRemainingPlanDays(params.planEndDate);
  if (remainingDays <= 0) return 0;
  const listPrice = getPlanListPrice(params.currentPlan, params.billingCycle);
  if (listPrice <= 0) return 0;
  const periodDays = getPlanPeriodDays(params.currentPlan, params.billingCycle);
  return Math.floor((listPrice * remainingDays) / periodDays);
}

export function calcUpgradePayable(listPrice: number, credit: number): number {
  return Math.max(0, Math.round(listPrice) - Math.max(0, credit));
}
