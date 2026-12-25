// data/campaigns-full-report.ts — تایپ‌ها؛ داده از clubApi.campaignsOverview
export type SeriesPoint = { label: string; value: number };

export type CampaignsOverviewPayload = {
  top: {
    active: number;
    finished: number;
    running: number;
    highROI: number;
  };
  stats: {
    ordersCount: number;
    totalAmount: number;
    ordersPercent: number;
    amountPercent: number;
  };
  series: {
    inventory: SeriesPoint[];
    customer: SeriesPoint[];
    profit: SeriesPoint[];
    sales: SeriesPoint[];
  };
};

/** @deprecated */
export const campaignsTopSummary = {
  active: 0,
  finished: 0,
  running: 0,
  highROI: 0,
};

/** @deprecated */
export const campaignsStats = {
  ordersCount: 0,
  totalAmount: 0,
  ordersPercent: 0,
  amountPercent: 0,
};

/** @deprecated */
export const campaignsSeries = {
  inventory: [] as SeriesPoint[],
  customer: [] as SeriesPoint[],
  profit: [] as SeriesPoint[],
  sales: [] as SeriesPoint[],
};
