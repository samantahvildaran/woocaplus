const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

function getToken(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("accessToken") || "";
  }
  return "";
}

export interface ApiMeta {
  page: number;
  per_page?: number;
  limit?: number;
  total: number;
  totalPages?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: ApiMeta;
  requestId?: string;
}

export type AppErrorSeverity = "info" | "warning" | "error" | "critical";
export type AppErrorActionCode =
  | "NONE"
  | "RETRY"
  | "RETRY_RESOURCE"
  | "RECONNECT_SITE"
  | "REFRESH_TOKEN"
  | "REFRESH_PAGE"
  | "CHECK_SITE_URL"
  | "CHECK_SSL"
  | "CHECK_PERMISSIONS"
  | "CHECK_WORDPRESS"
  | "CHECK_WOOCOMMERCE"
  | "CHECK_PLUGIN"
  | "UPDATE_PLUGIN"
  | "CHECK_HOSTING"
  | "CHECK_QUEUE"
  | "CONTACT_SUPPORT"
  | string;

export interface AppErrorPayload {
  code: string;
  category?: string;
  severity: AppErrorSeverity;
  httpStatus: number;
  retryable: boolean;
  actionCode: AppErrorActionCode;
  userTitle: string;
  userMessage: string;
  suggestedAction?: string;
  source?: string;
  resource?: SyncResource;
  runId?: string;
  requestId?: string;
  recordId?: string | number;
  rawCode?: string;
  attempt?: number;
  occurredAt?: string;
}

export interface ErrorPresentation {
  title: string;
  message: string;
  suggestedAction?: string;
  code?: string;
  requestId?: string;
  runId?: string;
  retryable: boolean;
  actionCode?: AppErrorActionCode;
  severity: AppErrorSeverity;
  statusCode?: number;
}

export class WooCaPlusApiError extends Error {
  readonly appError: AppErrorPayload;
  readonly statusCode: number;

  constructor(appError: AppErrorPayload) {
    super(appError.userMessage);
    this.name = "WooCaPlusApiError";
    this.appError = appError;
    this.statusCode = appError.httpStatus;
  }
}

export type SyncRunStatus =
  | "queued"
  | "running"
  | "success"
  | "partial_success"
  | "failed"
  | "retrying"
  | "cancelled"
  | "stale";

export type SyncResource =
  | "customers"
  | "orders"
  | "products"
  | "loyalty"
  | "campaigns"
  | "sessions"
  | "abandoned_carts"
  | "messages"
  | "wallet"
  | "unknown";

export type SyncResourceStatus =
  | "not_started"
  | "queued"
  | "running"
  | "success"
  | "partial_success"
  | "failed"
  | "skipped";

export interface SyncRecordError {
  recordId?: string | number;
  error: AppErrorPayload;
}

export interface SyncResourceResult {
  resource: SyncResource;
  status: SyncResourceStatus;
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  skipped: number;
  startedAt?: string;
  finishedAt?: string;
  errors?: SyncRecordError[];
}

export interface SyncRunSummary {
  status: SyncRunStatus;
  userTitle: string;
  userMessage: string;
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  skipped: number;
  successfulResources: SyncResource[];
  failedResources: SyncResource[];
  partialResources: SyncResource[];
  retryableResources: SyncResource[];
}

export interface SyncExecutionResult {
  success: boolean;
  status: SyncRunStatus;
  userTitle: string;
  message: string;
  siteUrl: string | null;
  queued: boolean;
  runId?: string | null;
  jobId?: string | null;
  resources: SyncResourceResult[];
  summary: SyncRunSummary;
  error?: AppErrorPayload;
}

export interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  total_spent: string;
  order_count: number;
  last_order: string | null;
  date_created: string;
  province?: string | null;
  isMember?: boolean;
  loyaltyTier?: string | null;
}

export interface CustomerKPI {
  title: string;
  value: string;
  delta: string;
  ok: boolean;
  note?: string;
}

