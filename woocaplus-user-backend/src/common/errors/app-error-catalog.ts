import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * WooCaPlus centralized error catalog.
 *
 * Recommended location:
 *   src/common/errors/app-error-catalog.ts
 *
 * Goals:
 * - one stable error code for backend, plugin and frontend
 * - readable Persian messages for users
 * - technical context for logs/support without leaking secrets
 * - deterministic retry/action behavior
 * - consistent partial-sync reporting per resource
 */

export const APP_ERROR_CODES = {
  // Generic
  UNKNOWN: 'WCP_UNKNOWN',
  INTERNAL_ERROR: 'WCP_INTERNAL_ERROR',
  VALIDATION_FAILED: 'WCP_VALIDATION_FAILED',
  NOT_FOUND: 'WCP_NOT_FOUND',
  CONFLICT: 'WCP_CONFLICT',
  FORBIDDEN: 'WCP_FORBIDDEN',
  UNAUTHORIZED: 'WCP_UNAUTHORIZED',
  RATE_LIMITED: 'WCP_RATE_LIMITED',
  REQUEST_TIMEOUT: 'WCP_REQUEST_TIMEOUT',

  // Network / HTTP
  NETWORK_TIMEOUT: 'WCP_NETWORK_TIMEOUT',
  NETWORK_CONNECTION_REFUSED: 'WCP_NETWORK_CONNECTION_REFUSED',
  NETWORK_DNS_FAILED: 'WCP_NETWORK_DNS_FAILED',
  NETWORK_SSL_FAILED: 'WCP_NETWORK_SSL_FAILED',
  NETWORK_REDIRECT_LOOP: 'WCP_NETWORK_REDIRECT_LOOP',
  NETWORK_RESPONSE_EMPTY: 'WCP_NETWORK_RESPONSE_EMPTY',
  NETWORK_INVALID_JSON: 'WCP_NETWORK_INVALID_JSON',
  NETWORK_PAYLOAD_TOO_LARGE: 'WCP_NETWORK_PAYLOAD_TOO_LARGE',
  NETWORK_PROXY_ERROR: 'WCP_NETWORK_PROXY_ERROR',
  NETWORK_SERVICE_UNAVAILABLE: 'WCP_NETWORK_SERVICE_UNAVAILABLE',
  NETWORK_GATEWAY_TIMEOUT: 'WCP_NETWORK_GATEWAY_TIMEOUT',
  NETWORK_METHOD_NOT_ALLOWED: 'WCP_NETWORK_METHOD_NOT_ALLOWED',

  // Authentication / security
  AUTH_TOKEN_MISSING: 'WCP_AUTH_TOKEN_MISSING',
  AUTH_TOKEN_INVALID: 'WCP_AUTH_TOKEN_INVALID',
  AUTH_TOKEN_EXPIRED: 'WCP_AUTH_TOKEN_EXPIRED',
  AUTH_TOKEN_REVOKED: 'WCP_AUTH_TOKEN_REVOKED',
  AUTH_SITE_MISMATCH: 'WCP_AUTH_SITE_MISMATCH',
  AUTH_SIGNATURE_INVALID: 'WCP_AUTH_SIGNATURE_INVALID',
  AUTH_NONCE_EXPIRED: 'WCP_AUTH_NONCE_EXPIRED',
  AUTH_PERMISSION_DENIED: 'WCP_AUTH_PERMISSION_DENIED',
  AUTH_HEADER_MISSING: 'WCP_AUTH_HEADER_MISSING',
  AUTH_RATE_LIMITED: 'WCP_AUTH_RATE_LIMITED',

  // WordPress
  WP_REST_DISABLED: 'WCP_WP_REST_DISABLED',
  WP_REST_NO_ROUTE: 'WCP_WP_REST_NO_ROUTE',
  WP_PERMALINK_INVALID: 'WCP_WP_PERMALINK_INVALID',
  WP_METHOD_BLOCKED: 'WCP_WP_METHOD_BLOCKED',
  WP_SECURITY_BLOCKED: 'WCP_WP_SECURITY_BLOCKED',
  WP_MAINTENANCE_MODE: 'WCP_WP_MAINTENANCE_MODE',
  WP_FATAL_ERROR: 'WCP_WP_FATAL_ERROR',
  WP_MEMORY_EXHAUSTED: 'WCP_WP_MEMORY_EXHAUSTED',
  WP_EXECUTION_TIMEOUT: 'WCP_WP_EXECUTION_TIMEOUT',
  WP_DATABASE_ERROR: 'WCP_WP_DATABASE_ERROR',
  WP_PLUGIN_INACTIVE: 'WCP_WP_PLUGIN_INACTIVE',
  WP_PLUGIN_OUTDATED: 'WCP_WP_PLUGIN_OUTDATED',
  WP_CRON_DISABLED: 'WCP_WP_CRON_DISABLED',
  WP_CRON_DELAYED: 'WCP_WP_CRON_DELAYED',
  WP_CACHE_STALE: 'WCP_WP_CACHE_STALE',

  // WooCommerce
  WC_NOT_INSTALLED: 'WCP_WC_NOT_INSTALLED',
  WC_INACTIVE: 'WCP_WC_INACTIVE',
  WC_VERSION_UNSUPPORTED: 'WCP_WC_VERSION_UNSUPPORTED',
  WC_REST_UNAVAILABLE: 'WCP_WC_REST_UNAVAILABLE',
  WC_PERMISSION_DENIED: 'WCP_WC_PERMISSION_DENIED',
  WC_RESOURCE_NOT_FOUND: 'WCP_WC_RESOURCE_NOT_FOUND',
  WC_INVALID_ORDER_STATUS: 'WCP_WC_INVALID_ORDER_STATUS',
  WC_INVALID_PRODUCT_TYPE: 'WCP_WC_INVALID_PRODUCT_TYPE',
  WC_VARIATION_PARENT_MISSING: 'WCP_WC_VARIATION_PARENT_MISSING',
  WC_CUSTOMER_MISSING: 'WCP_WC_CUSTOMER_MISSING',
  WC_HPOS_INCOMPATIBLE: 'WCP_WC_HPOS_INCOMPATIBLE',
  WC_PAGINATION_INVALID: 'WCP_WC_PAGINATION_INVALID',
  WC_DUPLICATE_EXTERNAL_ID: 'WCP_WC_DUPLICATE_EXTERNAL_ID',
  WC_ORDER_READ_FAILED: 'WCP_WC_ORDER_READ_FAILED',
  WC_PRODUCT_READ_FAILED: 'WCP_WC_PRODUCT_READ_FAILED',
  WC_CUSTOMER_READ_FAILED: 'WCP_WC_CUSTOMER_READ_FAILED',

  // Data / contract
  DATA_EXTERNAL_ID_MISSING: 'WCP_DATA_EXTERNAL_ID_MISSING',
  DATA_INVALID_JSON: 'WCP_DATA_INVALID_JSON',
  DATA_INVALID_DATE: 'WCP_DATA_INVALID_DATE',
  DATA_INVALID_PRICE: 'WCP_DATA_INVALID_PRICE',
  DATA_INVALID_TOTAL: 'WCP_DATA_INVALID_TOTAL',
  DATA_INVALID_CURRENCY: 'WCP_DATA_INVALID_CURRENCY',
  DATA_INVALID_EMAIL: 'WCP_DATA_INVALID_EMAIL',
  DATA_INVALID_PHONE: 'WCP_DATA_INVALID_PHONE',
  DATA_RELATION_MISSING: 'WCP_DATA_RELATION_MISSING',
  DATA_DUPLICATE: 'WCP_DATA_DUPLICATE',
  DATA_CONFLICT: 'WCP_DATA_CONFLICT',
  DATA_TOO_LARGE: 'WCP_DATA_TOO_LARGE',
  DATA_UNSUPPORTED_FIELD: 'WCP_DATA_UNSUPPORTED_FIELD',

  // Backend / DB / tenant
  BACKEND_UNAVAILABLE: 'WCP_BACKEND_UNAVAILABLE',
  BACKEND_INTERNAL_ERROR: 'WCP_BACKEND_INTERNAL_ERROR',
  BACKEND_VALIDATION_FAILED: 'WCP_BACKEND_VALIDATION_FAILED',
  DB_UNAVAILABLE: 'WCP_DB_UNAVAILABLE',
  DB_WRITE_FAILED: 'WCP_DB_WRITE_FAILED',
  DB_UNIQUE_CONFLICT: 'WCP_DB_UNIQUE_CONFLICT',
  DB_FOREIGN_KEY_CONFLICT: 'WCP_DB_FOREIGN_KEY_CONFLICT',
  DB_DEADLOCK: 'WCP_DB_DEADLOCK',
  DB_MIGRATION_REQUIRED: 'WCP_DB_MIGRATION_REQUIRED',
  TENANT_SCOPE_INVALID: 'WCP_TENANT_SCOPE_INVALID',

  // Queue / worker / sync
  QUEUE_UNAVAILABLE: 'WCP_QUEUE_UNAVAILABLE',
  QUEUE_DISABLED: 'WCP_QUEUE_DISABLED',
  QUEUE_FULL: 'WCP_QUEUE_FULL',
  REDIS_UNAVAILABLE: 'WCP_REDIS_UNAVAILABLE',
  WORKER_OFFLINE: 'WCP_WORKER_OFFLINE',
  JOB_TIMEOUT: 'WCP_JOB_TIMEOUT',
  JOB_LOCKED: 'WCP_JOB_LOCKED',
  JOB_RETRY_EXHAUSTED: 'WCP_JOB_RETRY_EXHAUSTED',
  CIRCUIT_OPEN: 'WCP_CIRCUIT_OPEN',
  JOB_STALE: 'WCP_JOB_STALE',
  SYNC_PARTIAL_SUCCESS: 'WCP_SYNC_PARTIAL_SUCCESS',
  SYNC_NOTHING_TO_PROCESS: 'WCP_SYNC_NOTHING_TO_PROCESS',
  SYNC_RESOURCE_FAILED: 'WCP_SYNC_RESOURCE_FAILED',
  SYNC_PAGE_FAILED: 'WCP_SYNC_PAGE_FAILED',
  SYNC_CANCELLED: 'WCP_SYNC_CANCELLED',

  // Loyalty / discount
  LOYALTY_TIER_OVERLAP: 'WCP_LOYALTY_TIER_OVERLAP',
  LOYALTY_TIER_NOT_FOUND: 'WCP_LOYALTY_TIER_NOT_FOUND',
  LOYALTY_INVALID_RANGE: 'WCP_LOYALTY_INVALID_RANGE',
  LOYALTY_INVALID_DISCOUNT: 'WCP_LOYALTY_INVALID_DISCOUNT',
  LOYALTY_CONFIG_NOT_SYNCED: 'WCP_LOYALTY_CONFIG_NOT_SYNCED',
  LOYALTY_CONFIG_STALE: 'WCP_LOYALTY_CONFIG_STALE',
  LOYALTY_DISCOUNT_CONFLICT: 'WCP_LOYALTY_DISCOUNT_CONFLICT',
  LOYALTY_CUSTOMER_TIER_UNKNOWN: 'WCP_LOYALTY_CUSTOMER_TIER_UNKNOWN',
  LOYALTY_DOUBLE_GRANT_BLOCKED: 'WCP_LOYALTY_DOUBLE_GRANT_BLOCKED',

  // Messaging / provider
  SMS_PROVIDER_UNAVAILABLE: 'WCP_SMS_PROVIDER_UNAVAILABLE',
  SMS_INSUFFICIENT_CREDIT: 'WCP_SMS_INSUFFICIENT_CREDIT',
  SMS_INVALID_RECIPIENT: 'WCP_SMS_INVALID_RECIPIENT',
  SMS_DELIVERY_FAILED: 'WCP_SMS_DELIVERY_FAILED',
  MESSAGING_OPTED_OUT: 'WCP_MESSAGING_OPTED_OUT',

  // Wallet / payment
  WALLET_INSUFFICIENT_BALANCE: 'WCP_WALLET_INSUFFICIENT_BALANCE',
  WALLET_TRANSACTION_FAILED: 'WCP_WALLET_TRANSACTION_FAILED',
  PAYMENT_PROVIDER_UNAVAILABLE: 'WCP_PAYMENT_PROVIDER_UNAVAILABLE',
  PAYMENT_VERIFICATION_FAILED: 'WCP_PAYMENT_VERIFICATION_FAILED',

  // AI
  AI_PROVIDER_UNAVAILABLE: 'WCP_AI_PROVIDER_UNAVAILABLE',
  AI_INSUFFICIENT_CREDIT: 'WCP_AI_INSUFFICIENT_CREDIT',
  AI_INVALID_RESPONSE: 'WCP_AI_INVALID_RESPONSE',
} as const;

