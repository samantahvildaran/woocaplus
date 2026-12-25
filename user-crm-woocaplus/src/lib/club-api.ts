import type { CampaignRow } from "@/data/campaigns";

// lib/club-api.ts
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export type CampaignRawStatus = "draft" | "active" | "paused" | "ended";

export type CampaignRawType = "festival" | "birthday" | "promotion" | "custom";

export type CampaignApiRow = Omit<
  CampaignRow,
  "startAt" | "endAt" | "rawType" | "rawStatus" | "createdAt" | "updatedAt"
> & {
  title: string;
  description: string;

  startAt: string;
  endAt: string;
  createdAt: string;
  updatedAt: string;

  rawType: CampaignRawType;
  rawStatus: CampaignRawStatus;

  statusLabel: string;
  activationStatus: "active" | "inactive";
  isEnabled: boolean;

  scheduleStatus: "scheduled" | "running" | "expired" | "ended";
  scheduleStatusLabel: string;

  occasionId?: string | null;

  metadata: Record<string, any>;
  stats: Record<string, any>;

  kind?: string;
  kindLabel?: string;
  form?: Record<string, any>;
  rewardType?: string;
  rewardAmount?: string | number;

  revenue?: number;
  newMembers?: number;
  memberRevenue?: number;
};

export interface LoyaltyTierApiRow {
  id: string;
  name: string;
  fromPoints: number;
  toPoints: number;
  priority: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoyaltyTiersResponse {
  success: boolean;
  message?: string;
  data: LoyaltyTierApiRow[];
}

export interface CampaignMutationPayload {
  title?: string;
  type?: CampaignRawType;
  startAt?: string;
  endAt?: string;
  occasionId?: string | null;
  description?: string | null;
  status?: CampaignRawStatus;
  metadata?: Record<string, any>;
}

export function normalizeCampaignType(value?: string | null): CampaignRawType {
  if (
    value === "festival" ||
    value === "birthday" ||
    value === "promotion" ||
    value === "custom"
  ) {
    return value;
  }

  return "festival";
}

function getToken(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("accessToken") || "";
  }
  return "";
}

/** In-flight GET dedupe — avoids StrictMode/remount double hits */
const inflight = new Map<string, Promise<unknown>>();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method || "GET").toUpperCase();
  const key = method === "GET" ? `GET:${path}` : "";

  if (key && inflight.has(key)) {
    return inflight.get(key) as Promise<T>;
  }

  const run = (async () => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) {
      if (
        (res.status === 401 || res.status === 403) &&
        typeof window !== "undefined"
      ) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        if (!window.location.pathname.startsWith("/auth/"))
          window.location.replace("/auth/login?reason=session-expired");
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || err?.error || `خطا ${res.status}`);
    }
    return res.json() as Promise<T>;
  })();

  if (key) {
    inflight.set(key, run);
    try {
      return await run;
    } finally {
      inflight.delete(key);
    }
  }

  return run;
}