export interface Stats {
  total_customers: number;
  ordinary_customers: number;
  club_members: number;
  total_orders: number;
  total_products: number;
  total_revenue: number;
  orders_today: number;
  orders_this_month: number;
  customer_growth_percent: number;
  order_growth_percent: number;
  monthly_order_growth_percent: number;
  revenue_growth_percent: number;
  average_order_value: number;
  cancellation_rate: number;
  total_points: number;
  usable_points: number;
  wallet_balance: number;
  coupon_discount_total: number;
}

export interface SiteInfo {
  domain?: string;
  verified?: boolean;
  createdAt?: string;
  site_name?: string;
  site_url?: string;
  wp_version?: string;
  plugin_version?: string;
  woocommerce_active?: boolean;
  total_customers?: number;
  total_orders?: number;
  total_products?: number;
  server_time?: string;
  timezone?: string;
}

export interface CreateCustomerPayload {
  full_name: string;
  mobile: string;
  email?: string;
  password: string;
}

export interface CreatedCustomer {
  id: number;
  wp_user_id: number;
  user_login: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: string;
  date_created: string;
}

export type ConnectionState =
  | "plugin_not_installed"
  | "plugin_inactive"
  | "waiting_for_completion"
  | "connecting"
  | "connected"
  | "authentication_failed"
  | "disconnected"
  | "connection_error"
  | "checking";

export interface ConnectionStatusResponse {
  connected: boolean;
  state: ConnectionState;
  siteUrl: string | null;
  message: string;
  error?: ErrorPresentation;
}

const CONNECTION_STATES: readonly ConnectionState[] = [
  "plugin_not_installed",
  "plugin_inactive",
  "waiting_for_completion",
  "connecting",
  "connected",
  "authentication_failed",
  "disconnected",
  "connection_error",
  "checking",
];