export type AppErrorCode =
  (typeof APP_ERROR_CODES)[keyof typeof APP_ERROR_CODES];

export type ErrorCategory =
  | 'generic'
  | 'network'
  | 'authentication'
  | 'security'
  | 'wordpress'
  | 'woocommerce'
  | 'data'
  | 'backend'
  | 'database'
  | 'tenant'
  | 'queue'
  | 'sync'
  | 'loyalty'
  | 'messaging'
  | 'wallet'
  | 'payment'
  | 'ai';

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export type ErrorActionCode =
  | 'NONE'
  | 'RETRY'
  | 'RETRY_RESOURCE'
  | 'RECONNECT_SITE'
  | 'REFRESH_TOKEN'
  | 'REFRESH_PAGE'
  | 'CHECK_SITE_URL'
  | 'CHECK_SSL'
  | 'CHECK_PERMISSIONS'
  | 'CHECK_WORDPRESS'
  | 'CHECK_WOOCOMMERCE'
  | 'CHECK_PLUGIN'
  | 'UPDATE_PLUGIN'
  | 'CHECK_HOSTING'
  | 'CHECK_QUEUE'
  | 'CONTACT_SUPPORT';

export type ErrorSource =
  | 'backend'
  | 'wordpress'
  | 'woocommerce'
  | 'plugin'
  | 'database'
  | 'redis'
  | 'queue'
  | 'worker'
  | 'sms-provider'
  | 'payment-provider'
  | 'ai-provider'
  | 'unknown';

export type SyncResource =
  | 'customers'
  | 'orders'
  | 'products'
  | 'loyalty'
  | 'campaigns'
  | 'sessions'
  | 'abandoned_carts'
  | 'messages'
  | 'wallet'
  | 'unknown';

export interface AppErrorDefinition {
  code: AppErrorCode;
  category: ErrorCategory;
  severity: ErrorSeverity;
  httpStatus: number;
  retryable: boolean;
  actionCode: ErrorActionCode;
  userTitle: string;
  userMessage: string;
  suggestedAction?: string;
}

export interface AppErrorContext {
  source?: ErrorSource;
  resource?: SyncResource;
  runId?: string;
  requestId?: string;
  recordId?: string | number;
  rawCode?: string;
  rawMessage?: string;
  httpStatus?: number;
  attempt?: number;
  details?: Record<string, unknown>;
  occurredAt?: string;
}

export interface AppErrorPayload extends AppErrorDefinition {
  source: ErrorSource;
  resource?: SyncResource;
  runId?: string;
  requestId?: string;
  recordId?: string | number;
  rawCode?: string;
  httpStatus: number;
  attempt?: number;
  details?: Record<string, unknown>;
  occurredAt: string;
}

const definition = (
  code: AppErrorCode,
  category: ErrorCategory,
  severity: ErrorSeverity,
  httpStatus: HttpStatus,
  retryable: boolean,
  actionCode: ErrorActionCode,
  userTitle: string,
  userMessage: string,
  suggestedAction?: string,
): AppErrorDefinition => ({
  code,
  category,
  severity,
  httpStatus,
  retryable,
  actionCode,
  userTitle,
  userMessage,
  suggestedAction,
});

