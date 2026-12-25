// lib/loyalty-api.ts

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

function getToken(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("accessToken") || "";
  }

  return "";
}

export type TierRewardType = "cashback" | "free_shipping" | "discount";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface TierReward {
  type: TierRewardType;
  value: number | null;
}

export interface LoyaltyTier {
  id: string;
  name: string;
  fromPoints: number;
  toPoints: number;
  isActive: boolean;
  priority: number;
  rewards: TierReward[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLoyaltyTierPayload {
  name: string;
  fromPoints: number;
  toPoints: number;
  rewards: TierReward[];
  isActive?: boolean;
  priority?: number;
}

export type UpdateLoyaltyTierPayload = Partial<CreateLoyaltyTierPayload>;

export interface PointRate {
  id: string;
  configured: boolean;
  pointsUnit: number;
  amountPerUnit: number;
  pointValue: number;
  currency: string;
  isActive: boolean;
  earningEnabled: boolean;
  redeemEnabled: boolean;
  deletedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PointRateSummary {
  clubMembersCount: number;
  totalUsablePoints: number;
  totalMoneyValue: number;
  sampleMoneyValue?: number;
}

export interface PointRatePayload {
  pointsUnit: number;
  amountPerUnit: number;
  currency?: string;
}

export interface PointRatePreviewPayload {
  pointsUnit: number;
  amountPerUnit: number;
  samplePoints?: number;
}

export interface PointRateData {
  rate: PointRate;
  summary: PointRateSummary;
}

export interface PointRatePreviewData {
  input: {
    pointsUnit: number;
    amountPerUnit: number;
    samplePoints: number;
  };
  summary: PointRateSummary;
}

// نگاشت پیام‌های اعتبارسنجی انگلیسی بک‌اند به فارسی
const ERROR_TRANSLATIONS: { match: RegExp; fa: string }[] = [
  { match: /name.*empty|name must be/i, fa: "نام سطح الزامی است." },
  { match: /fromPoints|toPoints/i, fa: "محدوده امتیاز نامعتبر است." },
  { match: /rewards|type must be/i, fa: "پاداش‌های انتخاب‌شده نامعتبر است." },
  { match: /value.*must be a number|must not be less/i, fa: "مقدار پاداش نامعتبر است." },
];

// آیا متن عمدتاً انگلیسی است؟ (برای جلوگیری از نمایش خطای انگلیسی به کاربر)
function isEnglish(text: string): boolean {
  return !/[؀-ۿ]/.test(text);
}

// تبدیل یک پیام خطای بک‌اند به فارسی قابل‌نمایش
function toPersianError(raw: string, fallback: string): string {
  for (const t of ERROR_TRANSLATIONS) {
    if (t.match.test(raw)) return t.fa;
  }
  // اگر پیام انگلیسی بود و ترجمه‌ای نداشت، پیام عمومی فارسی نشان بده
  return isEnglish(raw) ? fallback : raw;
}

async function parseError(
  response: Response,
  fallback: string,
): Promise<never> {
  let payload: any = null;

  try {
    payload = await response.json();
  } catch {
    throw new Error(fallback);
  }

  const message = payload?.message;

  if (Array.isArray(message) && message.length > 0) {
    throw new Error(toPersianError(String(message[0]), fallback));
  }

  if (typeof message === "string" && message.trim()) {
    throw new Error(toPersianError(message, fallback));
  }

  if (typeof payload?.error === "string" && payload.error.trim()) {
    throw new Error(toPersianError(payload.error, fallback));
  }

  throw new Error(fallback);
}

async function request<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> {
  const token = getToken();

  if (!token) {
    throw new Error("لطفاً وارد حساب کاربری شوید");
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    await parseError(response, `خطای ${response.status}`);
  }

  return response.json();
}

function normalizeTierReward(item: any): TierReward {
  return {
    type: item?.type,
    value: item?.value !== null && item?.value !== undefined ? Number(item.value) : null,
  };
}

function normalizeTier(item: any): LoyaltyTier {
  return {
    id: String(item.id),
    name: item.name || "",
    fromPoints: Number(item.fromPoints || 0),
    toPoints: Number(item.toPoints || 0),
    isActive: item.isActive !== false,
    priority: Number(item.priority || 0),
    rewards: Array.isArray(item.rewards) ? item.rewards.map(normalizeTierReward) : [],
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function normalizePointRate(item: any): PointRate {
  return {
    id: String(item?.id || ""),
    configured: item?.configured === true,
    pointsUnit: Number(item?.pointsUnit || 0),
    amountPerUnit: Number(item?.amountPerUnit || 0),
    pointValue: Number(item?.pointValue || item?.amountPerUnit || 0),
    currency: item?.currency || "IRT",
    isActive: item?.isActive === true,
    earningEnabled: item?.earningEnabled === true,
    redeemEnabled: item?.redeemEnabled === true,
    deletedAt: item?.deletedAt || null,
    createdAt: item?.createdAt,
    updatedAt: item?.updatedAt,
  };
}

function normalizePointRateSummary(item: any): PointRateSummary {
  return {
    clubMembersCount: Number(item?.clubMembersCount || 0),
    totalUsablePoints: Number(item?.totalUsablePoints || 0),
    totalMoneyValue: Number(item?.totalMoneyValue || 0),
    sampleMoneyValue:
      item?.sampleMoneyValue !== undefined
        ? Number(item.sampleMoneyValue || 0)
        : undefined,
  };
}

export const loyaltyApi = {
  async getTiers(): Promise<LoyaltyTier[]> {
    const response = await request<any[]>("/loyalty/tiers", {
      method: "GET",
    });

    return Array.isArray(response.data) ? response.data.map(normalizeTier) : [];
  },

  async createTier(payload: CreateLoyaltyTierPayload): Promise<LoyaltyTier> {
    const response = await request<any>("/loyalty/tiers", {
      method: "POST",
      body: JSON.stringify({
        name: payload.name,
        fromPoints: payload.fromPoints,
        toPoints: payload.toPoints,
        rewards: payload.rewards,
        isActive: payload.isActive !== false,
        priority: payload.priority || 0,
      }),
    });

    return normalizeTier(response.data);
  },

  async updateTier(
    id: string,
    payload: UpdateLoyaltyTierPayload,
  ): Promise<LoyaltyTier> {
    const response = await request<any>(`/loyalty/tiers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });

    return normalizeTier(response.data);
  },

  async toggleTierStatus(id: string, isActive: boolean): Promise<LoyaltyTier> {
    return this.updateTier(id, { isActive });
  },

  async deleteTier(id: string): Promise<void> {
    await request<null>(`/loyalty/tiers/${id}`, {
      method: "DELETE",
    });
  },

  async getPointRate(): Promise<PointRateData> {
    const response = await request<any>("/loyalty/point-rate", {
      method: "GET",
    });

    return {
      rate: normalizePointRate(response.data?.rate),
      summary: normalizePointRateSummary(response.data?.summary),
    };
  },

  async updatePointRate(payload: PointRatePayload): Promise<PointRateData> {
    const response = await request<any>("/loyalty/point-rate", {
      method: "PUT",
      body: JSON.stringify({
        pointsUnit: payload.pointsUnit,
        amountPerUnit: payload.amountPerUnit,
        currency: payload.currency || "IRT",
      }),
    });

    return {
      rate: normalizePointRate(response.data?.rate),
      summary: normalizePointRateSummary(response.data?.summary),
    };
  },

  async previewPointRate(
    payload: PointRatePreviewPayload,
  ): Promise<PointRatePreviewData> {
    const response = await request<any>("/loyalty/point-rate/preview", {
      method: "POST",
      body: JSON.stringify({
        pointsUnit: payload.pointsUnit,
        amountPerUnit: payload.amountPerUnit,
        samplePoints: payload.samplePoints || 0,
      }),
    });

    return {
      input: {
        pointsUnit: Number(
          response.data?.input?.pointsUnit || payload.pointsUnit,
        ),
        amountPerUnit: Number(
          response.data?.input?.amountPerUnit || payload.amountPerUnit,
        ),
        samplePoints: Number(
          response.data?.input?.samplePoints || payload.samplePoints || 0,
        ),
      },
      summary: normalizePointRateSummary(response.data?.summary),
    };
  },

  async togglePointRate(isActive: boolean): Promise<PointRateData> {
    const response = await request<any>("/loyalty/point-rate/toggle", {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });

    return {
      rate: normalizePointRate(response.data?.rate),
      summary: normalizePointRateSummary(response.data?.summary),
    };
  },

  async deletePointRate(): Promise<{
    message: string;
    affectedCustomers: number;
  }> {
    const response = await request<any>("/loyalty/point-rate", {
      method: "DELETE",
    });

    return {
      message: response.message || "نرخ امتیاز حذف شد.",
      affectedCustomers: Number(response.data?.affectedCustomers || 0),
    };
  },
};