function qs(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const clubApi = {
  listCategoryRepurchase: () =>
    request<{ categoryName: string; repurchaseDays: number | null }[]>(
      "/club/categories/repurchase",
    ),
  upsertCategoryRepurchase: (categoryName: string, repurchaseDays: number) =>
    request("/club/categories/repurchase", {
      method: "PUT",
      body: JSON.stringify({ categoryName, repurchaseDays }),
    }),
  deleteCategoryRepurchase: (categoryName: string) =>
    request(`/club/categories/repurchase/${encodeURIComponent(categoryName)}`, {
      method: "DELETE",
    }),

  getSettings: () =>
    request<{ rankingPeriodDays: number | null; churnDays: number }>(
      "/club/settings",
    ),
  updateSettings: (body: {
    rankingPeriodDays?: number | null;
    churnDays?: number;
  }) =>
    request<{ rankingPeriodDays: number | null; churnDays: number }>(
      "/club/settings",
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  salesProducts: (p: {
    from?: string;
    to?: string;
    sortBy?: string;
    limit?: number;
  }) => request(`/club/reports/sales/products${qs(p)}`),
  salesSummary: (p: { from?: string; to?: string }) =>
    request(`/club/reports/sales/summary${qs(p)}`),
  salesCategories: (p: { from?: string; to?: string; sortBy?: string }) =>
    request(`/club/reports/sales/categories${qs(p)}`),
  heatmap: (p: { from?: string; to?: string; membersOnly?: boolean }) =>
    request(
      `/club/reports/sales/heatmap${qs({
        from: p.from,
        to: p.to,
        membersOnly: p.membersOnly ? "1" : "0",
      })}`,
    ),
  retention: (rollingDays = 90) =>
    request(`/club/reports/retention${qs({ rollingDays })}`),
  topCustomers: (metric: string, limit = 10) =>
    request(`/club/reports/top-customers${qs({ metric, limit })}`),
  tiers: () => request(`/club/reports/tiers`),
  conversion: (p: { from?: string; to?: string }) =>
    request(`/club/reports/conversion${qs(p)}`),
  birthdays: (days = 7) => request(`/club/reports/birthdays${qs({ days })}`),
  churn: (p: { membersOnly?: boolean; churnDays?: number }) =>
    request(
      `/club/reports/churn${qs({
        membersOnly: p.membersOnly === false ? "0" : "1",
        churnDays: p.churnDays,
      })}`,
    ),
  vip: () => request(`/club/reports/vip`),
  clv: (limit = 50) => request(`/club/reports/clv${qs({ limit })}`),
  revenue: (p: { from?: string; to?: string }) =>
    request(`/club/reports/revenue${qs(p)}`),
  loyaltyBundle: (p?: { from?: string; to?: string; rollingDays?: number }) =>
    request(`/club/reports/loyalty-bundle${qs(p || {})}`),
  crossSell: (p?: {
    minSupport?: number;
    limit?: number;
    productId?: number;
  }) =>
    request(
      `/club/reports/cross-sell${qs({
        minSupport: p?.minSupport ?? 3,
        limit: p?.limit,
        productId: p?.productId,
      })}`,
    ),
  visitsPurchases: () => request(`/club/reports/visits-purchases`),
  online: (p: { from?: string; to?: string }) =>
    request(`/club/reports/online${qs(p)}`),
  abandonedCarts: (p: { from?: string; to?: string }) =>
    request(`/club/reports/abandoned-carts${qs(p)}`),

  listOccasions: (month?: number) => request(`/club/occasions${qs({ month })}`),
  createOccasion: (body: {
    title: string;
    month: number;
    day: number;
    description?: string;
    metadata?: Record<string, any>;
  }) =>
    request("/club/occasions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getLoyaltyTiers: () => request<LoyaltyTiersResponse>("/loyalty/tiers"),
  listCampaigns: () => request<CampaignApiRow[]>("/club/campaigns"),
  campaignsOverview: () => request("/club/campaigns/overview"),
  getCampaign: (id: string) => request<CampaignApiRow>(`/club/campaigns/${id}`),
  createCampaign: (
    body: Omit<CampaignMutationPayload, "type"> & {
      title: string;
      startAt: string;
      endAt: string;
      type?: string;
    },
  ) =>
    request<CampaignApiRow>("/club/campaigns", {
      method: "POST",
      body: JSON.stringify({
        ...body,
        type: normalizeCampaignType(body.type),
      }),
    }),
  updateCampaign: (
    id: string,
    body: Omit<CampaignMutationPayload, "type"> & {
      type?: string;
    },
  ) =>
    request<CampaignApiRow>(`/club/campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...body,
        ...(body.type !== undefined
          ? { type: normalizeCampaignType(body.type) }
          : {}),
      }),
    }),
  setCampaignActivation: (id: string, enabled: boolean) =>
    request<CampaignApiRow>(`/club/campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: enabled ? "active" : "paused",
      }),
    }),
  deleteCampaign: (id: string) =>
    request(`/club/campaigns/${id}`, { method: "DELETE" }),
  campaignEffectiveness: (id: string) =>
    request(`/club/campaigns/${id}/effectiveness`),
  messagePreview: (audienceFilter: Record<string, any> = {}) =>
    request("/messaging/preview", {
      method: "POST",
      body: JSON.stringify({ audienceFilter }),
    }),
  createMessageDraft: (body: {
    title: string;
    body: string;
    audienceFilter?: Record<string, any>;
    scheduledAt?: string;
    idempotencyKey?: string;
  }) =>
    request("/messaging/drafts", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateOccasion: (id: string, body: Record<string, any>) =>
    request(`/club/occasions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteOccasion: (id: string) =>
    request(`/club/occasions/${id}`, { method: "DELETE" }),
  messageCampaigns: () => request("/messaging/campaigns"),
  dispatchMessageCampaign: (id: string) =>
    request(`/messaging/campaigns/${id}/dispatch`, { method: "POST" }),
  messageCampaignReport: (id: string) =>
    request(`/messaging/campaigns/${id}/report`),
  intentRules: () => request("/intent-rules"),
  createIntentRule: (body: {
    name: string;
    status: string;
    signals: Record<string, boolean>;
    configuration: Record<string, any>;
  }) =>
    request("/intent-rules", { method: "POST", body: JSON.stringify(body) }),
  updateIntentRule: (
    id: string,
    body: {
      name: string;
      status: string;
      signals: Record<string, boolean>;
      configuration: Record<string, any>;
    },
  ) =>
    request(`/intent-rules/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteIntentRule: (id: string) =>
    request(`/intent-rules/${id}`, { method: "DELETE" }),
  intentEffectiveness: (ruleId?: string) =>
    request(
      `/intent-rules/effectiveness${ruleId ? `?ruleId=${encodeURIComponent(ruleId)}` : ""}`,
    ),
};