export const APP_ERROR_CATALOG: Record<AppErrorCode, AppErrorDefinition> = {
  [APP_ERROR_CODES.UNKNOWN]: definition(
    APP_ERROR_CODES.UNKNOWN,
    'generic',
    'error',
    HttpStatus.INTERNAL_SERVER_ERROR,
    false,
    'CONTACT_SUPPORT',
    'خطای ناشناخته',
    'خطایی رخ داد که قابل شناسایی نبود.',
    'در صورت تکرار، با پشتیبانی تماس بگیرید.',
  ),
  [APP_ERROR_CODES.INTERNAL_ERROR]: definition(
    APP_ERROR_CODES.INTERNAL_ERROR,
    'generic',
    'error',
    HttpStatus.INTERNAL_SERVER_ERROR,
    true,
    'RETRY',
    'خطای داخلی',
    'هنگام پردازش درخواست خطایی رخ داد.',
    'چند لحظه دیگر دوباره تلاش کنید.',
  ),
  [APP_ERROR_CODES.VALIDATION_FAILED]: definition(
    APP_ERROR_CODES.VALIDATION_FAILED,
    'data',
    'warning',
    HttpStatus.BAD_REQUEST,
    false,
    'NONE',
    'اطلاعات نامعتبر است',
    'بخشی از اطلاعات واردشده معتبر نیست.',
    'اطلاعات مشخص‌شده را اصلاح کنید.',
  ),
  [APP_ERROR_CODES.NOT_FOUND]: definition(
    APP_ERROR_CODES.NOT_FOUND,
    'generic',
    'warning',
    HttpStatus.NOT_FOUND,
    false,
    'NONE',
    'مورد پیدا نشد',
    'اطلاعات درخواستی پیدا نشد.',
  ),
  [APP_ERROR_CODES.CONFLICT]: definition(
    APP_ERROR_CODES.CONFLICT,
    'generic',
    'warning',
    HttpStatus.CONFLICT,
    false,
    'REFRESH_PAGE',
    'تداخل اطلاعات',
    'اطلاعات هم‌زمان تغییر کرده است.',
    'صفحه را تازه‌سازی و دوباره تلاش کنید.',
  ),
  [APP_ERROR_CODES.FORBIDDEN]: definition(
    APP_ERROR_CODES.FORBIDDEN,
    'security',
    'error',
    HttpStatus.FORBIDDEN,
    false,
    'CHECK_PERMISSIONS',
    'دسترسی مجاز نیست',
    'شما اجازه انجام این عملیات را ندارید.',
  ),
  [APP_ERROR_CODES.UNAUTHORIZED]: definition(
    APP_ERROR_CODES.UNAUTHORIZED,
    'authentication',
    'error',
    HttpStatus.UNAUTHORIZED,
    false,
    'RECONNECT_SITE',
    'احراز هویت نامعتبر است',
    'برای ادامه باید دوباره وارد شوید یا اتصال فروشگاه را تجدید کنید.',
  ),
  [APP_ERROR_CODES.RATE_LIMITED]: definition(
    APP_ERROR_CODES.RATE_LIMITED,
    'generic',
    'warning',
    HttpStatus.TOO_MANY_REQUESTS,
    true,
    'RETRY',
    'تعداد درخواست‌ها زیاد است',
    'درخواست‌های زیادی در مدت کوتاه ارسال شده است.',
    'کمی بعد دوباره تلاش کنید.',
  ),
  [APP_ERROR_CODES.REQUEST_TIMEOUT]: definition(
    APP_ERROR_CODES.REQUEST_TIMEOUT,
    'network',
    'error',
    HttpStatus.REQUEST_TIMEOUT,
    true,
    'RETRY',
    'زمان درخواست تمام شد',
    'درخواست در زمان تعیین‌شده کامل نشد.',
    'دوباره تلاش کنید.',
  ),

  [APP_ERROR_CODES.NETWORK_TIMEOUT]: definition(
    APP_ERROR_CODES.NETWORK_TIMEOUT,
    'network',
    'error',
    HttpStatus.GATEWAY_TIMEOUT,
    true,
    'RETRY',
    'ارتباط با فروشگاه قطع شد',
    'پاسخ فروشگاه در زمان تعیین‌شده دریافت نشد.',
    'چند لحظه دیگر دوباره تلاش کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_CONNECTION_REFUSED]: definition(
    APP_ERROR_CODES.NETWORK_CONNECTION_REFUSED,
    'network',
    'error',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY',
    'فروشگاه پاسخ‌گو نیست',
    'سرور فروشگاه اتصال را نپذیرفت.',
    'وضعیت سایت و هاست را بررسی کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_DNS_FAILED]: definition(
    APP_ERROR_CODES.NETWORK_DNS_FAILED,
    'network',
    'critical',
    HttpStatus.BAD_GATEWAY,
    true,
    'CHECK_SITE_URL',
    'آدرس فروشگاه در دسترس نیست',
    'دامنه فروشگاه قابل شناسایی نیست.',
    'آدرس سایت و تنظیمات DNS را بررسی کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_SSL_FAILED]: definition(
    APP_ERROR_CODES.NETWORK_SSL_FAILED,
    'network',
    'critical',
    HttpStatus.BAD_GATEWAY,
    false,
    'CHECK_SSL',
    'اتصال امن برقرار نشد',
    'گواهی SSL فروشگاه معتبر نیست یا به‌درستی نصب نشده است.',
    'گواهی SSL سایت را بررسی کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_REDIRECT_LOOP]: definition(
    APP_ERROR_CODES.NETWORK_REDIRECT_LOOP,
    'network',
    'error',
    HttpStatus.BAD_GATEWAY,
    false,
    'CHECK_SITE_URL',
    'تغییر مسیر نامعتبر است',
    'آدرس فروشگاه چند بار به مسیرهای مختلف هدایت می‌شود.',
    'تنظیمات URL وردپرس و HTTPS را بررسی کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_RESPONSE_EMPTY]: definition(
    APP_ERROR_CODES.NETWORK_RESPONSE_EMPTY,
    'network',
    'error',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY',
    'پاسخ فروشگاه خالی است',
    'فروشگاه پاسخ قابل پردازشی ارسال نکرد.',
  ),
  [APP_ERROR_CODES.NETWORK_INVALID_JSON]: definition(
    APP_ERROR_CODES.NETWORK_INVALID_JSON,
    'network',
    'error',
    HttpStatus.BAD_GATEWAY,
    true,
    'CHECK_WORDPRESS',
    'پاسخ فروشگاه نامعتبر است',
    'پاسخ دریافتی ساختار معتبری ندارد.',
    'خطاهای PHP، افزونه‌های امنیتی و Cache سایت را بررسی کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_PAYLOAD_TOO_LARGE]: definition(
    APP_ERROR_CODES.NETWORK_PAYLOAD_TOO_LARGE,
    'network',
    'warning',
    HttpStatus.PAYLOAD_TOO_LARGE,
    true,
    'RETRY_RESOURCE',
    'حجم اطلاعات زیاد است',
    'حجم اطلاعات این مرحله بیش از حد مجاز بود.',
    'همگام‌سازی را با بسته‌های کوچک‌تر تکرار کنید.',
  ),
  [APP_ERROR_CODES.NETWORK_PROXY_ERROR]: definition(
    APP_ERROR_CODES.NETWORK_PROXY_ERROR,
    'network',
    'error',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY',
    'خطای سرور واسط',
    'سرور واسط یا پروکسی پاسخ نامعتبر داد.',
  ),
  [APP_ERROR_CODES.NETWORK_SERVICE_UNAVAILABLE]: definition(
    APP_ERROR_CODES.NETWORK_SERVICE_UNAVAILABLE,
    'network',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'سرویس موقتاً در دسترس نیست',
    'فروشگاه یا یکی از سرویس‌های وابسته موقتاً در دسترس نیست.',
  ),
  [APP_ERROR_CODES.NETWORK_GATEWAY_TIMEOUT]: definition(
    APP_ERROR_CODES.NETWORK_GATEWAY_TIMEOUT,
    'network',
    'error',
    HttpStatus.GATEWAY_TIMEOUT,
    true,
    'RETRY',
    'پاسخ سرور دیر رسید',
    'سرور واسط در زمان مجاز پاسخی دریافت نکرد.',
  ),
  [APP_ERROR_CODES.NETWORK_METHOD_NOT_ALLOWED]: definition(
    APP_ERROR_CODES.NETWORK_METHOD_NOT_ALLOWED,
    'network',
    'error',
    HttpStatus.METHOD_NOT_ALLOWED,
    false,
    'CHECK_HOSTING',
    'روش درخواست مسدود است',
    'سرور فروشگاه اجازه اجرای این نوع درخواست را نمی‌دهد.',
  ),

  [APP_ERROR_CODES.AUTH_TOKEN_MISSING]: definition(
    APP_ERROR_CODES.AUTH_TOKEN_MISSING,
    'authentication',
    'critical',
    HttpStatus.UNAUTHORIZED,
    false,
    'RECONNECT_SITE',
    'اتصال فروشگاه کامل نیست',
    'توکن اتصال فروشگاه ثبت نشده است.',
    'فروشگاه را دوباره متصل کنید.',
  ),
  [APP_ERROR_CODES.AUTH_TOKEN_INVALID]: definition(
    APP_ERROR_CODES.AUTH_TOKEN_INVALID,
    'authentication',
    'critical',
    HttpStatus.UNAUTHORIZED,
    false,
    'RECONNECT_SITE',
    'اعتبار اتصال نامعتبر است',
    'توکن اتصال فروشگاه معتبر نیست.',
    'اتصال فروشگاه را دوباره انجام دهید.',
  ),
  [APP_ERROR_CODES.AUTH_TOKEN_EXPIRED]: definition(
    APP_ERROR_CODES.AUTH_TOKEN_EXPIRED,
    'authentication',
    'error',
    HttpStatus.UNAUTHORIZED,
    true,
    'REFRESH_TOKEN',
    'اعتبار اتصال منقضی شده است',
    'توکن اتصال فروشگاه منقضی شده است.',
    'اتصال به‌صورت خودکار تمدید می‌شود.',
  ),
  [APP_ERROR_CODES.AUTH_TOKEN_REVOKED]: definition(
    APP_ERROR_CODES.AUTH_TOKEN_REVOKED,
    'authentication',
    'critical',
    HttpStatus.UNAUTHORIZED,
    false,
    'RECONNECT_SITE',
    'دسترسی فروشگاه غیرفعال شده است',
    'توکن اتصال این فروشگاه باطل شده است.',
  ),
  [APP_ERROR_CODES.AUTH_SITE_MISMATCH]: definition(
    APP_ERROR_CODES.AUTH_SITE_MISMATCH,
    'security',
    'critical',
    HttpStatus.FORBIDDEN,
    false,
    'RECONNECT_SITE',
    'دامنه فروشگاه مطابقت ندارد',
    'اعتبار اتصال برای فروشگاه دیگری صادر شده است.',
  ),
  [APP_ERROR_CODES.AUTH_SIGNATURE_INVALID]: definition(
    APP_ERROR_CODES.AUTH_SIGNATURE_INVALID,
    'security',
    'critical',
    HttpStatus.UNAUTHORIZED,
    false,
    'RECONNECT_SITE',
    'امضای درخواست معتبر نیست',
    'هویت درخواست افزونه تأیید نشد.',
  ),
  [APP_ERROR_CODES.AUTH_NONCE_EXPIRED]: definition(
    APP_ERROR_CODES.AUTH_NONCE_EXPIRED,
    'security',
    'warning',
    HttpStatus.FORBIDDEN,
    true,
    'REFRESH_PAGE',
    'نشست منقضی شده است',
    'اعتبار نشست مدیریتی به پایان رسیده است.',
    'صفحه را تازه‌سازی کنید.',
  ),
  [APP_ERROR_CODES.AUTH_PERMISSION_DENIED]: definition(
    APP_ERROR_CODES.AUTH_PERMISSION_DENIED,
    'authentication',
    'error',
    HttpStatus.FORBIDDEN,
    false,
    'CHECK_PERMISSIONS',
    'دسترسی کافی نیست',
    'حساب متصل‌شده مجوز دسترسی به این اطلاعات را ندارد.',
  ),
  [APP_ERROR_CODES.AUTH_HEADER_MISSING]: definition(
    APP_ERROR_CODES.AUTH_HEADER_MISSING,
    'authentication',
    'critical',
    HttpStatus.UNAUTHORIZED,
    false,
    'CHECK_HOSTING',
    'اطلاعات احراز هویت نرسید',
    'هدر احراز هویت توسط سرور یا پروکسی حذف شده است.',
  ),
  [APP_ERROR_CODES.AUTH_RATE_LIMITED]: definition(
    APP_ERROR_CODES.AUTH_RATE_LIMITED,
    'authentication',
    'warning',
    HttpStatus.TOO_MANY_REQUESTS,
    true,
    'RETRY',
    'درخواست‌های اتصال زیاد است',
    'به‌دلیل تعداد زیاد درخواست‌های احراز هویت، ادامه عملیات موقتاً متوقف شد.',
  ),

  [APP_ERROR_CODES.WP_REST_DISABLED]: definition(
    APP_ERROR_CODES.WP_REST_DISABLED,
    'wordpress',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CHECK_WORDPRESS',
    'API وردپرس در دسترس نیست',
    'دسترسی REST API وردپرس بسته یا غیرفعال است.',
  ),
  [APP_ERROR_CODES.WP_REST_NO_ROUTE]: definition(
    APP_ERROR_CODES.WP_REST_NO_ROUTE,
    'wordpress',
    'error',
    HttpStatus.NOT_FOUND,
    false,
    'UPDATE_PLUGIN',
    'مسیر افزونه پیدا نشد',
    'مسیر ارتباطی ووکاپلاس در وردپرس ثبت نشده است.',
  ),
  [APP_ERROR_CODES.WP_PERMALINK_INVALID]: definition(
    APP_ERROR_CODES.WP_PERMALINK_INVALID,
    'wordpress',
    'error',
    HttpStatus.BAD_REQUEST,
    false,
    'CHECK_WORDPRESS',
    'پیوندهای یکتا تنظیم نیست',
    'ساختار پیوندهای یکتای وردپرس برای REST API مناسب نیست.',
  ),
  [APP_ERROR_CODES.WP_METHOD_BLOCKED]: definition(
    APP_ERROR_CODES.WP_METHOD_BLOCKED,
    'wordpress',
    'error',
    HttpStatus.METHOD_NOT_ALLOWED,
    false,
    'CHECK_HOSTING',
    'درخواست توسط سرور مسدود شد',
    'یکی از روش‌های HTTP موردنیاز توسط هاست مسدود شده است.',
  ),
  [APP_ERROR_CODES.WP_SECURITY_BLOCKED]: definition(
    APP_ERROR_CODES.WP_SECURITY_BLOCKED,
    'wordpress',
    'error',
    HttpStatus.FORBIDDEN,
    false,
    'CHECK_HOSTING',
    'درخواست امنیتی مسدود شد',
    'فایروال، ModSecurity یا افزونه امنیتی درخواست را مسدود کرده است.',
  ),
  [APP_ERROR_CODES.WP_MAINTENANCE_MODE]: definition(
    APP_ERROR_CODES.WP_MAINTENANCE_MODE,
    'wordpress',
    'warning',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'فروشگاه در حالت تعمیرات است',
    'وردپرس موقتاً در حالت تعمیرات قرار دارد.',
  ),
  [APP_ERROR_CODES.WP_FATAL_ERROR]: definition(
    APP_ERROR_CODES.WP_FATAL_ERROR,
    'wordpress',
    'critical',
    HttpStatus.INTERNAL_SERVER_ERROR,
    false,
    'CHECK_WORDPRESS',
    'خطای داخلی وردپرس',
    'وردپرس هنگام پردازش اطلاعات با خطای جدی روبه‌رو شد.',
  ),
  [APP_ERROR_CODES.WP_MEMORY_EXHAUSTED]: definition(
    APP_ERROR_CODES.WP_MEMORY_EXHAUSTED,
    'wordpress',
    'critical',
    HttpStatus.INTERNAL_SERVER_ERROR,
    false,
    'CHECK_HOSTING',
    'حافظه PHP کافی نیست',
    'حافظه PHP فروشگاه برای انجام این عملیات کافی نیست.',
  ),
  [APP_ERROR_CODES.WP_EXECUTION_TIMEOUT]: definition(
    APP_ERROR_CODES.WP_EXECUTION_TIMEOUT,
    'wordpress',
    'error',
    HttpStatus.GATEWAY_TIMEOUT,
    true,
    'CHECK_HOSTING',
    'زمان اجرای PHP تمام شد',
    'پردازش اطلاعات در فروشگاه بیش از زمان مجاز طول کشید.',
  ),
  [APP_ERROR_CODES.WP_DATABASE_ERROR]: definition(
    APP_ERROR_CODES.WP_DATABASE_ERROR,
    'wordpress',
    'critical',
    HttpStatus.INTERNAL_SERVER_ERROR,
    true,
    'CHECK_WORDPRESS',
    'خطای پایگاه داده وردپرس',
    'وردپرس نتوانست اطلاعات فروشگاه را از پایگاه داده بخواند.',
  ),
  [APP_ERROR_CODES.WP_PLUGIN_INACTIVE]: definition(
    APP_ERROR_CODES.WP_PLUGIN_INACTIVE,
    'wordpress',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CHECK_PLUGIN',
    'افزونه ووکاپلاس غیرفعال است',
    'افزونه اتصال ووکاپلاس روی فروشگاه فعال نیست.',
  ),
  [APP_ERROR_CODES.WP_PLUGIN_OUTDATED]: definition(
    APP_ERROR_CODES.WP_PLUGIN_OUTDATED,
    'wordpress',
    'warning',
    HttpStatus.PRECONDITION_FAILED,
    false,
    'UPDATE_PLUGIN',
    'افزونه نیاز به به‌روزرسانی دارد',
    'نسخه افزونه فروشگاه قدیمی یا ناسازگار است.',
  ),
  [APP_ERROR_CODES.WP_CRON_DISABLED]: definition(
    APP_ERROR_CODES.WP_CRON_DISABLED,
    'wordpress',
    'warning',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CHECK_WORDPRESS',
    'اجرای خودکار وردپرس غیرفعال است',
    'WP-Cron روی فروشگاه غیرفعال شده است.',
  ),
  [APP_ERROR_CODES.WP_CRON_DELAYED]: definition(
    APP_ERROR_CODES.WP_CRON_DELAYED,
    'wordpress',
    'warning',
    HttpStatus.OK,
    true,
    'RETRY',
    'اجرای خودکار با تأخیر انجام شد',
    'وظیفه زمان‌بندی‌شده وردپرس دیرتر از زمان مورد انتظار اجرا شده است.',
  ),
  [APP_ERROR_CODES.WP_CACHE_STALE]: definition(
    APP_ERROR_CODES.WP_CACHE_STALE,
    'wordpress',
    'warning',
    HttpStatus.OK,
    true,
    'RETRY_RESOURCE',
    'اطلاعات فروشگاه قدیمی است',
    'پاسخ قدیمی از Cache دریافت شده است.',
  ),

  [APP_ERROR_CODES.WC_NOT_INSTALLED]: definition(
    APP_ERROR_CODES.WC_NOT_INSTALLED,
    'woocommerce',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CHECK_WOOCOMMERCE',
    'ووکامرس نصب نیست',
    'ووکامرس روی این سایت نصب نشده است.',
  ),
  [APP_ERROR_CODES.WC_INACTIVE]: definition(
    APP_ERROR_CODES.WC_INACTIVE,
    'woocommerce',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CHECK_WOOCOMMERCE',
    'ووکامرس غیرفعال است',
    'ووکامرس روی فروشگاه فعال نیست.',
  ),
  [APP_ERROR_CODES.WC_VERSION_UNSUPPORTED]: definition(
    APP_ERROR_CODES.WC_VERSION_UNSUPPORTED,
    'woocommerce',
    'error',
    HttpStatus.PRECONDITION_FAILED,
    false,
    'CHECK_WOOCOMMERCE',
    'نسخه ووکامرس پشتیبانی نمی‌شود',
    'نسخه ووکامرس فروشگاه با افزونه سازگار نیست.',
  ),
  [APP_ERROR_CODES.WC_REST_UNAVAILABLE]: definition(
    APP_ERROR_CODES.WC_REST_UNAVAILABLE,
    'woocommerce',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'CHECK_WOOCOMMERCE',
    'API ووکامرس در دسترس نیست',
    'دسترسی به اطلاعات ووکامرس امکان‌پذیر نیست.',
  ),
  [APP_ERROR_CODES.WC_PERMISSION_DENIED]: definition(
    APP_ERROR_CODES.WC_PERMISSION_DENIED,
    'woocommerce',
    'error',
    HttpStatus.FORBIDDEN,
    false,
    'CHECK_PERMISSIONS',
    'مجوز ووکامرس کافی نیست',
    'حساب متصل‌شده اجازه خواندن این اطلاعات را ندارد.',
  ),
  [APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND]: definition(
    APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND,
    'woocommerce',
    'warning',
    HttpStatus.NOT_FOUND,
    false,
    'NONE',
    'رکورد ووکامرس پیدا نشد',
    'محصول، سفارش یا مشتری موردنظر دیگر در فروشگاه وجود ندارد.',
  ),
  [APP_ERROR_CODES.WC_INVALID_ORDER_STATUS]: definition(
    APP_ERROR_CODES.WC_INVALID_ORDER_STATUS,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'وضعیت سفارش ناشناخته است',
    'وضعیت یکی از سفارش‌ها قابل شناسایی نیست.',
  ),
  [APP_ERROR_CODES.WC_INVALID_PRODUCT_TYPE]: definition(
    APP_ERROR_CODES.WC_INVALID_PRODUCT_TYPE,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'نوع محصول پشتیبانی نمی‌شود',
    'نوع یکی از محصولات در این نسخه پشتیبانی نمی‌شود.',
  ),
  [APP_ERROR_CODES.WC_VARIATION_PARENT_MISSING]: definition(
    APP_ERROR_CODES.WC_VARIATION_PARENT_MISSING,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'محصول اصلی پیدا نشد',
    'محصول متغیر ناقص است و محصول والد آن پیدا نشد.',
  ),
  [APP_ERROR_CODES.WC_CUSTOMER_MISSING]: definition(
    APP_ERROR_CODES.WC_CUSTOMER_MISSING,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'مشتری سفارش پیدا نشد',
    'مشتری مرتبط با یکی از سفارش‌ها در فروشگاه موجود نیست.',
  ),
  [APP_ERROR_CODES.WC_HPOS_INCOMPATIBLE]: definition(
    APP_ERROR_CODES.WC_HPOS_INCOMPATIBLE,
    'woocommerce',
    'critical',
    HttpStatus.PRECONDITION_FAILED,
    false,
    'UPDATE_PLUGIN',
    'ناسازگاری با HPOS',
    'ساختار ذخیره سفارش‌های ووکامرس با نسخه افزونه سازگار نیست.',
  ),
  [APP_ERROR_CODES.WC_PAGINATION_INVALID]: definition(
    APP_ERROR_CODES.WC_PAGINATION_INVALID,
    'woocommerce',
    'warning',
    HttpStatus.BAD_REQUEST,
    true,
    'RETRY_RESOURCE',
    'صفحه اطلاعات نامعتبر است',
    'بخشی از اطلاعات فروشگاه در صفحه درخواستی قابل دریافت نبود.',
  ),
  [APP_ERROR_CODES.WC_DUPLICATE_EXTERNAL_ID]: definition(
    APP_ERROR_CODES.WC_DUPLICATE_EXTERNAL_ID,
    'woocommerce',
    'warning',
    HttpStatus.CONFLICT,
    false,
    'NONE',
    'شناسه تکراری پیدا شد',
    'یک شناسه ووکامرس برای چند رکورد استفاده شده است.',
  ),
  [APP_ERROR_CODES.WC_ORDER_READ_FAILED]: definition(
    APP_ERROR_CODES.WC_ORDER_READ_FAILED,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'خواندن سفارش انجام نشد',
    'یکی از سفارش‌ها قابل خواندن نبود؛ سایر سفارش‌ها ادامه پیدا کردند.',
  ),
  [APP_ERROR_CODES.WC_PRODUCT_READ_FAILED]: definition(
    APP_ERROR_CODES.WC_PRODUCT_READ_FAILED,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'خواندن محصول انجام نشد',
    'یکی از محصولات قابل خواندن نبود؛ سایر محصولات ادامه پیدا کردند.',
  ),
  [APP_ERROR_CODES.WC_CUSTOMER_READ_FAILED]: definition(
    APP_ERROR_CODES.WC_CUSTOMER_READ_FAILED,
    'woocommerce',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'خواندن مشتری انجام نشد',
    'اطلاعات یکی از مشتریان قابل خواندن نبود؛ سایر مشتریان ادامه پیدا کردند.',
  ),

  [APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING]: definition(
    APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'شناسه اصلی موجود نیست',
    'شناسه اصلی یکی از رکوردهای فروشگاه ارسال نشده است.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_JSON]: definition(
    APP_ERROR_CODES.DATA_INVALID_JSON,
    'data',
    'error',
    HttpStatus.BAD_REQUEST,
    false,
    'NONE',
    'ساختار اطلاعات نامعتبر است',
    'اطلاعات دریافتی ساختار JSON معتبری ندارد.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_DATE]: definition(
    APP_ERROR_CODES.DATA_INVALID_DATE,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'تاریخ معتبر نیست',
    'تاریخ یکی از رکوردها قابل پردازش نیست.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_PRICE]: definition(
    APP_ERROR_CODES.DATA_INVALID_PRICE,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'قیمت معتبر نیست',
    'قیمت یکی از محصولات یا سفارش‌ها معتبر نیست.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_TOTAL]: definition(
    APP_ERROR_CODES.DATA_INVALID_TOTAL,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'مبلغ سفارش معتبر نیست',
    'مبلغ نهایی یکی از سفارش‌ها قابل پردازش نیست.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_CURRENCY]: definition(
    APP_ERROR_CODES.DATA_INVALID_CURRENCY,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'واحد پول پشتیبانی نمی‌شود',
    'واحد پول یکی از رکوردها معتبر یا پشتیبانی‌شده نیست.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_EMAIL]: definition(
    APP_ERROR_CODES.DATA_INVALID_EMAIL,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'ایمیل معتبر نیست',
    'ایمیل یکی از مشتریان معتبر نیست.',
  ),
  [APP_ERROR_CODES.DATA_INVALID_PHONE]: definition(
    APP_ERROR_CODES.DATA_INVALID_PHONE,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'شماره تلفن معتبر نیست',
    'شماره تلفن یکی از مشتریان معتبر نیست.',
  ),
  [APP_ERROR_CODES.DATA_RELATION_MISSING]: definition(
    APP_ERROR_CODES.DATA_RELATION_MISSING,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'اطلاعات وابسته پیدا نشد',
    'ارتباط بین سفارش، مشتری یا محصول کامل نیست.',
  ),
  [APP_ERROR_CODES.DATA_DUPLICATE]: definition(
    APP_ERROR_CODES.DATA_DUPLICATE,
    'data',
    'info',
    HttpStatus.OK,
    false,
    'NONE',
    'رکورد تکراری است',
    'این رکورد قبلاً همگام شده و دوباره ذخیره نشد.',
  ),
  [APP_ERROR_CODES.DATA_CONFLICT]: definition(
    APP_ERROR_CODES.DATA_CONFLICT,
    'data',
    'warning',
    HttpStatus.CONFLICT,
    true,
    'RETRY_RESOURCE',
    'نسخه اطلاعات تعارض دارد',
    'نسخه جدید و قبلی رکورد با یکدیگر تعارض دارند.',
  ),
  [APP_ERROR_CODES.DATA_TOO_LARGE]: definition(
    APP_ERROR_CODES.DATA_TOO_LARGE,
    'data',
    'warning',
    HttpStatus.PAYLOAD_TOO_LARGE,
    false,
    'NONE',
    'حجم رکورد زیاد است',
    'حجم اطلاعات یکی از رکوردها بیش از حد مجاز است.',
  ),
  [APP_ERROR_CODES.DATA_UNSUPPORTED_FIELD]: definition(
    APP_ERROR_CODES.DATA_UNSUPPORTED_FIELD,
    'data',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'فیلد پشتیبانی نمی‌شود',
    'یکی از فیلدهای دریافتی در این نسخه پشتیبانی نمی‌شود.',
  ),

  [APP_ERROR_CODES.BACKEND_UNAVAILABLE]: definition(
    APP_ERROR_CODES.BACKEND_UNAVAILABLE,
    'backend',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'سرور ووکاپلاس در دسترس نیست',
    'سرور مرکزی موقتاً در دسترس نیست.',
  ),
  [APP_ERROR_CODES.BACKEND_INTERNAL_ERROR]: definition(
    APP_ERROR_CODES.BACKEND_INTERNAL_ERROR,
    'backend',
    'error',
    HttpStatus.INTERNAL_SERVER_ERROR,
    true,
    'RETRY',
    'خطای پردازش در سرور',
    'سرور هنگام پردازش اطلاعات با خطا روبه‌رو شد.',
  ),
  [APP_ERROR_CODES.BACKEND_VALIDATION_FAILED]: definition(
    APP_ERROR_CODES.BACKEND_VALIDATION_FAILED,
    'backend',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'بخشی از اطلاعات پذیرفته نشد',
    'ساختار بخشی از اطلاعات فروشگاه با قرارداد سرور مطابقت ندارد.',
  ),
  [APP_ERROR_CODES.DB_UNAVAILABLE]: definition(
    APP_ERROR_CODES.DB_UNAVAILABLE,
    'database',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'پایگاه داده در دسترس نیست',
    'ارتباط با پایگاه داده موقتاً برقرار نیست.',
  ),
  [APP_ERROR_CODES.DB_WRITE_FAILED]: definition(
    APP_ERROR_CODES.DB_WRITE_FAILED,
    'database',
    'error',
    HttpStatus.INTERNAL_SERVER_ERROR,
    true,
    'RETRY_RESOURCE',
    'ذخیره اطلاعات انجام نشد',
    'ذخیره بخشی از اطلاعات در پایگاه داده ناموفق بود.',
  ),
  [APP_ERROR_CODES.DB_UNIQUE_CONFLICT]: definition(
    APP_ERROR_CODES.DB_UNIQUE_CONFLICT,
    'database',
    'warning',
    HttpStatus.CONFLICT,
    false,
    'NONE',
    'رکورد تکراری شناسایی شد',
    'رکوردی با همین شناسه قبلاً ذخیره شده است.',
  ),
  [APP_ERROR_CODES.DB_FOREIGN_KEY_CONFLICT]: definition(
    APP_ERROR_CODES.DB_FOREIGN_KEY_CONFLICT,
    'database',
    'error',
    HttpStatus.CONFLICT,
    true,
    'RETRY_RESOURCE',
    'اطلاعات وابسته هنوز ذخیره نشده است',
    'رکورد وابسته باید قبل از این اطلاعات همگام شود.',
  ),
  [APP_ERROR_CODES.DB_DEADLOCK]: definition(
    APP_ERROR_CODES.DB_DEADLOCK,
    'database',
    'warning',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'ذخیره‌سازی موقتاً متوقف شد',
    'به‌دلیل تداخل عملیات پایگاه داده، دوباره تلاش خواهد شد.',
  ),
  [APP_ERROR_CODES.DB_MIGRATION_REQUIRED]: definition(
    APP_ERROR_CODES.DB_MIGRATION_REQUIRED,
    'database',
    'critical',
    HttpStatus.PRECONDITION_FAILED,
    false,
    'CONTACT_SUPPORT',
    'پایگاه داده نیاز به به‌روزرسانی دارد',
    'نسخه پایگاه داده با نسخه سرور هماهنگ نیست.',
  ),
  [APP_ERROR_CODES.TENANT_SCOPE_INVALID]: definition(
    APP_ERROR_CODES.TENANT_SCOPE_INVALID,
    'tenant',
    'critical',
    HttpStatus.FORBIDDEN,
    false,
    'CONTACT_SUPPORT',
    'فروشگاه قابل شناسایی نیست',
    'مالک یا محدوده سایت برای این عملیات معتبر نیست.',
  ),

  [APP_ERROR_CODES.QUEUE_UNAVAILABLE]: definition(
    APP_ERROR_CODES.QUEUE_UNAVAILABLE,
    'queue',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'CHECK_QUEUE',
    'صف همگام‌سازی در دسترس نیست',
    'سرویس صف موقتاً پاسخ‌گو نیست.',
  ),
  [APP_ERROR_CODES.QUEUE_DISABLED]: definition(
    APP_ERROR_CODES.QUEUE_DISABLED,
    'queue',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CHECK_QUEUE',
    'همگام‌سازی خودکار غیرفعال است',
    'صف همگام‌سازی روی سرور فعال نیست.',
  ),
  [APP_ERROR_CODES.QUEUE_FULL]: definition(
    APP_ERROR_CODES.QUEUE_FULL,
    'queue',
    'warning',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'صف همگام‌سازی شلوغ است',
    'تعداد درخواست‌های در انتظار زیاد است؛ درخواست شما در صف باقی می‌ماند.',
  ),
  [APP_ERROR_CODES.REDIS_UNAVAILABLE]: definition(
    APP_ERROR_CODES.REDIS_UNAVAILABLE,
    'queue',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'CHECK_QUEUE',
    'سرویس پردازش پس‌زمینه در دسترس نیست',
    'ارتباط با Redis برقرار نیست.',
  ),
  [APP_ERROR_CODES.WORKER_OFFLINE]: definition(
    APP_ERROR_CODES.WORKER_OFFLINE,
    'queue',
    'critical',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'CHECK_QUEUE',
    'پردازشگر همگام‌سازی فعال نیست',
    'Worker همگام‌سازی در حال اجرا نیست.',
  ),
  [APP_ERROR_CODES.JOB_TIMEOUT]: definition(
    APP_ERROR_CODES.JOB_TIMEOUT,
    'sync',
    'error',
    HttpStatus.GATEWAY_TIMEOUT,
    true,
    'RETRY_RESOURCE',
    'همگام‌سازی در زمان مقرر تمام نشد',
    'پردازش این بخش بیش از زمان مجاز طول کشید.',
  ),
  [APP_ERROR_CODES.JOB_LOCKED]: definition(
    APP_ERROR_CODES.JOB_LOCKED,
    'sync',
    'info',
    HttpStatus.CONFLICT,
    true,
    'RETRY',
    'همگام‌سازی دیگری در حال اجراست',
    'برای این فروشگاه یک عملیات همگام‌سازی فعال وجود دارد.',
  ),
  [APP_ERROR_CODES.JOB_RETRY_EXHAUSTED]: definition(
    APP_ERROR_CODES.JOB_RETRY_EXHAUSTED,
    'sync',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    false,
    'CONTACT_SUPPORT',
    'تلاش‌های مجدد ناموفق بود',
    'پس از چند تلاش، همگام‌سازی این بخش کامل نشد.',
  ),
  [APP_ERROR_CODES.CIRCUIT_OPEN]: definition(
    APP_ERROR_CODES.CIRCUIT_OPEN,
    'sync',
    'warning',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'ارتباط موقتاً متوقف شده است',
    'به‌دلیل خطاهای متوالی، ارتباط برای مدت کوتاهی متوقف شده است.',
  ),
  [APP_ERROR_CODES.JOB_STALE]: definition(
    APP_ERROR_CODES.JOB_STALE,
    'sync',
    'error',
    HttpStatus.INTERNAL_SERVER_ERROR,
    true,
    'RETRY_RESOURCE',
    'همگام‌سازی بدون نتیجه مانده است',
    'اجرای قبلی بدون ثبت نتیجه نهایی متوقف شده است.',
  ),
  [APP_ERROR_CODES.SYNC_PARTIAL_SUCCESS]: definition(
    APP_ERROR_CODES.SYNC_PARTIAL_SUCCESS,
    'sync',
    'warning',
    HttpStatus.MULTI_STATUS,
    true,
    'RETRY_RESOURCE',
    'همگام‌سازی با هشدار انجام شد',
    'بخشی از اطلاعات همگام شد و بخشی نیاز به تلاش مجدد دارد.',
  ),
  [APP_ERROR_CODES.SYNC_NOTHING_TO_PROCESS]: definition(
    APP_ERROR_CODES.SYNC_NOTHING_TO_PROCESS,
    'sync',
    'info',
    HttpStatus.OK,
    false,
    'NONE',
    'اطلاعات جدیدی وجود ندارد',
    'رکورد جدید یا تغییرکرده‌ای برای همگام‌سازی پیدا نشد.',
  ),
  [APP_ERROR_CODES.SYNC_RESOURCE_FAILED]: definition(
    APP_ERROR_CODES.SYNC_RESOURCE_FAILED,
    'sync',
    'error',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY_RESOURCE',
    'همگام‌سازی یک بخش ناموفق بود',
    'یکی از بخش‌های اطلاعات فروشگاه همگام نشد.',
  ),
  [APP_ERROR_CODES.SYNC_PAGE_FAILED]: definition(
    APP_ERROR_CODES.SYNC_PAGE_FAILED,
    'sync',
    'warning',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY_RESOURCE',
    'دریافت بخشی از اطلاعات ناموفق بود',
    'یکی از صفحات اطلاعات دریافت یا ذخیره نشد.',
  ),
  [APP_ERROR_CODES.SYNC_CANCELLED]: definition(
    APP_ERROR_CODES.SYNC_CANCELLED,
    'sync',
    'warning',
    HttpStatus.CONFLICT,
    false,
    'NONE',
    'همگام‌سازی متوقف شد',
    'عملیات همگام‌سازی پیش از تکمیل متوقف شد.',
  ),

  [APP_ERROR_CODES.LOYALTY_TIER_OVERLAP]: definition(
    APP_ERROR_CODES.LOYALTY_TIER_OVERLAP,
    'loyalty',
    'warning',
    HttpStatus.BAD_REQUEST,
    false,
    'NONE',
    'بازه سطح‌ها تداخل دارد',
    'بازه امتیازی این سطح با سطح دیگری تداخل دارد.',
  ),
  [APP_ERROR_CODES.LOYALTY_TIER_NOT_FOUND]: definition(
    APP_ERROR_CODES.LOYALTY_TIER_NOT_FOUND,
    'loyalty',
    'warning',
    HttpStatus.NOT_FOUND,
    false,
    'NONE',
    'سطح پیدا نشد',
    'سطح عضویت انتخاب‌شده وجود ندارد.',
  ),
  [APP_ERROR_CODES.LOYALTY_INVALID_RANGE]: definition(
    APP_ERROR_CODES.LOYALTY_INVALID_RANGE,
    'loyalty',
    'warning',
    HttpStatus.BAD_REQUEST,
    false,
    'NONE',
    'بازه امتیاز معتبر نیست',
    'امتیاز پایان نمی‌تواند کمتر از امتیاز شروع باشد.',
  ),
  [APP_ERROR_CODES.LOYALTY_INVALID_DISCOUNT]: definition(
    APP_ERROR_CODES.LOYALTY_INVALID_DISCOUNT,
    'loyalty',
    'warning',
    HttpStatus.BAD_REQUEST,
    false,
    'NONE',
    'درصد تخفیف معتبر نیست',
    'درصد تخفیف باید بیشتر از صفر و حداکثر ۱۰۰ باشد.',
  ),
  [APP_ERROR_CODES.LOYALTY_CONFIG_NOT_SYNCED]: definition(
    APP_ERROR_CODES.LOYALTY_CONFIG_NOT_SYNCED,
    'loyalty',
    'error',
    HttpStatus.CONFLICT,
    true,
    'RETRY_RESOURCE',
    'تنظیمات باشگاه منتقل نشده است',
    'تنظیمات جدید هنوز به افزونه فروشگاه نرسیده است.',
  ),
  [APP_ERROR_CODES.LOYALTY_CONFIG_STALE]: definition(
    APP_ERROR_CODES.LOYALTY_CONFIG_STALE,
    'loyalty',
    'warning',
    HttpStatus.OK,
    true,
    'RETRY_RESOURCE',
    'تنظیمات باشگاه قدیمی است',
    'افزونه هنوز از نسخه قبلی تنظیمات استفاده می‌کند.',
  ),
  [APP_ERROR_CODES.LOYALTY_DISCOUNT_CONFLICT]: definition(
    APP_ERROR_CODES.LOYALTY_DISCOUNT_CONFLICT,
    'loyalty',
    'warning',
    HttpStatus.CONFLICT,
    false,
    'NONE',
    'تخفیف‌ها با هم تداخل دارند',
    'تخفیف عضویت با تخفیف یا کوپن دیگری قابل ترکیب نیست.',
  ),
  [APP_ERROR_CODES.LOYALTY_CUSTOMER_TIER_UNKNOWN]: definition(
    APP_ERROR_CODES.LOYALTY_CUSTOMER_TIER_UNKNOWN,
    'loyalty',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    true,
    'RETRY_RESOURCE',
    'سطح مشتری مشخص نیست',
    'سطح عضویت این مشتری از روی امتیازهای فعلی قابل تشخیص نیست.',
  ),
  [APP_ERROR_CODES.LOYALTY_DOUBLE_GRANT_BLOCKED]: definition(
    APP_ERROR_CODES.LOYALTY_DOUBLE_GRANT_BLOCKED,
    'loyalty',
    'info',
    HttpStatus.OK,
    false,
    'NONE',
    'پاداش تکراری اعمال نشد',
    'این پاداش یا امتیاز قبلاً ثبت شده است.',
  ),

  [APP_ERROR_CODES.SMS_PROVIDER_UNAVAILABLE]: definition(
    APP_ERROR_CODES.SMS_PROVIDER_UNAVAILABLE,
    'messaging',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'سامانه پیامک در دسترس نیست',
    'ارائه‌دهنده پیامک موقتاً پاسخ‌گو نیست.',
  ),
  [APP_ERROR_CODES.SMS_INSUFFICIENT_CREDIT]: definition(
    APP_ERROR_CODES.SMS_INSUFFICIENT_CREDIT,
    'messaging',
    'warning',
    HttpStatus.PAYMENT_REQUIRED,
    false,
    'NONE',
    'اعتبار پیامک کافی نیست',
    'برای ارسال پیامک اعتبار کافی وجود ندارد.',
  ),
  [APP_ERROR_CODES.SMS_INVALID_RECIPIENT]: definition(
    APP_ERROR_CODES.SMS_INVALID_RECIPIENT,
    'messaging',
    'warning',
    HttpStatus.UNPROCESSABLE_ENTITY,
    false,
    'NONE',
    'شماره گیرنده معتبر نیست',
    'شماره تلفن گیرنده قابل ارسال نیست.',
  ),
  [APP_ERROR_CODES.SMS_DELIVERY_FAILED]: definition(
    APP_ERROR_CODES.SMS_DELIVERY_FAILED,
    'messaging',
    'warning',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY',
    'پیامک تحویل نشد',
    'ارسال پیامک برای یکی از گیرندگان ناموفق بود.',
  ),
  [APP_ERROR_CODES.MESSAGING_OPTED_OUT]: definition(
    APP_ERROR_CODES.MESSAGING_OPTED_OUT,
    'messaging',
    'info',
    HttpStatus.OK,
    false,
    'NONE',
    'گیرنده لغو عضویت کرده است',
    'این مشتری دریافت پیام‌های تبلیغاتی را غیرفعال کرده است.',
  ),

  [APP_ERROR_CODES.WALLET_INSUFFICIENT_BALANCE]: definition(
    APP_ERROR_CODES.WALLET_INSUFFICIENT_BALANCE,
    'wallet',
    'warning',
    HttpStatus.PAYMENT_REQUIRED,
    false,
    'NONE',
    'موجودی کیف پول کافی نیست',
    'موجودی برای انجام این عملیات کافی نیست.',
  ),
  [APP_ERROR_CODES.WALLET_TRANSACTION_FAILED]: definition(
    APP_ERROR_CODES.WALLET_TRANSACTION_FAILED,
    'wallet',
    'error',
    HttpStatus.INTERNAL_SERVER_ERROR,
    true,
    'RETRY',
    'تراکنش کیف پول انجام نشد',
    'ثبت تراکنش کیف پول ناموفق بود.',
  ),
  [APP_ERROR_CODES.PAYMENT_PROVIDER_UNAVAILABLE]: definition(
    APP_ERROR_CODES.PAYMENT_PROVIDER_UNAVAILABLE,
    'payment',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'درگاه پرداخت در دسترس نیست',
    'ارائه‌دهنده پرداخت موقتاً پاسخ‌گو نیست.',
  ),
  [APP_ERROR_CODES.PAYMENT_VERIFICATION_FAILED]: definition(
    APP_ERROR_CODES.PAYMENT_VERIFICATION_FAILED,
    'payment',
    'error',
    HttpStatus.BAD_GATEWAY,
    false,
    'CONTACT_SUPPORT',
    'پرداخت تأیید نشد',
    'نتیجه پرداخت توسط درگاه تأیید نشد.',
  ),

  [APP_ERROR_CODES.AI_PROVIDER_UNAVAILABLE]: definition(
    APP_ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
    'ai',
    'error',
    HttpStatus.SERVICE_UNAVAILABLE,
    true,
    'RETRY',
    'سرویس هوش مصنوعی در دسترس نیست',
    'ارائه‌دهنده هوش مصنوعی موقتاً پاسخ‌گو نیست.',
  ),
  [APP_ERROR_CODES.AI_INSUFFICIENT_CREDIT]: definition(
    APP_ERROR_CODES.AI_INSUFFICIENT_CREDIT,
    'ai',
    'warning',
    HttpStatus.PAYMENT_REQUIRED,
    false,
    'NONE',
    'اعتبار هوش مصنوعی کافی نیست',
    'برای انجام این درخواست اعتبار کافی وجود ندارد.',
  ),
  [APP_ERROR_CODES.AI_INVALID_RESPONSE]: definition(
    APP_ERROR_CODES.AI_INVALID_RESPONSE,
    'ai',
    'error',
    HttpStatus.BAD_GATEWAY,
    true,
    'RETRY',
    'پاسخ هوش مصنوعی نامعتبر است',
    'پاسخ ارائه‌دهنده قابل پردازش نبود.',
  ),
};

