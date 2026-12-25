// data/sales-summary.ts — تایپ‌ها؛ داده از clubApi.salesSummary
export type PeriodType = "weekly" | "monthly" | "quarterly";

export interface SalesKPI {
  totalSales: number;
  ordersCount: number;
  averageOrderValue: number;
  growthRate: number;
  growthPositive: boolean;
  cancelRate: number;
}

export interface OrderStatus {
  processing: number;
  shipped: number;
  cancelled: number;
  returned: number;
}

export interface TopProduct {
  id: string;
  name: string;
  percentage: number;
  sales: number;
}

export interface SalesSummary {
  kpi: SalesKPI;
  orderStatus: OrderStatus;
  topProducts: TopProduct[];
}

export const periodLabels: Record<PeriodType, string> = {
  weekly: "هفتگی",
  monthly: "ماهانه",
  quarterly: "فصلی",
};

export const periodDays: Record<PeriodType, number> = {
  weekly: 7,
  monthly: 30,
  quarterly: 90,
};

/** @deprecated داده ثابت حذف شد */
export const salesSummaryData: Record<PeriodType, SalesSummary> = {
  weekly: emptySummary(),
  monthly: emptySummary(),
  quarterly: emptySummary(),
};

function emptySummary(): SalesSummary {
  return {
    kpi: {
      totalSales: 0,
      ordersCount: 0,
      averageOrderValue: 0,
      growthRate: 0,
      growthPositive: true,
      cancelRate: 0,
    },
    orderStatus: { processing: 0, shipped: 0, cancelled: 0, returned: 0 },
    topProducts: [],
  };
}
