// data/purchase-comparison.ts
export interface PurchaseData {
  name: string;
  value: number;
  [key: string]: any;
}

export const purchaseComparisonData: PurchaseData[] = [];