export function getAppErrorDefinition(code: AppErrorCode): AppErrorDefinition {
  return APP_ERROR_CATALOG[code] ?? APP_ERROR_CATALOG[APP_ERROR_CODES.UNKNOWN];
}

/**
 * Removes fields that must never be exposed to clients.
 * Raw stack, token, secret, SQL and environment values belong only in protected logs.
 */
export function sanitizeErrorDetails(
  details?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!details) return undefined;

  const blockedKeys = [
    'authorization',
    'token',
    'accessToken',
    'refreshToken',
    'jwt',
    'secret',
    'password',
    'apiKey',
    'stack',
    'sql',
    'query',
    'env',
  ];

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(details)) {
    if (
      blockedKeys.some((blocked) =>
        key.toLowerCase().includes(blocked.toLowerCase()),
      )
    ) {
      continue;
    }
    sanitized[key] = value;
  }

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

export function buildAppError(
  code: AppErrorCode,
  context: AppErrorContext = {},
  overrides: Partial<
    Pick<
      AppErrorDefinition,
      | 'userTitle'
      | 'userMessage'
      | 'suggestedAction'
      | 'httpStatus'
      | 'retryable'
      | 'actionCode'
      | 'severity'
    >
  > = {},
): AppErrorPayload {
  const base = getAppErrorDefinition(code);

  return {
    ...base,
    ...overrides,
    code,
    source: context.source ?? 'backend',
    resource: context.resource,
    runId: context.runId,
    requestId: context.requestId,
    recordId: context.recordId,
    rawCode: context.rawCode,
    httpStatus: context.httpStatus ?? overrides.httpStatus ?? base.httpStatus,
    attempt: context.attempt,
    details: sanitizeErrorDetails(context.details),
    occurredAt: context.occurredAt ?? new Date().toISOString(),
  };
}

