const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export type ApiMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiResponse<T> = {
  success?: boolean;
  data: T;
  message?: string;
  meta?: ApiMeta;
};

export type SortDirection = "asc" | "desc";

export type GetCustomersParams = {
  page?: number;
  limit?: number;
  q?: string;
  mobile?: string;
  email?: string;
  level?: string;
  status?: string;
  clubOnly?: boolean;
  sortKey?: string;
  sortDir?: SortDirection;
};

export type GetOrdersParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  sortKey?: string;
  sortDir?: SortDirection;
};

function getAccessToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("accessToken") || "";
}

function buildQuery(params: Record<string, unknown>): string {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      value !== "همه"
    ) {
      searchParams.set(key, String(value));
    }
  });

  return searchParams.toString();
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAccessToken();

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || data?.error || `Request failed with ${response.status}`,
    );
  }

  return data as T;
}

export const customersApi = {
  getCustomerSummary() {
    return request<ApiResponse<{ total: number; members: number; ordinaryUsers: number; active: number; inactive: number }>>("/customers/summary");
  },

  getCustomers(params: GetCustomersParams = {}) {
    const query = buildQuery({
      page: params.page ?? 1,
      limit: params.limit ?? 25,
      q: params.q,
      mobile: params.mobile,
      email: params.email,
      level: params.level,
      status: params.status,
      clubOnly: params.clubOnly ? "true" : undefined,
      sortKey: params.sortKey,
      sortDir: params.sortDir,
    });

    return request<ApiResponse<any[]>>(`/customers?${query}`);
  },

  getOrders(params: GetOrdersParams = {}) {
    const query = buildQuery({
      page: params.page ?? 1,
      limit: params.limit ?? 25,
      q: params.q,
      status: params.status,
      sortKey: params.sortKey,
      sortDir: params.sortDir,
    });

    return request<ApiResponse<any[]>>(`/orders?${query}`);
  },
};
