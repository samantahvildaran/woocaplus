import {
  forwardRef,
  HttpException,
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import * as https from 'https';
import { PluginService } from '../plugin/plugin.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { OrderLineItemsService } from '../club-analytics/order-line-items.service';
import { Customer } from '../customers/entities/customer.entity';
import { Order, OrderStatus } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { normalizeIranProvince } from '../common/utils/iran-province.util';
import { normalizeIranMobile } from '../common/utils/iran-mobile.util';
import {
  APP_ERROR_CODES,
  AppErrorContext,
  AppErrorPayload,
  SyncRecordError,
  SyncResource,
  SyncResourceResult,
  SyncRunStatus,
  SyncRunSummary,
  buildAppError,
  calculateSyncRunSummary,
  isAppErrorCode,
  normalizeExternalError,
  throwAppError,
} from '../common/errors/app-error-catalog';

interface PersistenceResult {
  created: number;
  updated: number;
  total: number;
  succeeded: number;
  failed: number;
  skipped: number;
  errors: SyncRecordError[];
}

export interface SyncExecutionResult {
  success: boolean;
  status: SyncRunStatus;
  userTitle: string;
  message: string;
  siteUrl: string | null;
  queued: false;
  resources: SyncResourceResult[];
  summary: SyncRunSummary;
  error?: AppErrorPayload;
}

export interface AutoSyncSiteResult {
  siteUrl: string | null;
  status: SyncRunStatus | 'skipped';
  success: boolean;
  message: string;
  resources?: SyncResourceResult[];
  summary?: SyncRunSummary;
  error?: AppErrorPayload;
}

export interface AutoSyncResult {
  success: boolean;
  status: 'success' | 'partial_success' | 'failed' | 'skipped' | 'running';
  message: string;
  sites: AutoSyncSiteResult[];
}

@Injectable()
export class SyncService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SyncService.name);
  private autoSyncRunning = false;

  constructor(
    private readonly httpService: HttpService,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    private readonly pluginService: PluginService,
    @Inject(forwardRef(() => LoyaltyService))
    private readonly loyaltyService: LoyaltyService,
    private readonly orderLineItems: OrderLineItemsService,
  ) {}

  onApplicationBootstrap(): void {
    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.LEGACY_SYNC_ENABLED === 'true'
    ) {
      this.logger.warn(
        'Development legacy sync is enabled because no local Redis worker is configured',
      );
      setTimeout(() => void this.handleAutoSync(), 1000).unref();
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleAutoSync(requestId?: string): Promise<AutoSyncResult> {
    if (process.env.LEGACY_SYNC_ENABLED !== 'true') {
      return {
        success: true,
        status: 'skipped',
        message:
          'همگام‌سازی Legacy غیرفعال است و پردازش از طریق صف انجام می‌شود.',
        sites: [],
      };
    }

    if (this.autoSyncRunning) {
      const error = buildAppError(APP_ERROR_CODES.JOB_LOCKED, {
        source: 'backend',
        requestId,
      });
      return {
        success: false,
        status: 'running',
        message: error.userMessage,
        sites: [],
      };
    }

    this.autoSyncRunning = true;
    this.logger.log('Starting auto sync');

    try {
      const tokens = await this.pluginService.getAllActiveTokens();

      if (!tokens.length) {
        return {
          success: true,
          status: 'success',
          message: 'فروشگاه فعالی برای همگام‌سازی پیدا نشد.',
          sites: [],
        };
      }

      const sites: AutoSyncSiteResult[] = [];

      for (const apiToken of tokens) {
        if (!apiToken.siteUrl) {
          const error = buildAppError(APP_ERROR_CODES.AUTH_SITE_MISMATCH, {
            source: 'plugin',
            requestId,
          });
          sites.push({
            siteUrl: null,
            status: 'failed',
            success: false,
            message: error.userMessage,
            error,
          });
          await this.pluginService.deleteToken(apiToken.id);
          continue;
        }

        try {
          const result = await this.syncViaJwtDetailed(apiToken, requestId);
          sites.push({
            siteUrl: result.siteUrl,
            status: result.status,
            success: result.success,
            message: result.message,
            resources: result.resources,
            summary: result.summary,
            error: result.error,
          });
        } catch (error) {
          const normalized = this.toAppError(error, {
            source: 'plugin',
            requestId,
          });
          sites.push({
            siteUrl: this.normalizeSiteUrl(apiToken.siteUrl) || null,
            status: 'failed',
            success: false,
            message: normalized.userMessage,
            error: normalized,
          });
        }
      }

      const succeeded = sites.filter(
        (site) => site.status === 'success',
      ).length;
      const partial = sites.filter(
        (site) => site.status === 'partial_success',
      ).length;
      const failed = sites.filter((site) => site.status === 'failed').length;

      if (failed === sites.length) {
        return {
          success: false,
          status: 'failed',
          message: 'همگام‌سازی هیچ‌یک از فروشگاه‌ها کامل نشد.',
          sites,
        };
      }

      if (partial > 0 || failed > 0) {
        return {
          success: true,
          status: 'partial_success',
          message: `${succeeded} فروشگاه کامل شد و ${partial + failed} فروشگاه نیاز به بررسی دارد.`,
          sites,
        };
      }

      return {
        success: true,
        status: 'success',
        message: `همگام‌سازی ${succeeded} فروشگاه کامل شد.`,
        sites,
      };
    } catch (error) {
      const normalized = this.toAppError(error, {
        source: 'backend',
        requestId,
      });
      this.logger.error(
        `Auto sync failed code=${normalized.code}`,
        error instanceof Error ? error.stack : undefined,
      );
      return {
        success: false,
        status: 'failed',
        message: normalized.userMessage,
        sites: [
          {
            siteUrl: null,
            status: 'failed',
            success: false,
            message: normalized.userMessage,
            error: normalized,
          },
        ],
      };
    } finally {
      this.autoSyncRunning = false;
    }
  }

  async syncForUser(
    userId: string,
    requestId?: string,
  ): Promise<SyncExecutionResult> {
    this.logger.log(`Manual sync requested for user ${userId}`);
    const apiToken = await this.pluginService.getActiveToken(userId);

    if (!apiToken?.siteUrl) {
      throwAppError(APP_ERROR_CODES.AUTH_TOKEN_MISSING, {
        source: 'plugin',
        requestId,
      });
    }

    return this.syncViaJwtDetailed(apiToken, requestId);
  }

  /** Backward-compatible boolean wrapper for legacy callers. */
  async syncViaJwt(apiToken: any): Promise<boolean> {
    const result = await this.syncViaJwtDetailed(apiToken);
    return result.success;
  }

  async syncViaJwtDetailed(
    apiToken: any,
    requestId?: string,
  ): Promise<SyncExecutionResult> {
    const siteUrl = this.normalizeSiteUrl(apiToken?.siteUrl);

    if (!siteUrl) {
      throwAppError(APP_ERROR_CODES.AUTH_SITE_MISMATCH, {
        source: 'plugin',
        requestId,
      });
    }
    if (!apiToken?.userId) {
      throwAppError(APP_ERROR_CODES.TENANT_SCOPE_INVALID, {
        source: 'backend',
        requestId,
      });
    }

    try {
      const isValid = await this.pluginService.verifyTokenWithWordPress(
        apiToken,
        siteUrl,
      );

      if (!isValid) {
        throwAppError(APP_ERROR_CODES.AUTH_TOKEN_INVALID, {
          source: 'plugin',
          requestId,
        });
      }
    } catch (error) {
      const normalized = this.toAppError(error, {
        source: 'plugin',
        requestId,
      });
      const emptySummary = calculateSyncRunSummary([]);
      return {
        success: false,
        status: 'failed',
        userTitle: normalized.userTitle,
        message: normalized.userMessage,
        siteUrl,
        queued: false,
        resources: [],
        summary: { ...emptySummary, status: 'failed' },
        error: normalized,
      };
    }

    const resources: SyncResourceResult[] = [];
    resources.push(
      await this.runResource('customers', requestId, () =>
        this.syncCustomers(apiToken, siteUrl, requestId),
      ),
    );
    resources.push(
      await this.runResource('orders', requestId, () =>
        this.syncOrders(apiToken, siteUrl, requestId),
      ),
    );
    resources.push(
      await this.runResource('products', requestId, () =>
        this.syncProducts(apiToken, siteUrl, requestId),
      ),
    );

    const customerResult = resources.find(
      (resource) => resource.resource === 'customers',
    );
    const orderResult = resources.find(
      (resource) => resource.resource === 'orders',
    );

    if (
      customerResult?.status !== 'failed' &&
      orderResult?.status !== 'failed'
    ) {
      try {
        await this.updateOrderCustomerIds(apiToken.userId);
      } catch (error) {
        this.appendResourceWarning(
          resources,
          'orders',
          this.toAppError(error, {
            source: 'database',
            resource: 'orders',
            requestId,
            details: { operation: 'link-order-customers' },
          }),
        );
      }
    }

    if (orderResult?.status !== 'failed') {
      try {
        await this.orderLineItems.rebuildForUser(apiToken.userId);
      } catch (error) {
        this.appendResourceWarning(
          resources,
          'orders',
          buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
            source: 'database',
            resource: 'orders',
            requestId,
            details: { operation: 'rebuild-order-line-items' },
          }),
        );
        this.logger.warn(
          `order_line_items rebuild failed code=${this.toAppError(error).code}`,
        );
      }
    }

    const summary = calculateSyncRunSummary(resources);
    const success =
      summary.status === 'success' || summary.status === 'partial_success';
    const result: SyncExecutionResult = {
      success,
      status: summary.status,
      userTitle: summary.userTitle,
      message: summary.userMessage,
      siteUrl,
      queued: false,
      resources,
      summary,
    };

    if (!success) {
      result.error = buildAppError(APP_ERROR_CODES.SYNC_RESOURCE_FAILED, {
        source: 'backend',
        requestId,
        details: { failedResources: summary.failedResources },
      });
    }

    return result;
  }

  private async runResource(
    resource: SyncResource,
    requestId: string | undefined,
    runner: () => Promise<SyncResourceResult>,
  ): Promise<SyncResourceResult> {
    const startedAt = new Date().toISOString();

    try {
      return await runner();
    } catch (error) {
      const normalized = this.toAppError(error, {
        source: 'wordpress',
        resource,
        requestId,
      });
      this.logger.error(
        `Sync resource failed resource=${resource} code=${normalized.code}`,
        error instanceof Error ? error.stack : undefined,
      );
      return {
        resource,
        status: 'failed',
        total: 0,
        processed: 0,
        succeeded: 0,
        failed: 1,
        skipped: 0,
        startedAt,
        finishedAt: new Date().toISOString(),
        errors: [{ error: normalized }],
      };
    }
  }

  /** Full sync via page= (WP plugin dump mode). Cursor mode is incremental only. */
  private async fetchAllCursorPages(
    apiToken: any,
    siteUrl: string,
    endpoint: string,
    maxPages = 50,
    requestId?: string,
  ): Promise<any[]> {
    const all: any[] = [];
    const resource = this.endpointResource(endpoint);
    let reachedPageLimit = false;

    for (let page = 1; page <= maxPages; page++) {
      const data = await this.jwtRequest(
        apiToken,
        siteUrl,
        `/${endpoint}?per_page=100&page=${page}`,
        requestId,
      );

      if (!data || typeof data !== 'object') {
        throw new HttpException(
          buildAppError(APP_ERROR_CODES.NETWORK_INVALID_JSON, {
            source: 'wordpress',
            resource,
            requestId,
          }),
          502,
        );
      }

      if (data.success !== true) {
        const normalized = normalizeExternalError(data, {
          source: 'wordpress',
          resource,
          requestId,
          rawCode: typeof data.code === 'string' ? data.code : undefined,
          rawMessage:
            typeof data.message === 'string' ? data.message : undefined,
        });
        throw new HttpException(normalized, normalized.httpStatus);
      }

      if (!Array.isArray(data.data)) {
        throw new HttpException(
          buildAppError(APP_ERROR_CODES.NETWORK_INVALID_JSON, {
            source: 'wordpress',
            resource,
            requestId,
            details: { endpoint },
          }),
          502,
        );
      }

      if (data.data.length === 0) {
        break;
      }

      all.push(...data.data);
      const hasMore =
        data?.meta?.has_more === true ||
        (!!data?.meta?.next_cursor && data.data.length >= 100);

      if (
        !hasMore ||
        data.data.length < 100 ||
        data?.meta?.has_more === false
      ) {
        break;
      }

      if (page === maxPages) {
        reachedPageLimit = true;
      }
    }

    if (reachedPageLimit) {
      throw new HttpException(
        buildAppError(APP_ERROR_CODES.WC_PAGINATION_INVALID, {
          source: 'woocommerce',
          resource,
          requestId,
          details: { maxPages },
        }),
        422,
      );
    }

    return all;
  }

  private async syncCustomers(
    apiToken: any,
    siteUrl: string,
    requestId?: string,
  ): Promise<SyncResourceResult> {
    const startedAt = new Date().toISOString();
    const rows = await this.fetchAllCursorPages(
      apiToken,
      siteUrl,
      'customers',
      50,
      requestId,
    );
    const mapped: any[] = [];
    const errors: SyncRecordError[] = [];

    for (const row of rows) {
      const externalId = this.toPositiveInt(row?.id);
      if (externalId <= 0) {
        errors.push({
          recordId: row?.id,
          error: buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
            source: 'wordpress',
            resource: 'customers',
            requestId,
            recordId: row?.id,
          }),
        });
        continue;
      }

      mapped.push({
        wpCustomerId: externalId,
        firstName: row.first_name || '',
        lastName: row.last_name || '',
        email: this.normalizeEmail(row.email),
        phone: this.normalizePhone(row.phone),
        totalSpent: this.toFloat(row.total_spent),
        orderCount: this.toPositiveInt(row.order_count),
        lastOrderAt: this.parseDate(row.last_order),
        province: normalizeIranProvince(row.billing_state),
        isMember: this.toBooleanFlag(row.is_member),
        memberCode: row.member_code || '',
        loyaltyLevel: row.level || '',
        totalPoints: this.toPositiveInt(row.total_points),
        usablePoints: this.toPositiveInt(row.usable_points),
        walletBalance: this.toFloat(row.wallet_balance),
        walletDeposit: this.toFloat(row.wallet_deposit),
        walletWithdraw: this.toFloat(row.wallet_withdraw),
        loyaltyCashbackBalance: this.toFloat(row.cashback_balance),
        joinedAt: this.parseDate(row.joined_at),
        loyaltyLastOrderAt: this.parseDate(
          row.loyalty_last_order_at || row.last_order_at,
        ),
        storageType: row.storage_type || '',
        wpUserId: this.toPositiveInt(row.user_id || row.wp_user_id),
      });
    }

    const saved = apiToken.userId
      ? await this.saveCustomers(apiToken.userId, mapped, requestId)
      : this.emptyPersistenceResult(mapped.length);
    const allErrors = [...errors, ...saved.errors];
    const succeeded = saved.succeeded;
    const failed = errors.length + saved.failed;

    return this.makeResourceResult(
      'customers',
      rows.length,
      succeeded,
      failed,
      saved.skipped,
      allErrors,
      startedAt,
    );
  }

  private async syncOrders(
    apiToken: any,
    siteUrl: string,
    requestId?: string,
  ): Promise<SyncResourceResult> {
    const startedAt = new Date().toISOString();
    const rows = await this.fetchAllCursorPages(
      apiToken,
      siteUrl,
      'orders',
      100,
      requestId,
    );
    const mapped: any[] = [];
    const errors: SyncRecordError[] = [];

    for (const row of rows) {
      const externalId = this.toPositiveInt(row?.wpOrderId || row?.id);
      if (externalId <= 0) {
        errors.push({
          recordId: row?.wpOrderId || row?.id,
          error: buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
            source: 'woocommerce',
            resource: 'orders',
            requestId,
            recordId: row?.wpOrderId || row?.id,
          }),
        });
        continue;
      }

      if (!Object.values(OrderStatus).includes(row.status)) {
        errors.push({
          recordId: externalId,
          error: buildAppError(APP_ERROR_CODES.WC_INVALID_ORDER_STATUS, {
            source: 'woocommerce',
            resource: 'orders',
            requestId,
            recordId: externalId,
          }),
        });
        continue;
      }
      const dateCreated = this.parseDate(row.dateCreated);
      if (!dateCreated) {
        errors.push({
          recordId: externalId,
          error: buildAppError(APP_ERROR_CODES.DATA_INVALID_DATE, {
            source: 'woocommerce',
            resource: 'orders',
            requestId,
            recordId: externalId,
            details: { field: 'dateCreated' },
          }),
        });
        continue;
      }
      const dateCompleted = row.dateCompleted
        ? this.parseDate(row.dateCompleted)
        : null;
      if (row.dateCompleted && !dateCompleted) {
        errors.push({
          recordId: externalId,
          error: buildAppError(APP_ERROR_CODES.DATA_INVALID_DATE, {
            source: 'woocommerce',
            resource: 'orders',
            requestId,
            recordId: externalId,
            details: { field: 'dateCompleted' },
          }),
        });
        continue;
      }
      const total = this.parseMoneyNumber(row.total);
      const discount = this.parseMoneyNumber(row.discount);
      const shipping = this.parseMoneyNumber(row.shipping);
      if (total === null || discount === null || shipping === null) {
        errors.push({
          recordId: externalId,
          error: buildAppError(APP_ERROR_CODES.DATA_INVALID_TOTAL, {
            source: 'woocommerce',
            resource: 'orders',
            requestId,
            recordId: externalId,
          }),
        });
        continue;
      }

      mapped.push({
        wpOrderId: externalId,
        orderNumber: row.orderNumber || String(externalId),
        status: row.status,
        total,
        discount,
        shipping,
        currency: row.currency || 'IRT',
        paymentMethod: row.paymentMethod || '',
        items: Array.isArray(row.items) ? row.items : [],
        dateCreated,
        dateCompleted,
        wpCustomerId: this.toPositiveInt(row.wpCustomerId),
        loyaltyPointsUsed: this.toPositiveInt(row.points_used),
        loyaltyDiscountAmount: this.toFloat(row.points_discount_amount),
        loyaltyPointsEarned: this.toPositiveInt(row.points_earned),
        loyaltyMemberCode: row.member_code || '',
        loyaltyCustomerMobile: this.normalizePhone(row.customer_mobile),
        loyaltyProcessed: this.toBooleanFlag(row.loyalty_processed),
      });
    }

    const saved = apiToken.userId
      ? await this.saveOrders(apiToken.userId, mapped, requestId)
      : this.emptyPersistenceResult(mapped.length);
    const allErrors = [...errors, ...saved.errors];

    return this.makeResourceResult(
      'orders',
      rows.length,
      saved.succeeded,
      errors.length + saved.failed,
      saved.skipped,
      allErrors,
      startedAt,
    );
  }

  private async syncProducts(
    apiToken: any,
    siteUrl: string,
    requestId?: string,
  ): Promise<SyncResourceResult> {
    const startedAt = new Date().toISOString();
    const rows = await this.fetchAllCursorPages(
      apiToken,
      siteUrl,
      'products',
      50,
      requestId,
    );
    const mapped: any[] = [];
    const errors: SyncRecordError[] = [];

    for (const row of rows) {
      const externalId = this.toPositiveInt(row?.wpProductId || row?.id);
      if (externalId <= 0) {
        errors.push({
          recordId: row?.wpProductId || row?.id,
          error: buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
            source: 'woocommerce',
            resource: 'products',
            requestId,
            recordId: row?.wpProductId || row?.id,
          }),
        });
        continue;
      }

      const price = this.parseMoneyNumber(row.price);
      const regularPrice = this.parseMoneyNumber(row.regularPrice);
      const salePrice = this.parseMoneyNumber(row.salePrice);
      if (price === null || regularPrice === null || salePrice === null) {
        errors.push({
          recordId: externalId,
          error: buildAppError(APP_ERROR_CODES.DATA_INVALID_PRICE, {
            source: 'woocommerce',
            resource: 'products',
            requestId,
            recordId: externalId,
          }),
        });
        continue;
      }

      mapped.push({
        wpProductId: externalId,
        name: row.name || '',
        sku: row.sku || '',
        price,
        regularPrice,
        salePrice,
        stockQuantity: this.toPositiveInt(row.stockQuantity),
        stockStatus: row.stockStatus || '',
        categories: Array.isArray(row.categories) ? row.categories : [],
        mainImage: row.mainImage || '',
        totalSales: this.toPositiveInt(row.totalSales),
        isActive: row.isActive !== false,
        purchasePoints: this.toPositiveInt(row.purchase_points),
      });
    }

    const saved = apiToken.userId
      ? await this.saveProducts(apiToken.userId, mapped, requestId)
      : this.emptyPersistenceResult(mapped.length);
    const allErrors = [...errors, ...saved.errors];

    return this.makeResourceResult(
      'products',
      rows.length,
      saved.succeeded,
      errors.length + saved.failed,
      saved.skipped,
      allErrors,
      startedAt,
    );
  }

  private async saveCustomers(
    userId: string,
    customers: any[],
    requestId?: string,
  ): Promise<PersistenceResult> {
    const result = this.emptyPersistenceResult(customers.length);
    const tierResolver = await this.loyaltyService.getActiveTiersMap(userId);

    for (const data of customers) {
      const recordId = data.wpCustomerId || data.wpUserId;
      try {
        const existing = await this.findExistingCustomer(userId, data);
        const totalPoints = data.totalPoints || 0;
        const isMember = data.isMember === true;
        const resolvedTier = isMember
          ? tierResolver.resolve(totalPoints)
          : null;
        const payload: any = {
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          phone: data.phone || '',
          totalSpent: data.totalSpent || 0,
          orderCount: data.orderCount || 0,
          lastOrderAt: data.lastOrderAt || undefined,
          province: data.province || null,
          isMember,
          memberCode: data.memberCode || null,
          loyaltyLevel: data.loyaltyLevel || null,
          loyaltyTier: resolvedTier?.name || null,
          totalPoints,
          usablePoints: data.usablePoints || 0,
          walletBalance: data.walletBalance || 0,
          walletDeposit: data.walletDeposit || 0,
          walletWithdraw: data.walletWithdraw || 0,
          loyaltyCashbackBalance: data.loyaltyCashbackBalance || 0,
          joinedAt: data.joinedAt || null,
          loyaltyLastOrderAt: data.loyaltyLastOrderAt || null,
          storageType: data.storageType || null,
          wpUserId: data.wpUserId || null,
          ...(data.wpCustomerId > 0 ? { wpCustomerId: data.wpCustomerId } : {}),
        };

        if (existing) {
          await this.customerRepository.update(existing.id, payload);
          result.updated++;
        } else {
          await this.customerRepository.save({
            ...payload,
            wpCustomerId: data.wpCustomerId || null,
            userId,
            user: { id: userId },
          });
          result.created++;
        }
        result.succeeded++;
      } catch (firstError) {
        try {
          const retryExisting = await this.findExistingCustomer(userId, data);
          if (!retryExisting) {
            throw firstError;
          }
          const totalPoints = data.totalPoints || 0;
          const isMember = data.isMember === true;
          const resolvedTier = isMember
            ? tierResolver.resolve(totalPoints)
            : null;
          await this.customerRepository.update(retryExisting.id, {
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            email: data.email || '',
            phone: data.phone || '',
            totalSpent: data.totalSpent || 0,
            orderCount: data.orderCount || 0,
            lastOrderAt: data.lastOrderAt || undefined,
            province: data.province || null,
            isMember,
            memberCode: data.memberCode || null,
            loyaltyLevel: data.loyaltyLevel || null,
            loyaltyTier: resolvedTier?.name || null,
            totalPoints,
            usablePoints: data.usablePoints || 0,
            walletBalance: data.walletBalance || 0,
            walletDeposit: data.walletDeposit || 0,
            walletWithdraw: data.walletWithdraw || 0,
            loyaltyCashbackBalance: data.loyaltyCashbackBalance || 0,
            joinedAt: data.joinedAt || null,
            loyaltyLastOrderAt: data.loyaltyLastOrderAt || null,
            storageType: data.storageType || null,
            wpUserId: data.wpUserId || null,
            ...(data.wpCustomerId > 0
              ? { wpCustomerId: data.wpCustomerId }
              : {}),
          });
          result.updated++;
          result.succeeded++;
        } catch (error) {
          result.failed++;
          result.errors.push({
            recordId,
            error: buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
              source: 'database',
              resource: 'customers',
              requestId,
              recordId,
              rawCode: this.errorCode(error),
            }),
          });
          this.logger.warn(
            `Customer save failed userId=${userId} recordId=${recordId} code=${this.errorCode(error) ?? 'unknown'}`,
          );
        }
      }
    }

    return result;
  }

  private async saveOrders(
    userId: string,
    orders: any[],
    requestId?: string,
  ): Promise<PersistenceResult> {
    const result = this.emptyPersistenceResult(orders.length);

    for (const data of orders) {
      const recordId = data.wpOrderId;
      try {
        const existing = await this.orderRepository.findOne({
          where: { wpOrderId: data.wpOrderId, userId },
        });
        const payload: any = {
          orderNumber: data.orderNumber || String(data.wpOrderId),
          status: data.status || 'pending',
          total: data.total || 0,
          discount: data.discount || 0,
          shipping: data.shipping || 0,
          currency: data.currency || 'IRT',
          paymentMethod: data.paymentMethod || '',
          items: data.items || [],
          dateCreated: data.dateCreated || new Date(),
          dateCompleted: data.dateCompleted || undefined,
          wpCustomerId: data.wpCustomerId || 0,
          loyaltyPointsUsed: data.loyaltyPointsUsed || 0,
          loyaltyDiscountAmount: data.loyaltyDiscountAmount || 0,
          loyaltyPointsEarned: data.loyaltyPointsEarned || 0,
          loyaltyMemberCode: data.loyaltyMemberCode || null,
          loyaltyCustomerMobile: data.loyaltyCustomerMobile || null,
          loyaltyProcessed: data.loyaltyProcessed === true,
        };

        if (existing) {
          await this.orderRepository.update(existing.id, payload);
          result.updated++;
        } else {
          await this.orderRepository.save({
            wpOrderId: data.wpOrderId,
            ...payload,
            userId,
            user: { id: userId },
          });
          result.created++;
        }
        result.succeeded++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          recordId,
          error: buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
            source: 'database',
            resource: 'orders',
            requestId,
            recordId,
            rawCode: this.errorCode(error),
          }),
        });
      }
    }

    return result;
  }

  private async saveProducts(
    userId: string,
    products: any[],
    requestId?: string,
  ): Promise<PersistenceResult> {
    const result = this.emptyPersistenceResult(products.length);

    for (const data of products) {
      const recordId = data.wpProductId;
      try {
        const existing = await this.productRepository.findOne({
          where: { wpProductId: data.wpProductId, userId },
        });
        const payload: any = {
          name: data.name || '',
          sku: data.sku || '',
          price: data.price || 0,
          regularPrice: data.regularPrice || 0,
          salePrice: data.salePrice || 0,
          stockQuantity: data.stockQuantity || 0,
          stockStatus: data.stockStatus || '',
          categories: data.categories || [],
          mainImage: data.mainImage || '',
          totalSales: data.totalSales || 0,
          isActive: data.isActive !== false,
          purchasePoints: data.purchasePoints || 0,
        };

        if (existing) {
          await this.productRepository.update(existing.id, payload);
          result.updated++;
        } else {
          await this.productRepository.save({
            wpProductId: data.wpProductId,
            ...payload,
            userId,
            user: { id: userId },
          });
          result.created++;
        }
        result.succeeded++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          recordId,
          error: buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
            source: 'database',
            resource: 'products',
            requestId,
            recordId,
            rawCode: this.errorCode(error),
          }),
        });
      }
    }

    return result;
  }

  private async updateOrderCustomerIds(userId: string): Promise<void> {
    const orders = await this.orderRepository.find({
      where: { userId, customerId: IsNull() },
    });

    let updated = 0;
    for (const order of orders) {
      let customer: Customer | null = null;
      if (order.wpCustomerId) {
        customer = await this.customerRepository.findOne({
          where: { wpCustomerId: order.wpCustomerId, userId },
        });
      }
      if (!customer && (order as any).loyaltyCustomerMobile) {
        customer = await this.customerRepository.findOne({
          where: {
            userId,
            phone: this.normalizePhone((order as any).loyaltyCustomerMobile),
          },
        });
      }
      if (customer) {
        await this.orderRepository.update(order.id, {
          customerId: (customer as any).id,
        });
        updated++;
      }
    }

    if (updated > 0) {
      this.logger.log(`Updated ${updated} order customerIds`);
    }
  }

  private async findExistingCustomer(
    userId: string,
    data: any,
  ): Promise<Customer | null> {
    if (data.wpCustomerId > 0) {
      const found = await this.customerRepository.findOne({
        where: { userId, wpCustomerId: data.wpCustomerId },
      });
      if (found) return found;
    }
    if (data.wpUserId > 0) {
      const found = await this.customerRepository.findOne({
        where: { userId, wpUserId: data.wpUserId },
      });
      if (found) return found;
    }
    if (data.phone) {
      const found = await this.customerRepository.findOne({
        where: { userId, phone: data.phone },
      });
      if (found) return found;
    }
    if (data.email) {
      const found = await this.customerRepository.findOne({
        where: { userId, email: data.email },
      });
      if (found) return found;
    }
    return null;
  }

  private async jwtRequest(
    apiToken: any,
    siteUrl: string,
    endpoint: string,
    requestId?: string,
  ): Promise<any> {
    const url = `${siteUrl}/wp-json/woocaplus/v1${endpoint}`;
    const resource = this.endpointResource(endpoint);

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${apiToken.token}`,
            'Content-Type': 'application/json',
            'X-Site-Url': siteUrl,
          },
          timeout: 30000,
          httpsAgent: new https.Agent({
            rejectUnauthorized: !this.canUseLocalSelfSignedCertificate(siteUrl),
          }),
          validateStatus: () => true,
        }),
      );

      if (response.status < 200 || response.status >= 300) {
        let normalized = normalizeExternalError(
          {
            code: response.data?.code,
            message: response.data?.message,
            status: response.status,
            data: response.data?.data,
          },
          {
            source: 'wordpress',
            resource,
            requestId,
            httpStatus: response.status,
          },
        );
        if (
          response.status === 404 &&
          normalized.code === APP_ERROR_CODES.NOT_FOUND
        ) {
          normalized = buildAppError(APP_ERROR_CODES.WP_REST_NO_ROUTE, {
            source: 'wordpress',
            resource,
            requestId,
            httpStatus: response.status,
          });
        } else if (
          response.status >= 500 &&
          normalized.code === APP_ERROR_CODES.BACKEND_INTERNAL_ERROR
        ) {
          normalized = buildAppError(APP_ERROR_CODES.WP_FATAL_ERROR, {
            source: 'wordpress',
            resource,
            requestId,
            httpStatus: response.status,
          });
        }
        throw new HttpException(normalized, normalized.httpStatus);
      }

      if (response.data === null || response.data === undefined) {
        const error = buildAppError(APP_ERROR_CODES.NETWORK_RESPONSE_EMPTY, {
          source: 'wordpress',
          resource,
          requestId,
        });
        throw new HttpException(error, error.httpStatus);
      }

      return response.data;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const normalized = normalizeExternalError(error, {
        source: 'wordpress',
        resource,
        requestId,
      });
      throw new HttpException(normalized, normalized.httpStatus);
    }
  }

  private makeResourceResult(
    resource: SyncResource,
    total: number,
    succeeded: number,
    failed: number,
    skipped: number,
    errors: SyncRecordError[],
    startedAt: string,
  ): SyncResourceResult {
    const processed = succeeded + failed + skipped;
    const status =
      failed > 0 || errors.length > 0
        ? succeeded > 0
          ? 'partial_success'
          : 'failed'
        : 'success';

    return {
      resource,
      status,
      total,
      processed,
      succeeded,
      failed,
      skipped,
      startedAt,
      finishedAt: new Date().toISOString(),
      ...(errors.length > 0 ? { errors: errors.slice(0, 100) } : {}),
    };
  }

  private appendResourceWarning(
    resources: SyncResourceResult[],
    resource: SyncResource,
    error: AppErrorPayload,
  ): void {
    const target = resources.find((item) => item.resource === resource);
    if (!target) return;
    target.errors = [...(target.errors ?? []), { error }].slice(0, 100);
    if (target.status === 'success') {
      target.status = 'partial_success';
    }
  }

  private emptyPersistenceResult(total: number): PersistenceResult {
    return {
      created: 0,
      updated: 0,
      total,
      succeeded: 0,
      failed: 0,
      skipped: total,
      errors: [],
    };
  }

  private toAppError(
    error: unknown,
    context: AppErrorContext = {},
  ): AppErrorPayload {
    if (error instanceof HttpException) {
      const body = error.getResponse();
      if (
        body &&
        typeof body === 'object' &&
        isAppErrorCode((body as { code?: unknown }).code)
      ) {
        const existing = body as AppErrorPayload;
        return buildAppError(
          existing.code,
          {
            ...context,
            source: context.source ?? existing.source,
            resource: context.resource ?? existing.resource,
            runId: context.runId ?? existing.runId,
            requestId: context.requestId ?? existing.requestId,
            recordId: context.recordId ?? existing.recordId,
            rawCode: context.rawCode ?? existing.rawCode,
            httpStatus: error.getStatus(),
            attempt: context.attempt ?? existing.attempt,
            details: context.details ?? existing.details,
          },
          {
            userTitle: existing.userTitle,
            userMessage: existing.userMessage,
            suggestedAction: existing.suggestedAction,
            httpStatus: error.getStatus(),
            retryable: existing.retryable,
            actionCode: existing.actionCode,
            severity: existing.severity,
          },
        );
      }
    }
    return normalizeExternalError(error, context);
  }

  private endpointResource(endpoint: string): SyncResource {
    if (endpoint.includes('customers')) return 'customers';
    if (endpoint.includes('orders')) return 'orders';
    if (endpoint.includes('products')) return 'products';
    return 'unknown';
  }

  private errorCode(error: unknown): string | undefined {
    if (!error || typeof error !== 'object') return undefined;
    const value = (error as { code?: unknown }).code;
    return typeof value === 'string' ? value : undefined;
  }

  private parseDate(dateStr: string): Date | null {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return Number.isFinite(date.getTime()) ? date : null;
  }

  private canUseLocalSelfSignedCertificate(siteUrl: string): boolean {
    if (process.env.NODE_ENV === 'production') return false;
    try {
      const hostname = new URL(siteUrl).hostname.toLowerCase();
      return (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '::1' ||
        hostname.endsWith('.local') ||
        hostname.endsWith('.test')
      );
    } catch {
      return false;
    }
  }

  private normalizeSiteUrl(url: string): string {
    if (!url) return '';
    const normalized = url.trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(normalized)) return normalized;
    const host = normalized.toLowerCase();
    if (
      host.endsWith('.local') ||
      host.endsWith('.test') ||
      host.startsWith('localhost') ||
      host.startsWith('127.0.0.1')
    ) {
      return `http://${normalized}`;
    }
    return `https://${normalized}`;
  }

  private normalizePhone(phone: string): string {
    return normalizeIranMobile(phone);
  }

  private normalizeEmail(email: string): string {
    return String(email || '')
      .trim()
      .toLowerCase();
  }

  private toPositiveInt(value: any): number {
    const num = parseInt(String(value ?? '0'), 10);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }

  private parseMoneyNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return 0;
    let raw = String(value).trim();
    if (!raw) return 0;
    raw = raw
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
      .replace(/[^\d.,\-]/g, '');
    if (!raw || raw === '-' || raw === '.' || raw === ',') return null;
    const negative = raw.startsWith('-');
    raw = raw.replace(/-/g, '');
    const lastDot = raw.lastIndexOf('.');
    const lastComma = raw.lastIndexOf(',');
    if (lastDot >= 0 && lastComma >= 0) {
      raw =
        lastComma > lastDot
          ? raw.replace(/\./g, '').replace(',', '.')
          : raw.replace(/,/g, '');
    } else if (lastComma >= 0) {
      const fraction = raw.slice(lastComma + 1);
      raw =
        fraction.length > 0 && fraction.length <= 2
          ? raw.replace(',', '.')
          : raw.replace(/,/g, '');
    }
    if (!/^\d+(?:\.\d+)?$/.test(raw)) return null;
    const parsed = Number(`${negative ? '-' : ''}${raw}`);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private toFloat(value: any): number {
    const num = parseFloat(String(value ?? '0'));
    return Number.isFinite(num) ? num : 0;
  }

  private toBooleanFlag(value: any): boolean {
    return (
      value === true ||
      value === 1 ||
      value === '1' ||
      value === 'yes' ||
      value === 'true'
    );
  }
}