export function throwAppError(
  code: AppErrorCode,
  context: AppErrorContext = {},
  overrides: Partial<
    Pick<
      AppErrorDefinition,
      | 'userTitle'
      | 'userMessage'
      | 'suggestedAction'
      | 'httpStatus'
      | 'retryable'
      | 'actionCode'
      | 'severity'
    >
  > = {},
): never {
  const payload = buildAppError(code, context, overrides);
  throw new HttpException(payload, payload.httpStatus);
}

export function isAppErrorCode(value: unknown): value is AppErrorCode {
  return typeof value === 'string' && value in APP_ERROR_CATALOG;
}

export function mapHttpStatusToErrorCode(status?: number): AppErrorCode {
  switch (status) {
    case 400:
      return APP_ERROR_CODES.VALIDATION_FAILED;
    case 401:
      return APP_ERROR_CODES.AUTH_TOKEN_INVALID;
    case 403:
      return APP_ERROR_CODES.AUTH_PERMISSION_DENIED;
    case 404:
      return APP_ERROR_CODES.NOT_FOUND;
    case 405:
      return APP_ERROR_CODES.NETWORK_METHOD_NOT_ALLOWED;
    case 408:
      return APP_ERROR_CODES.NETWORK_TIMEOUT;
    case 409:
      return APP_ERROR_CODES.CONFLICT;
    case 413:
      return APP_ERROR_CODES.NETWORK_PAYLOAD_TOO_LARGE;
    case 422:
      return APP_ERROR_CODES.BACKEND_VALIDATION_FAILED;
    case 429:
      return APP_ERROR_CODES.RATE_LIMITED;
    case 500:
      return APP_ERROR_CODES.BACKEND_INTERNAL_ERROR;
    case 502:
      return APP_ERROR_CODES.NETWORK_PROXY_ERROR;
    case 503:
      return APP_ERROR_CODES.NETWORK_SERVICE_UNAVAILABLE;
    case 504:
      return APP_ERROR_CODES.NETWORK_GATEWAY_TIMEOUT;
    default:
      return APP_ERROR_CODES.UNKNOWN;
  }
}