function isConnectionState(value: unknown): value is ConnectionState {
  return CONNECTION_STATES.includes(value as ConnectionState);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readNumber(value: unknown): number | undefined {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

function fallbackErrorPayload(
  message: string,
  statusCode = 0,
  requestId?: string,
): AppErrorPayload {
  return {
    code: statusCode === 429 ? "WCP_RATE_LIMITED" : "WCP_UNKNOWN",
    severity: statusCode >= 500 ? "error" : "warning",
    httpStatus: statusCode || 500,
    retryable:
      statusCode === 0 ||
      statusCode === 408 ||
      statusCode === 429 ||
      statusCode >= 500,
    actionCode: "RETRY",
    userTitle: statusCode === 0 ? "خطا در ارتباط" : "انجام درخواست ممکن نشد",
    userMessage: message,
    requestId,
  };
}

export function extractAppError(
  value: unknown,
  fallback = "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
  statusCode = 0,
  responseRequestId?: string,
): AppErrorPayload {
  if (value instanceof WooCaPlusApiError) return value.appError;

  const root = isRecord(value) ? value : null;
  const nested = root && isRecord(root.error) ? root.error : null;
  const candidate = nested || root;

  if (candidate) {
    const code = readString(candidate.code) || readString(root?.code);
    const userMessage =
      readString(candidate.userMessage) ||
      readString(root?.message) ||
      readString(candidate.message);
    const userTitle =
      readString(candidate.userTitle) ||
      (code ? "انجام درخواست ممکن نشد" : undefined);
    const requestId =
      readString(candidate.requestId) ||
      readString(root?.requestId) ||
      responseRequestId;
    const httpStatus =
      readNumber(candidate.httpStatus) ||
      readNumber(root?.statusCode) ||
      readNumber(root?.status) ||
      statusCode ||
      500;

    if (code || userMessage) {
      return {
        code: code || "WCP_UNKNOWN",
        category: readString(candidate.category),
        severity:
          candidate.severity === "info" ||
          candidate.severity === "warning" ||
          candidate.severity === "critical"
            ? candidate.severity
            : "error",
        httpStatus,
        retryable:
          typeof candidate.retryable === "boolean"
            ? candidate.retryable
            : httpStatus === 408 || httpStatus === 429 || httpStatus >= 500,
        actionCode: readString(candidate.actionCode) || "RETRY",
        userTitle: userTitle || "خطا",
        userMessage: userMessage || fallback,
        suggestedAction: readString(candidate.suggestedAction),
        source: readString(candidate.source),
        resource: readString(candidate.resource) as SyncResource | undefined,
        runId: readString(candidate.runId),
        requestId,
        recordId:
          typeof candidate.recordId === "string" ||
          typeof candidate.recordId === "number"
            ? candidate.recordId
            : undefined,
        rawCode: readString(candidate.rawCode),
        attempt: readNumber(candidate.attempt),
        occurredAt: readString(candidate.occurredAt),
      };
    }
  }

  const raw =
    typeof value === "string"
      ? value
      : value instanceof Error
        ? value.message
        : fallback;
  return fallbackErrorPayload(
    normalizePersianError({ message: raw, status: statusCode }, fallback),
    statusCode,
    responseRequestId,
  );
}

export function getErrorPresentation(
  error: unknown,
  fallbackTitle = "انجام درخواست ممکن نشد",
  fallbackMessage = "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
): ErrorPresentation {
  const appError = extractAppError(error, fallbackMessage);
  return {
    title: appError.userTitle || fallbackTitle,
    message: appError.userMessage || fallbackMessage,
    suggestedAction: appError.suggestedAction,
    code: appError.code,
    requestId: appError.requestId,
    runId: appError.runId,
    retryable: appError.retryable,
    actionCode: appError.actionCode,
    severity: appError.severity,
    statusCode: appError.httpStatus,
  };
}

export function normalizePersianError(
  error: unknown,
  fallback = "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
): string {
  const root = isRecord(error) ? error : null;
  const nested = root && isRecord(root.error) ? root.error : null;
  const structured = nested || root;
  const structuredMessage = structured
    ? readString(structured.userMessage) || readString(root?.message)
    : undefined;
  if (structuredMessage) return structuredMessage;

  const status = root ? Number(root.status || root.statusCode || 0) : 0;
  const raw =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : root
          ? String(root.message || "")
          : "";
  const message = raw.toLowerCase();

  if (status === 429 || /rate.?limit|too many requests|quota/.test(message)) {
    return "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.";
  }
  if (/insufficient|balance|credit/.test(message)) {
    return "اعتبار کافی نیست.";
  }
  if (
    /network|failed to fetch|fetch failed|econn|enotfound|socket/.test(message)
  ) {
    return "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.";
  }
  if (
    /timeout|timed out|gateway timeout/.test(message) ||
    status === 408 ||
    status === 504
  ) {
    return "پاسخ سرور در زمان تعیین‌شده دریافت نشد. دوباره تلاش کنید.";
  }
  if (status === 429) {
    return "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.";
  }
  if (status >= 500) {
    return "سرویس موقتاً در دسترس نیست. لطفاً دوباره تلاش کنید.";
  }
  if (status === 401 || status === 403) {
    return "دسترسی شما معتبر نیست. لطفاً دوباره وارد شوید.";
  }
  if (/[^\x00-\x7F]/.test(raw)) return raw;
  return fallback;
}

export interface LoyaltyBackupCustomer {
  id: string;
  wpCustomerId: number | null;
  wpUserId: number | null;

  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  province: string | null;
  city: string | null;
  address: string | null;
  postalCode: string | null;

  totalSpent: number;
  orderCount: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;

  isMember: boolean;
  memberCode: string | null;
  loyaltyLevel: string | null;
  loyaltyTier: string | null;
  loyaltyPoints: number;
  totalPoints: number;
  usablePoints: number;
  spentPoints: number;

  loyaltyCashbackBalance: number;
  walletBalance: number;
  walletDeposit: number;
  walletWithdraw: number;

  joinedAt: string | null;
  loyaltyLastOrderAt: string | null;
  storageType: string | null;
  isActive: boolean;

  sourceUpdatedAt: string | null;
  lastSeenAt: string | null;
  sourceDeletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  metadata: Record<string, unknown> | null;
}

export type LoyaltyBackupMember = LoyaltyBackupCustomer;

export interface LoyaltyBackupTierReward {
  id: string;
  tierId: string;
  type: "cashback" | "free_shipping" | "discount" | string;
  value: number | null;
  createdAt: string;
}

export interface LoyaltyBackupTier {
  id: string;
  name: string;
  fromPoints: number;
  toPoints: number;
  priority: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  rewards: LoyaltyBackupTierReward[];
}

export interface LoyaltyBackupSettings {
  id: string;
  pointsUnit: number;
  amountPerUnit: number;
  pointValue: number;
  currency: string;
  isActive: boolean;
  earningEnabled: boolean;
  redeemEnabled: boolean;
  rankingPeriodDays: number | null;
  churnDays: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyBackupData {
  schemaVersion: number;
  exportedAt: string;
  summary: {
    customersCount: number;
    clubMembersCount: number;
    regularCustomersCount: number;
    activeClubMembersCount: number;
    inactiveClubMembersCount: number;
    membersWithPhoneCount: number;
    membersWithEmailCount: number;
    tiersCount: number;
    rewardsCount: number;
    totalPoints: number;
    totalUsablePoints: number;
    totalSpentPoints: number;
    totalCashbackBalance: number;
    totalClubWalletBalance: number;
    totalCustomerSpend: number;
    totalCustomerOrders: number;
  };
  tierDistribution: Array<{
    tierName: string;
    membersCount: number;
  }>;
  customers: LoyaltyBackupCustomer[];
  members: LoyaltyBackupMember[];
  tiers: LoyaltyBackupTier[];
  settings: LoyaltyBackupSettings | null;
}

export interface AiStatus {
  enabled: boolean;
  balance: number;
  currency: "IRT";
  markupPercent: number;
  model: string;
  maxMessageCharacters: number;
}

export type AiAvailability = {
  available: boolean;
  message: string;
  status?: AiStatus;
};

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const requestId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Request-Id": requestId,
        ...(options?.headers || {}),
      },
    });
  } catch (error) {
    const appError = fallbackErrorPayload(
      normalizePersianError(error, "ارتباط با سرور برقرار نشد."),
      0,
      requestId,
    );
    appError.code = /timeout|timed out/i.test(
      String((error as Error)?.message || ""),
    )
      ? "WCP_NETWORK_TIMEOUT"
      : "WCP_NETWORK_CONNECTION_REFUSED";
    appError.userTitle = "ارتباط با سرور برقرار نشد";
    appError.suggestedAction =
      "اتصال اینترنت و دسترسی سرور را بررسی و دوباره تلاش کنید.";
    throw new WooCaPlusApiError(appError);
  }

  const responseRequestId = response.headers.get("x-request-id") || requestId;
  const text = await response.text();
  let responseData: unknown = {};
  if (text) {
    try {
      responseData = JSON.parse(text);
    } catch {
      if (!response.ok) {
        responseData = {
          message: "پاسخ سرور قابل پردازش نیست.",
          code: "WCP_NETWORK_INVALID_JSON",
        };
      }
    }
  }

  if (!response.ok) {
    const appError = extractAppError(
      responseData,
      "درخواست با خطا مواجه شد. لطفاً دوباره تلاش کنید.",
      response.status,
      responseRequestId,
    );

    const shouldExpireSession =
      response.status === 401 &&
      (!appError.code || appError.code === "WCP_UNAUTHORIZED");
    if (shouldExpireSession && typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      if (!window.location.pathname.startsWith("/auth/")) {
        window.location.replace("/auth/login?reason=session-expired");
      }
    }

    throw new WooCaPlusApiError(appError);
  }

  return responseData as T;
}

