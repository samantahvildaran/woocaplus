// src/lib/api-client.ts

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

interface RequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

export async function apiClient<T = any>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, headers = {} } = options;

  let token = "";
  if (typeof window !== "undefined") {
    token = localStorage.getItem("auth_token") || "";
  }

  const config: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    credentials: "include",
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const url = `${API_BASE}${endpoint}`;

  const response = await fetch(url, config);

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Network error" }));
    throw new Error(error.message || error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ========== Auth ==========
export const authApi = {
  checkMobile: (mobile: string) =>
    apiClient("/login/check-mobile", { method: "POST", body: { mobile } }),
  sendOtp: (mobile: string) =>
    apiClient("/login/send-otp", { method: "POST", body: { mobile } }),
  verify: (data: {
    mobile: string;
    credential: string;
    rememberMe?: boolean;
  }) => apiClient("/login/verify", { method: "POST", body: data }),
  forgotPassword: (mobile: string) =>
    apiClient("/login/forgot-password", { method: "POST", body: { mobile } }),
  resetPassword: (data: { mobile: string; otp: string; newPassword: string }) =>
    apiClient("/login/reset-password", { method: "POST", body: data }),
  logout: () => apiClient("/logout", { method: "POST" }),
};

// ========== Customers ==========
export const customersApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/customers${query}`);
  },
  getById: (id: string) => apiClient(`/customers/${id}`),
  create: (data: any) =>
    apiClient("/customers", { method: "POST", body: data }),
  update: (id: string, data: any) =>
    apiClient(`/customers/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => apiClient(`/customers/${id}`, { method: "DELETE" }),
};

// ========== Packages ==========
export const packagesApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/packages${query}`);
  },
  getById: (id: string) => apiClient(`/packages/${id}`),
  create: (data: any) => apiClient("/packages", { method: "POST", body: data }),
  update: (id: string, data: any) =>
    apiClient(`/packages/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => apiClient(`/packages/${id}`, { method: "DELETE" }),
};

// ========== Features ==========
export const featuresApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/features${query}`);
  },
  create: (data: any) => apiClient("/features", { method: "POST", body: data }),
  update: (id: string, data: any) =>
    apiClient(`/features/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => apiClient(`/features/${id}`, { method: "DELETE" }),
};

// ========== Campaigns ==========
export const campaignsApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/campaigns${query}`);
  },
};

// ========== Actions ==========
export const actionsApi = {
  campaign: (data: any) =>
    apiClient("/actions/campaign", { method: "POST", body: data }),
  exportExcel: (data: any) =>
    apiClient("/actions/export-excel", { method: "POST", body: data }),
  sendSms: (data: any) =>
    apiClient("/actions/sms", { method: "POST", body: data }),
};

// ========== Profile ==========
export const profileApi = {
  getProfile: () => apiClient("/user/profile"),
  updateProfile: (data: { name?: string; email?: string; avatar?: string }) =>
    apiClient("/user/profile", { method: "PUT", body: data }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient("/user/change-password", { method: "POST", body: data }),
};

// لیست دپارتمان‌های پشتیبانی (مشترک بین فرم و فیلتر)
export const SUPPORT_DEPARTMENTS = [
  "فنی",
  "مالی",
  "فروش",
  "قبل از خرید",
  "پیگیری سفارش",
  "عمومی",
] as const;

// ارسال درخواست با فایل (FormData) همراه توکن احراز هویت
async function apiUpload<T = any>(endpoint: string, formData: FormData): Promise<T> {
  let token = "";
  if (typeof window !== "undefined") {
    token = localStorage.getItem("auth_token") || "";
  }
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: "include",
    body: formData,
  });
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Network error" }));
    const fieldError =
      error?.errors?.body?.[0] ||
      (error?.errors && typeof error.errors === "object"
        ? Object.values(error.errors).flat()?.[0]
        : null);
    throw new Error(
      (typeof fieldError === "string" && fieldError) ||
        error.message ||
        error.error ||
        `HTTP ${response.status}`,
    );
  }
  return response.json();
}

// ========== Support ==========
export const supportApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/support-tickets${query}`);
  },
  getById: (id: string) => apiClient(`/support-tickets/${id}`),
  create: (data: any) =>
    apiClient("/support-tickets", { method: "POST", body: data }),
  update: (id: string | number, data: any) =>
    apiClient(`/support-tickets/${id}`, { method: "PUT", body: data }),
  getReplies: (id: number) =>
    apiClient(`/support-tickets/${id}/replies`),
  sendReply: (id: number, body: string, senderName: string, attachments?: File[]) => {
    const formData = new FormData();
    formData.append("body", body);
    formData.append("sender_type", "admin");
    formData.append("sender_name", senderName);
    if (attachments) {
      attachments.forEach((file) => formData.append("attachments[]", file));
    }
    return apiUpload(`/support-tickets/${id}/replies`, formData);
  },
};

// ========== Analytics ==========
export const analyticsApi = {
  getLatest: () => apiClient("/analytics/latest"),
  getByDate: (date: string) => apiClient(`/analytics/${date}`),
  getSummary: () => apiClient("/analytics/summary"),
};

// ========== Rewards ==========
export const rewardsApi = {
  getAll: () => apiClient("/rewards"),
  create: (data: any) => apiClient("/rewards", { method: "POST", body: data }),
  update: (id: string, data: any) =>
    apiClient(`/rewards/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => apiClient(`/rewards/${id}`, { method: "DELETE" }),
};

// ========== Club Members ==========
export const clubMembersApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/club-members${query}`);
  },
  getById: (id: string) => apiClient(`/club-members/${id}`),
};

// ========== Notifications ==========
export const notificationsApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/notifications${query}`);
  },
  markAsRead: (id: string | number) =>
    apiClient(`/notifications/${id}/read`, { method: "POST" }),
  markAllAsRead: () => apiClient("/notifications/read-all", { method: "POST" }),
};

// ========== Inbox ==========
export const inboxApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/inbox-messages${query}`);
  },
  getById: (id: string) => apiClient(`/inbox-messages/${id}`),
  markAsRead: (id: string | number) =>
    apiClient(`/inbox-messages/${id}/read`, { method: "POST" }),
  send: (data: { message: string; recipient?: string }) =>
    apiClient("/inbox-messages", { method: "POST", body: data }),
};

// ========== Activity ==========
export const activityApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiClient(`/activity${query}`);
  },
};
// ========== Permissions ==========
export const permissionsApi = {
  getAll: () => apiClient("/permissions"),
  create: (data: { name: string; menus: string[] }) =>
    apiClient("/permissions", { method: "POST", body: data }),
  update: (id: string | number, data: { name?: string; menus?: string[] }) =>
    apiClient(`/permissions/${id}`, { method: "PUT", body: data }),
  delete: (id: string | number) =>
    apiClient(`/permissions/${id}`, { method: "DELETE" }),
};