const WP_ERROR_CODE_MAP: Record<string, AppErrorCode> = {
  http_request_failed: APP_ERROR_CODES.NETWORK_CONNECTION_REFUSED,
  http_request_not_executed: APP_ERROR_CODES.NETWORK_TIMEOUT,
  rest_no_route: APP_ERROR_CODES.WP_REST_NO_ROUTE,
  rest_forbidden: APP_ERROR_CODES.AUTH_PERMISSION_DENIED,
  rest_cannot_view: APP_ERROR_CODES.AUTH_PERMISSION_DENIED,
  rest_cookie_invalid_nonce: APP_ERROR_CODES.AUTH_NONCE_EXPIRED,
  rest_not_logged_in: APP_ERROR_CODES.AUTH_TOKEN_INVALID,
  rest_invalid_param: APP_ERROR_CODES.VALIDATION_FAILED,
  rest_missing_callback_param: APP_ERROR_CODES.VALIDATION_FAILED,
  rest_invalid_json: APP_ERROR_CODES.NETWORK_INVALID_JSON,
  rest_post_invalid_id: APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND,
  incorrect_password: APP_ERROR_CODES.AUTH_TOKEN_INVALID,
  invalid_username: APP_ERROR_CODES.AUTH_TOKEN_INVALID,
  woocaplus_token_missing: APP_ERROR_CODES.AUTH_TOKEN_MISSING,
  woocaplus_token_invalid: APP_ERROR_CODES.AUTH_TOKEN_INVALID,
  woocaplus_token_expired: APP_ERROR_CODES.AUTH_TOKEN_EXPIRED,
  woocaplus_site_mismatch: APP_ERROR_CODES.AUTH_SITE_MISMATCH,
  woocaplus_signature_invalid: APP_ERROR_CODES.AUTH_SIGNATURE_INVALID,
};