export const woocaplusApi = {
  getAiAvailability: async (): Promise<AiAvailability> => {
    const token = getToken();
    if (!token) {
      return {
        available: false,
        message: "برای استفاده از هوش مصنوعی وارد شوید.",
      };
    }

    try {
      const status = await woocaplusApi.getAiStatus();
      if (!status.enabled) {
        return {
          available: false,
          message: "سرویس هوش مصنوعی در حال حاضر فعال نیست.",
          status,
        };
      }
      if (status.balance <= 0) {
        return {
          available: false,
          message: "اعتبار هوش مصنوعی کافی نیست.",
          status,
        };
      }
      return { available: true, message: "", status };
    } catch (error: any) {
      return {
        available: false,
        message: normalizePersianError(
          error,
          "وضعیت هوش مصنوعی قابل دریافت نیست.",
        ),
      };
    }
  },

  getAiStatus: async (): Promise<AiStatus> => {
    const token = getToken();
    const response = await fetch(`${API_BASE}/ai/status`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(
        normalizePersianError(
          { message: (body as any).message, status: response.status },
          "خطا در دریافت وضعیت هوش مصنوعی",
        ),
      );
    }
    return response.json();
  },

  getSiteInfo: async (): Promise<ApiResponse<SiteInfo>> => {
    try {
      const res = await request<ApiResponse<SiteInfo>>("/plugin/site-info");

      return {
        success: !!res.success,
        data: {
          domain: res.data?.domain || "",
          verified: res.data?.verified || false,
          createdAt: res.data?.createdAt || "",
          site_name: res.data?.site_name || "",
          site_url: res.data?.site_url || res.data?.domain || "",
          wp_version: res.data?.wp_version || "",
          plugin_version: res.data?.plugin_version || "",
          woocommerce_active:
            typeof res.data?.woocommerce_active === "boolean"
              ? res.data.woocommerce_active
              : true,
          total_customers: res.data?.total_customers || 0,
          total_orders: res.data?.total_orders || 0,
          total_products: res.data?.total_products || 0,
          server_time: res.data?.server_time || "",
          timezone: res.data?.timezone || "",
        },
        message: res.message,
        meta: res.meta,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "خطا در دریافت اطلاعات سایت",
        data: {
          domain: "",
          verified: false,
          createdAt: "",
          site_name: "",
          site_url: "",
          wp_version: "",
          plugin_version: "",
          woocommerce_active: false,
          total_customers: 0,
          total_orders: 0,
          total_products: 0,
          server_time: "",
        },
      };
    }
  },

  getLoyaltyBackup: async (): Promise<ApiResponse<LoyaltyBackupData>> => {
    return request<ApiResponse<LoyaltyBackupData>>("/loyalty/backup", {
      method: "GET",
      cache: "no-store",
    });
  },

  getStats: async (): Promise<ApiResponse<Stats>> => {
    try {
      return await request<ApiResponse<Stats>>("/plugin/stats");
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "خطا در دریافت آمار",
        data: {
          total_customers: 0,
          ordinary_customers: 0,
          club_members: 0,
          total_orders: 0,
          total_products: 0,
          total_revenue: 0,
          orders_today: 0,
          orders_this_month: 0,
          customer_growth_percent: 0,
          order_growth_percent: 0,
          monthly_order_growth_percent: 0,
          revenue_growth_percent: 0,
          average_order_value: 0,
          cancellation_rate: 0,
          total_points: 0,
          usable_points: 0,
          wallet_balance: 0,
          coupon_discount_total: 0,
        },
      };
    }
  },

  /** Pull fresh customers/orders/products from the connected WordPress site. */
  syncNow: async (): Promise<SyncExecutionResult> => {
    try {
      const result = await request<SyncExecutionResult>("/plugin/sync-now", {
        method: "POST",
      });
      return normalizeSyncResult(result);
    } catch (error) {
      const appError = extractAppError(
        error,
        "همگام‌سازی انجام نشد. دوباره تلاش کنید.",
      );
      return failedSyncResult(appError);
    }
  },

  getCustomers: async (
    page = 1,
    perPage = 50,
  ): Promise<ApiResponse<Customer[]>> => {
    try {
      return await request<ApiResponse<Customer[]>>(
        `/plugin/customers?page=${page}&limit=${perPage}`,
      );
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "خطا در دریافت مشتریان",
        data: [],
        meta: {
          page,
          per_page: perPage,
          limit: perPage,
          total: 0,
          totalPages: 0,
        },
      };
    }
  },

  getCustomer: async (id: number): Promise<ApiResponse<Customer>> => {
    try {
      return await request<ApiResponse<Customer>>(`/plugin/customers/${id}`);
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "خطا در دریافت مشتری",
        data: null as any,
      };
    }
  },

  getOrders: async (page = 1, perPage = 50): Promise<ApiResponse<any[]>> => {
    try {
      return await request<ApiResponse<any[]>>(
        `/plugin/orders?page=${page}&limit=${perPage}`,
      );
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "خطا در دریافت سفارشات",
        data: [],
        meta: {
          page,
          per_page: perPage,
          limit: perPage,
          total: 0,
          totalPages: 0,
        },
      };
    }
  },

  getProducts: async (page = 1, perPage = 50): Promise<ApiResponse<any[]>> => {
    try {
      return await request<ApiResponse<any[]>>(
        `/plugin/products?page=${page}&limit=${perPage}`,
      );
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "خطا در دریافت محصولات",
        data: [],
        meta: {
          page,
          per_page: perPage,
          limit: perPage,
          total: 0,
          totalPages: 0,
        },
      };
    }
  },

  createCustomer: async (
    payload: CreateCustomerPayload,
  ): Promise<ApiResponse<CreatedCustomer>> => {
    return request<ApiResponse<CreatedCustomer>>("/plugin/customers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  checkSiteConnection: async (options?: {
    force?: boolean;
  }): Promise<ConnectionStatusResponse> => {
    const token = getToken();

    if (!token) {
      return {
        connected: false,
        state: "disconnected",
        siteUrl: null,
        message: "برای بررسی اتصال، دوباره وارد حساب خود شوید.",
        error: {
          title: "ورود لازم است",
          message: "نشست کاربری معتبر نیست.",
          suggestedAction: "دوباره وارد حساب خود شوید.",
          code: "WCP_UNAUTHORIZED",
          retryable: false,
          severity: "error",
          actionCode: "REFRESH_PAGE",
          statusCode: 401,
        },
      };
    }

    if (
      !options?.force &&
      connectionStatusCache &&
      Date.now() - connectionStatusCache.at < 10_000
    ) {
      return connectionStatusCache.value;
    }
    if (connectionStatusRequest) return connectionStatusRequest;

    connectionStatusRequest = (async () => {
      const previous = connectionStatusCache?.value || readLastConnection();
      try {
        const result = await request<ConnectionStatusResponse>(
          "/plugin/connection-status",
        );
        const normalized: ConnectionStatusResponse = {
          connected: !!result.connected,
          state: isConnectionState(result.state)
            ? result.state
            : result.connected
              ? "connected"
              : "connection_error",
          siteUrl: result.siteUrl || null,
          message: result.message || "",
          error: result.error,
        };

        connectionStatusCache = { at: Date.now(), value: normalized };
        if (normalized.state === "connected") writeLastConnection(normalized);
        if (normalized.state === "disconnected") clearLastConnection();
        return normalized;
      } catch (error) {
        const presentation = getErrorPresentation(
          error,
          "خطا در بررسی اتصال",
          "سایت ثبت شده است، اما موقتاً در دسترس نیست.",
        );
        const state: ConnectionState =
          presentation.code === "WCP_WP_REST_NO_ROUTE"
            ? "plugin_not_installed"
            : presentation.code?.startsWith("WCP_AUTH_") ||
                presentation.code === "WCP_UNAUTHORIZED" ||
                presentation.code === "WCP_FORBIDDEN"
              ? "authentication_failed"
              : "connection_error";
        return {
          connected: false,
          state,
          siteUrl: previous?.siteUrl || null,
          message: presentation.message,
          error: presentation,
        };
      } finally {
        connectionStatusRequest = null;
      }
    })();

    return connectionStatusRequest;
  },
};

