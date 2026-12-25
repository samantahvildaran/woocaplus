// data/customers.ts — KPI/platform charts should use live API; no fake fallbacks
export const provincesCustomers: Record<string, number> = {};

export const platformShare: Array<{
  name: string;
  value: number;
  color: string;
}> = [];

export const customerKPI: Array<{
  title: string;
  value: string;
  delta: string;
  note: string;
  ok: boolean;
}> = [];