const WOO_ERROR_CODE_MAP: Record<string, AppErrorCode> = {
  woocommerce_rest_cannot_view: APP_ERROR_CODES.WC_PERMISSION_DENIED,
  woocommerce_rest_cannot_create: APP_ERROR_CODES.WC_PERMISSION_DENIED,
  woocommerce_rest_cannot_edit: APP_ERROR_CODES.WC_PERMISSION_DENIED,
  woocommerce_rest_cannot_delete: APP_ERROR_CODES.WC_PERMISSION_DENIED,
  woocommerce_rest_invalid_id: APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND,
  woocommerce_rest_product_invalid_id: APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND,
  woocommerce_rest_order_invalid_id: APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND,
  woocommerce_rest_customer_invalid_id: APP_ERROR_CODES.WC_RESOURCE_NOT_FOUND,
  woocommerce_rest_invalid_page_number: APP_ERROR_CODES.WC_PAGINATION_INVALID,
  woocommerce_rest_invalid_order_status:
    APP_ERROR_CODES.WC_INVALID_ORDER_STATUS,
  woocommerce_rest_invalid_product_type:
    APP_ERROR_CODES.WC_INVALID_PRODUCT_TYPE,
  woocommerce_rest_authentication_error: APP_ERROR_CODES.AUTH_TOKEN_INVALID,
  woocommerce_rest_invalid_nonce: APP_ERROR_CODES.AUTH_NONCE_EXPIRED,
  woocommerce_rest_invalid_param: APP_ERROR_CODES.VALIDATION_FAILED,
};