function emptySyncSummary(
  status: SyncRunStatus,
  title: string,
  message: string,
): SyncRunSummary {
  return {
    status,
    userTitle: title,
    userMessage: message,
    total: 0,
    processed: 0,
    succeeded: 0,
    failed: status === "failed" ? 1 : 0,
    skipped: 0,
    successfulResources: [],
    failedResources: [],
    partialResources: [],
    retryableResources: [],
  };
}

function normalizeSyncResult(value: SyncExecutionResult): SyncExecutionResult {
  const resources = Array.isArray(value?.resources) ? value.resources : [];
  const status: SyncRunStatus =
    value?.status || (value?.success ? "success" : "failed");
  const title =
    value?.userTitle ||
    value?.summary?.userTitle ||
    (status === "partial_success"
      ? "همگام‌سازی با هشدار انجام شد"
      : status === "success"
        ? "همگام‌سازی کامل شد"
        : "همگام‌سازی انجام نشد");
  const message =
    value?.message ||
    value?.summary?.userMessage ||
    (status === "success"
      ? "اطلاعات فروشگاه با موفقیت همگام شد."
      : "همگام‌سازی کامل نشد.");
  return {
    ...value,
    success: status === "success" || status === "partial_success",
    status,
    userTitle: title,
    message,
    siteUrl: value?.siteUrl || null,
    queued: !!value?.queued,
    resources,
    summary: value?.summary || emptySyncSummary(status, title, message),
  };
}

function failedSyncResult(error: AppErrorPayload): SyncExecutionResult {
  const title = error.userTitle || "همگام‌سازی انجام نشد";
  const message = error.userMessage || "همگام‌سازی کامل نشد.";
  return {
    success: false,
    status: "failed",
    userTitle: title,
    message,
    siteUrl: null,
    queued: false,
    resources: [],
    summary: emptySyncSummary("failed", title, message),
    error,
  };
}

let connectionStatusCache: {
  at: number;
  value: ConnectionStatusResponse;
} | null = null;
let connectionStatusRequest: Promise<ConnectionStatusResponse> | null = null;
const LAST_CONNECTION_KEY = "woocaplus_last_connection";

function readLastConnection(): ConnectionStatusResponse | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(
      localStorage.getItem(LAST_CONNECTION_KEY) || "null",
    ) as Partial<ConnectionStatusResponse> | null;
    if (!parsed || !isConnectionState(parsed.state)) return null;
    return {
      connected: !!parsed.connected,
      state: parsed.state,
      siteUrl: typeof parsed.siteUrl === "string" ? parsed.siteUrl : null,
      message: typeof parsed.message === "string" ? parsed.message : "",
      error: parsed.error,
    };
  } catch {
    return null;
  }
}

function writeLastConnection(value: ConnectionStatusResponse) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LAST_CONNECTION_KEY, JSON.stringify(value));
  }
}

function clearLastConnection() {
  if (typeof window !== "undefined")
    localStorage.removeItem(LAST_CONNECTION_KEY);
}

export function invalidateConnectionStatusCache() {
  connectionStatusCache = null;
  connectionStatusRequest = null;
}

export interface RegisterSiteResponse {
  success: boolean;
  connected?: boolean;
  message: string;
}

export async function registerSite(
  siteUrl: string,
): Promise<RegisterSiteResponse> {
  const result = await request<RegisterSiteResponse>("/plugin/register-site", {
    method: "POST",
    body: JSON.stringify({ siteUrl }),
  });
  invalidateConnectionStatusCache();
  return result;
}

export async function disconnectSiteConnection(): Promise<void> {
  await request<unknown>("/plugin/disconnect-site", { method: "DELETE" });
  invalidateConnectionStatusCache();
}