export interface ExternalErrorLike {
  code?: unknown;
  message?: unknown;
  status?: unknown;
  data?: unknown;
  response?: {
    status?: unknown;
    data?: unknown;
  };
  cause?: unknown;
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function numberValue(value: unknown): number | undefined {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined;
}

function detectNetworkCode(
  rawCode?: string,
  rawMessage?: string,
): AppErrorCode | undefined {
  const text = `${rawCode ?? ''} ${rawMessage ?? ''}`.toLowerCase();

  if (
    /timeout|timed out|etimedout|econnaborted|err_bad_response.*timeout|curl error 28/.test(
      text,
    )
  )
    return APP_ERROR_CODES.NETWORK_TIMEOUT;
  if (
    /econnrefused|econnreset|socket hang up|connection refused|curl error 7/.test(
      text,
    )
  )
    return APP_ERROR_CODES.NETWORK_CONNECTION_REFUSED;
  if (
    /enotfound|name or service not known|could not resolve host|curl error 6/.test(
      text,
    )
  )
    return APP_ERROR_CODES.NETWORK_DNS_FAILED;
  if (
    /ssl|certificate|cert_has_expired|self_signed_cert|unable_to_verify_leaf_signature|curl error 60/.test(
      text,
    )
  )
    return APP_ERROR_CODES.NETWORK_SSL_FAILED;
  if (
    /too many redirects|err_fr_too_many_redirects|redirect loop|curl error 47/.test(
      text,
    )
  )
    return APP_ERROR_CODES.NETWORK_REDIRECT_LOOP;
  if (/allowed memory size|memory exhausted/.test(text))
    return APP_ERROR_CODES.WP_MEMORY_EXHAUSTED;
  if (/maximum execution time|execution time exceeded/.test(text))
    return APP_ERROR_CODES.WP_EXECUTION_TIMEOUT;
  if (/fatal error|uncaught error|parse error/.test(text))
    return APP_ERROR_CODES.WP_FATAL_ERROR;
  if (
    /mod_security|modsecurity|wordfence|cloudflare.*blocked|access denied/.test(
      text,
    )
  )
    return APP_ERROR_CODES.WP_SECURITY_BLOCKED;

  return undefined;
}

export function resolveExternalErrorCode(error: unknown): AppErrorCode {
  if (!error || typeof error !== 'object') return APP_ERROR_CODES.UNKNOWN;

  const candidate = error as ExternalErrorLike;
  const responseData = objectValue(candidate.response?.data);
  const directData = objectValue(candidate.data);
  const nestedError =
    objectValue(responseData?.error) ?? objectValue(directData?.error);
  const rawCode =
    stringValue(candidate.code) ??
    stringValue(responseData?.code) ??
    stringValue(directData?.code) ??
    stringValue(nestedError?.code);
  const rawMessage =
    stringValue(candidate.message) ??
    stringValue(responseData?.message) ??
    stringValue(directData?.message) ??
    stringValue(nestedError?.userMessage) ??
    stringValue(nestedError?.message);

  if (rawCode && isAppErrorCode(rawCode)) return rawCode;
  if (rawCode && WP_ERROR_CODE_MAP[rawCode]) return WP_ERROR_CODE_MAP[rawCode];
  if (rawCode && WOO_ERROR_CODE_MAP[rawCode])
    return WOO_ERROR_CODE_MAP[rawCode];

  const networkCode = detectNetworkCode(rawCode, rawMessage);
  if (networkCode) return networkCode;

  const responseStatus = numberValue(candidate.response?.status);
  const directStatus = numberValue(candidate.status);
  const nestedStatus =
    numberValue(responseData?.status) ??
    numberValue(objectValue(responseData?.data)?.status) ??
    numberValue(directData?.status) ??
    numberValue(objectValue(directData?.data)?.status) ??
    numberValue(nestedError?.httpStatus) ??
    numberValue(nestedError?.statusCode);

  return mapHttpStatusToErrorCode(
    responseStatus ?? directStatus ?? nestedStatus,
  );
}

export function normalizeExternalError(
  error: unknown,
  context: AppErrorContext = {},
): AppErrorPayload {
  const code = resolveExternalErrorCode(error);
  const candidate =
    error && typeof error === 'object'
      ? (error as ExternalErrorLike)
      : undefined;

  const responseData = candidate
    ? objectValue(candidate.response?.data)
    : undefined;
  const directData = candidate ? objectValue(candidate.data) : undefined;
  const nestedError =
    objectValue(responseData?.error) ?? objectValue(directData?.error);
  const rawCode = candidate
    ? (stringValue(candidate.code) ??
      stringValue(responseData?.code) ??
      stringValue(directData?.code) ??
      stringValue(nestedError?.code))
    : undefined;
  const rawMessage = candidate
    ? (stringValue(candidate.message) ??
      stringValue(responseData?.message) ??
      stringValue(directData?.message) ??
      stringValue(nestedError?.userMessage) ??
      stringValue(nestedError?.message))
    : undefined;
  const httpStatus = candidate
    ? (numberValue(candidate.response?.status) ??
      numberValue(candidate.status) ??
      numberValue(nestedError?.httpStatus) ??
      numberValue(nestedError?.statusCode))
    : undefined;

  return buildAppError(code, {
    ...context,
    rawCode: context.rawCode ?? rawCode,
    rawMessage: context.rawMessage ?? rawMessage,
    httpStatus: context.httpStatus ?? httpStatus,
  });
}

export type SyncRunStatus =
  | 'queued'
  | 'running'
  | 'success'
  | 'partial_success'
  | 'failed'
  | 'retrying'
  | 'cancelled'
  | 'stale';

export type SyncResourceStatus =
  | 'not_started'
  | 'queued'
  | 'running'
  | 'success'
  | 'partial_success'
  | 'failed'
  | 'skipped';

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

export function calculateSyncRunSummary(
  resources: SyncResourceResult[],
): SyncRunSummary {
  const total = resources.reduce(
    (sum, item) => sum + Math.max(0, item.total),
    0,
  );
  const processed = resources.reduce(
    (sum, item) => sum + Math.max(0, item.processed),
    0,
  );
  const succeeded = resources.reduce(
    (sum, item) => sum + Math.max(0, item.succeeded),
    0,
  );
  const failed = resources.reduce(
    (sum, item) => sum + Math.max(0, item.failed),
    0,
  );
  const skipped = resources.reduce(
    (sum, item) => sum + Math.max(0, item.skipped),
    0,
  );

  const successfulResources = resources
    .filter((item) => item.status === 'success')
    .map((item) => item.resource);
  const failedResources = resources
    .filter((item) => item.status === 'failed')
    .map((item) => item.resource);
  const partialResources = resources
    .filter((item) => item.status === 'partial_success')
    .map((item) => item.resource);
  const retryableResources = resources
    .filter((item) =>
      (item.errors ?? []).some((entry) => entry.error.retryable),
    )
    .map((item) => item.resource);

  const hasRunning = resources.some((item) => item.status === 'running');
  const hasQueued = resources.some((item) => item.status === 'queued');
  const hasSuccess = successfulResources.length > 0 || succeeded > 0;
  const hasFailure =
    failedResources.length > 0 || partialResources.length > 0 || failed > 0;

  let status: SyncRunStatus;
  let userTitle: string;
  let userMessage: string;

  if (hasRunning) {
    status = 'running';
    userTitle = 'همگام‌سازی در حال انجام است';
    userMessage = `${processed} از ${total} مورد بررسی شده است.`;
  } else if (hasQueued) {
    status = 'queued';
    userTitle = 'همگام‌سازی در صف است';
    userMessage = 'درخواست ثبت شده و به‌زودی پردازش می‌شود.';
  } else if (hasSuccess && hasFailure) {
    status = 'partial_success';
    userTitle = 'همگام‌سازی با هشدار انجام شد';
    userMessage = `${succeeded} مورد با موفقیت همگام شد و ${failed} مورد خطا داشت.`;
  } else if (hasFailure) {
    status = 'failed';
    userTitle = 'همگام‌سازی انجام نشد';
    userMessage = `${failed || total} مورد همگام نشد. جزئیات هر بخش را بررسی کنید.`;
  } else {
    status = 'success';
    userTitle = 'همگام‌سازی کامل شد';
    userMessage = `${succeeded} مورد با موفقیت همگام شد.`;
  }

  return {
    status,
    userTitle,
    userMessage,
    total,
    processed,
    succeeded,
    failed,
    skipped,
    successfulResources,
    failedResources,
    partialResources,
    retryableResources: [...new Set(retryableResources)],
  };
}

export interface StandardApiErrorResponse {
  success: false;
  error: AppErrorPayload;
}

export function errorResponse(
  code: AppErrorCode,
  context: AppErrorContext = {},
  overrides: Partial<
    Pick<
      AppErrorDefinition,
      | 'userTitle'
      | 'userMessage'
      | 'suggestedAction'
      | 'httpStatus'
      | 'retryable'
      | 'actionCode'
      | 'severity'
    >
  > = {},
): StandardApiErrorResponse {
  return {
    success: false,
    error: buildAppError(code, context, overrides),
  };
}

/**
 * Usage examples:
 *
 * throwAppError(APP_ERROR_CODES.AUTH_TOKEN_INVALID, {
 *   source: 'plugin',
 *   requestId,
 * });
 *
 * return errorResponse(APP_ERROR_CODES.WC_PRODUCT_READ_FAILED, {
 *   source: 'woocommerce',
 *   resource: 'products',
 *   recordId: productId,
 *   runId,
 * });
 *
 * const normalized = normalizeExternalError(error, {
 *   source: 'wordpress',
 *   resource: 'orders',
 *   runId,
 * });
 */
