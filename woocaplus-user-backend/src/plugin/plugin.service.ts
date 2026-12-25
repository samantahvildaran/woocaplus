import {
  HttpException,
  Injectable,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { HttpService } from '@nestjs/axios';
import { ApiToken } from './entities/api-token.entity';
import { SiteKeys } from './entities/site-keys.entity';
import { UsersService } from '../users/users.service';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import * as crypto from 'crypto';
import { firstValueFrom } from 'rxjs';
import * as https from 'https';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { CreatePluginCustomerDto } from './dto/create-plugin-customer.dto';
import {
  APP_ERROR_CODES,
  AppErrorCode,
  AppErrorContext,
  AppErrorDefinition,
  AppErrorPayload,
  SyncResource,
  SyncResourceResult,
  buildAppError,
  calculateSyncRunSummary,
  isAppErrorCode,
  normalizeExternalError,
  throwAppError,
} from '../common/errors/app-error-catalog';

@Injectable()
export class PluginService {
  // Storefronts behind WordPress/PHP workers can take longer than the usual
  // API probe budget during cache misses or traffic spikes. This check gates
  // every sync, so keep its timeout aligned with the sync HTTP timeout.
  private readonly wordpressProbeTimeoutMs = 30_000;

  private readonly logger = new Logger(PluginService.name);

  private fail(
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
    throwAppError(code, { source: 'plugin', ...context }, overrides);
  }

  private normalizePluginError(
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
        return body as AppErrorPayload;
      }
    }
    return normalizeExternalError(error, {
      source: context.source ?? 'plugin',
      ...context,
    });
  }

  private throwPayload(error: AppErrorPayload): never {
    throw new HttpException(error, error.httpStatus);
  }

  private toPersistenceError(
    error: unknown,
    resource: SyncResource,
    recordId?: string | number,
  ): AppErrorPayload {
    const normalized = this.normalizePluginError(error, {
      source: 'database',
      resource,
      recordId,
    });
    if (normalized.code !== APP_ERROR_CODES.UNKNOWN) return normalized;
    return buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
      source: 'database',
      resource,
      recordId,
      rawCode: normalized.rawCode,
    });
  }

  private buildPluginSyncResult(
    resource: SyncResource,
    total: number,
    created: number,
    updated: number,
    failed: number,
    skipped: number,
    errors: AppErrorPayload[],
  ) {
    const succeeded = created + updated;
    const status =
      failed > 0 && succeeded === 0
        ? 'failed'
        : failed > 0 || errors.length > 0
          ? 'partial_success'
          : 'success';
    const result: SyncResourceResult = {
      resource,
      status,
      total,
      processed: succeeded + failed + skipped,
      succeeded,
      failed,
      skipped,
      errors: errors.slice(0, 100).map((error) => ({
        recordId: error.recordId,
        error,
      })),
    };
    return {
      created,
      updated,
      total,
      succeeded,
      failed,
      skipped,
      status,
      message:
        status === 'success'
          ? `${succeeded} مورد با موفقیت همگام شد.`
          : status === 'partial_success'
            ? `${succeeded} مورد همگام شد و ${failed} مورد خطا داشت.`
            : `${failed || total} مورد همگام نشد.`,
      errors: errors.slice(0, 100),
      resourceResult: result,
    };
  }

  constructor(
    @InjectRepository(ApiToken)
    private apiTokenRepository: Repository<ApiToken>,
    @InjectRepository(SiteKeys)
    private siteKeysRepository: Repository<SiteKeys>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    private usersService: UsersService,
    private jwtService: JwtService,
    private httpService: HttpService,
    @Inject(forwardRef(() => LoyaltyService))
    private loyaltyService: LoyaltyService,
  ) {}

  async getLoyaltyRewards(userId: string) {
    return this.loyaltyService.getPluginLoyaltyPayload(userId);
  }

  async connectSiteByDomain(siteUrl: string, pairingCode: string) {
    if (!siteUrl?.trim()) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        {},
        { userMessage: 'آدرس دامنه الزامی است.' },
      );
    }
    const normalized = this.normalizeUrl(siteUrl);

    const siteKey = await this.siteKeysRepository.findOne({
      where: { domain: normalized },
    });

    if (!siteKey || !(siteKey as any).userId) {
      this.fail(
        APP_ERROR_CODES.NOT_FOUND,
        {},
        {
          userTitle: 'دامنه در پنل ثبت نشده است',
          userMessage:
            'این دامنه در پنل ثبت نشده است. ابتدا دامنه را در پنل ووکاپلاس ثبت کنید.',
          actionCode: 'CHECK_SITE_URL',
        },
      );
    }

    const pairingCodeHash = crypto
      .createHash('sha256')
      .update(String(pairingCode || ''))
      .digest('hex');
    const pairingCodeValid =
      !!pairingCode &&
      /^[a-f0-9]{64}$/i.test(String((siteKey as any).pairingCodeHash || '')) &&
      !!(siteKey as any).pairingCodeExpiresAt &&
      new Date((siteKey as any).pairingCodeExpiresAt) > new Date() &&
      crypto.timingSafeEqual(
        Buffer.from(pairingCodeHash, 'hex'),
        Buffer.from((siteKey as any).pairingCodeHash, 'hex'),
      );

    if (!pairingCodeValid) {
      this.fail(
        APP_ERROR_CODES.AUTH_TOKEN_EXPIRED,
        {},
        {
          userTitle: 'کد اتصال معتبر نیست',
          userMessage: 'کد اتصال نامعتبر یا منقضی شده است.',
          suggestedAction: 'از پنل یک اتصال جدید ایجاد کنید.',
          retryable: false,
          actionCode: 'RECONNECT_SITE',
        },
      );
    }

    const tokenData = await this.getOrCreateToken(
      (siteKey as any).userId,
      normalized,
      normalized,
    );

    if (!(siteKey as any).verified) {
      (siteKey as any).verified = true;
      (siteKey as any).pairingCodeHash = null;
      (siteKey as any).pairingCodeExpiresAt = null;
      await this.siteKeysRepository.save(siteKey);
    }

    return {
      success: true,
      message: 'دامنه با موفقیت تأیید و متصل شد.',
      token: tokenData.token,
      userId: (siteKey as any).userId as string,
    };
  }

  // حداکثر تعداد دفعاتی که کاربر می‌تواند در طول یک دوره‌ی پلن، دامنه‌ی
  // متصل‌شده را عوض کند (اولین اتصال جزو این سهمیه نیست). برای جلوگیری از
  // سوءاستفاده‌ی «قطع اتصال و وصل سایت جدید» با یک اکانت.
  private static readonly MAX_SITE_CHANGES_PER_PLAN = 1;

  async registerSite(userId: string, siteUrl: string) {
    if (!siteUrl?.trim()) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        {},
        { userMessage: 'آدرس دامنه الزامی است.' },
      );
    }
    const normalized = this.normalizeUrl(siteUrl);

    const verifiedForUser = await this.siteKeysRepository.findOne({
      where: { userId, verified: true },
    });

    if (verifiedForUser && (verifiedForUser as any).domain !== normalized) {
      this.fail(
        APP_ERROR_CODES.CONFLICT,
        {},
        {
          userMessage: `ابتدا اتصال دامنه فعلی (${(verifiedForUser as any).domain}) را قطع کنید.`,
        },
      );
    }

    const existingVerified = await this.siteKeysRepository.findOne({
      where: { domain: normalized, verified: true },
    });

    if (existingVerified && (existingVerified as any).userId !== userId) {
      this.fail(
        APP_ERROR_CODES.CONFLICT,
        {},
        {
          userMessage: 'این دامنه قبلاً توسط کاربر دیگری متصل شده است.',
        },
      );
    }

    // اگر کاربر قبلاً حداقل یک بار سایتی وصل کرده بوده (چه الان متصل باشد
    // چه قطع کرده باشد) و می‌خواهد دامنه‌ی متفاوتی را ثبت کند، این یک
    // «تغییر دامنه» محسوب می‌شود و باید در سقف مجاز باشد.
    const user = await this.usersService.findById(userId);
    const hasEverConnected = !!(user as any).lastConnectedDomain;
    const isDomainChange =
      hasEverConnected && (user as any).lastConnectedDomain !== normalized;

    if (isDomainChange) {
      if (user.siteChangeCount >= PluginService.MAX_SITE_CHANGES_PER_PLAN) {
        this.fail(
          APP_ERROR_CODES.FORBIDDEN,
          {},
          {
            userTitle: 'سقف تغییر دامنه تمام شده است',
            userMessage:
              'شما در این دوره‌ی پلن، سقف مجاز تغییر دامنه را استفاده کرده‌اید. برای تغییر مجدد، پلن خود را تمدید یا ارتقا دهید.',
          },
        );
      }

      await this.usersService.update(userId, {
        siteChangeCount: user.siteChangeCount + 1,
      });

      // چون این دامنه جدید است، تمام داده‌های همگام‌شده از سایت قبلی
      // بی‌ربط و بالقوه گمراه‌کننده‌اند (آمار داشبورد، مشتریان و ...)
      await this.wipeSyncedData(userId);
    }

    await this.usersService.update(userId, {
      lastConnectedDomain: normalized,
    });

    const pairingCode = crypto.randomBytes(24).toString('base64url');
    const pairingCodeHash = crypto
      .createHash('sha256')
      .update(pairingCode)
      .digest('hex');
    const pairingCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const existing = await this.siteKeysRepository.findOne({
      where: { domain: normalized },
    });

    if (existing) {
      (existing as any).userId = userId;
      (existing as any).verified = false;
      (existing as any).publicKey = null;
      (existing as any).aesKey = null;
      (existing as any).pairingCodeHash = pairingCodeHash;
      (existing as any).pairingCodeExpiresAt = pairingCodeExpiresAt;
      await this.siteKeysRepository.save(existing);
      return this.triggerAutomaticPluginConnection(normalized, pairingCode);
    }

    const siteKey = new SiteKeys();
    (siteKey as any).domain = normalized;
    (siteKey as any).userId = userId;
    (siteKey as any).verified = false;
    (siteKey as any).publicKey = null;
    (siteKey as any).aesKey = null;
    (siteKey as any).pairingCodeHash = pairingCodeHash;
    (siteKey as any).pairingCodeExpiresAt = pairingCodeExpiresAt;
    await this.siteKeysRepository.save(siteKey);
    return this.triggerAutomaticPluginConnection(normalized, pairingCode);
  }

  private async triggerAutomaticPluginConnection(
    siteUrl: string,
    pairingCode: string,
  ) {
    let lastError = buildAppError(APP_ERROR_CODES.WP_PLUGIN_INACTIVE, {
      source: 'wordpress',
    });

    for (const targetUrl of this.buildWordPressCandidates(siteUrl)) {
      try {
        const response = await firstValueFrom(
          this.httpService.post(
            `${targetUrl}/wp-json/woocaplus/v1/auto-connect`,
            { pairingCode },
            {
              timeout: 30_000,
              httpsAgent: this.createHttpsAgent(targetUrl),
              validateStatus: () => true,
            },
          ),
        );
        if (
          response.status >= 200 &&
          response.status < 300 &&
          response.data?.success === true
        ) {
          return {
            success: true,
            connected: true,
            message: 'دامنه ثبت شد و افزونه به‌صورت خودکار متصل گردید.',
          };
        }
        lastError = this.normalizePluginError(
          { status: response.status, data: response.data },
          { source: 'wordpress' },
        );
        if (response.status === 404) {
          lastError = buildAppError(APP_ERROR_CODES.WP_REST_NO_ROUTE, {
            source: 'wordpress',
            httpStatus: response.status,
          });
        }
      } catch (error) {
        lastError = this.normalizePluginError(error, { source: 'wordpress' });
      }
      this.logger.warn(
        `Automatic plugin connection failed target=${targetUrl} code=${lastError.code}`,
      );
    }

    this.fail(
      lastError.code,
      {
        source: lastError.source,
        rawCode: lastError.rawCode,
        httpStatus: lastError.httpStatus,
      },
      {
        userTitle: 'اتصال خودکار کامل نشد',
        userMessage: `دامنه ثبت شد، اما اتصال خودکار کامل نشد. ${lastError.userMessage}`,
        suggestedAction: lastError.suggestedAction,
        retryable: lastError.retryable,
        actionCode: lastError.actionCode,
        severity: lastError.severity,
      },
    );
  }

  private async wipeSyncedData(userId: string): Promise<void> {
    await this.orderRepository.delete({ userId });
    await this.productRepository.delete({ userId });
    await this.customerRepository.delete({ userId });
  }

  async disconnectSite(userId: string): Promise<void> {
    await this.siteKeysRepository.delete({ userId });
    await this.apiTokenRepository.delete({ userId });

    // با قطع اتصال، تمام داده‌های همگام‌شده از سایت قبلی حذف می‌شود تا
    // با وصل سایت جدید، دیتای سایت قدیمی باقی نماند یا دوباره قابل استفاده
    // نباشد (جلوگیری از سوءاستفاده‌ی قطع/وصل مکرر با یک اکانت).
    await this.wipeSyncedData(userId);
  }

  async getSiteInfo(userId: string) {
    const siteKey = await this.siteKeysRepository.findOne({
      where: { userId, verified: true },
      order: { createdAt: 'DESC' } as any,
    });

    if (!siteKey) {
      return { success: false, message: 'سایتی متصل نیست' };
    }

    const token = await this.getActiveToken(userId);
    const wordpressInfo = token
      ? await this.getWordPressSiteInfo(token, (siteKey as any).domain)
      : null;

    return {
      success: true,
      data: {
        domain: (siteKey as any).domain,
        verified: (siteKey as any).verified,
        createdAt: (siteKey as any).createdAt,
        // This is deliberately read from the installed plugin, never from a
        // package fallback or a frontend default.
        ...(wordpressInfo || {}),
      },
    };
  }

  async getStats(userId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const startOfPreviousMonth = new Date(startOfMonth);
    startOfPreviousMonth.setMonth(startOfPreviousMonth.getMonth() - 1);

    const [customerStats, orderStats, totalProducts, ordersToday] =
      await Promise.all([
        this.customerRepository
          .createQueryBuilder('customer')
          .select('COUNT(customer.id)', 'totalCustomers')
          .addSelect(
            'COUNT(customer.id) FILTER (WHERE customer."isMember" = true)',
            'clubMembers',
          )
          .addSelect(
            'COUNT(customer.id) FILTER (WHERE customer."isMember" = false)',
            'ordinaryCustomers',
          )
          .addSelect('COALESCE(SUM(customer."totalPoints"), 0)', 'totalPoints')
          .addSelect(
            'COALESCE(SUM(customer."usablePoints"), 0)',
            'usablePoints',
          )
          .addSelect(
            'COALESCE(SUM(customer."walletBalance"), 0)',
            'walletBalance',
          )
          .addSelect(
            'COUNT(customer.id) FILTER (WHERE customer."createdAt" >= :startOfMonth)',
            'customersThisMonth',
          )
          .addSelect(
            'COUNT(customer.id) FILTER (WHERE customer."createdAt" >= :startOfPreviousMonth AND customer."createdAt" < :startOfMonth)',
            'customersPreviousMonth',
          )
          .where('customer.userId = :userId', { userId })
          .setParameters({ startOfMonth, startOfPreviousMonth })
          .getRawOne(),
        this.orderRepository
          .createQueryBuilder('synced_order')
          .select('COUNT(synced_order.id)', 'totalOrders')
          .addSelect(
            'COUNT(synced_order.id) FILTER (WHERE synced_order.status IN (:...successfulStatuses))',
            'successfulOrders',
          )
          .addSelect(
            'COUNT(synced_order.id) FILTER (WHERE synced_order.status IN (:...cancelledStatuses))',
            'cancelledOrders',
          )
          .addSelect(
            'COUNT(synced_order.id) FILTER (WHERE synced_order."dateCreated" >= :startOfMonth)',
            'ordersThisMonth',
          )
          .addSelect(
            'COUNT(synced_order.id) FILTER (WHERE synced_order."dateCreated" >= :startOfPreviousMonth AND synced_order."dateCreated" < :startOfMonth)',
            'ordersPreviousMonth',
          )
          .addSelect(
            'COALESCE(SUM(synced_order.total) FILTER (WHERE synced_order.status IN (:...successfulStatuses)), 0)',
            'totalRevenue',
          )
          .addSelect(
            'COALESCE(SUM(synced_order.total) FILTER (WHERE synced_order.status IN (:...successfulStatuses) AND synced_order."dateCreated" >= :startOfMonth), 0)',
            'revenueThisMonth',
          )
          .addSelect(
            'COALESCE(SUM(synced_order.total) FILTER (WHERE synced_order.status IN (:...successfulStatuses) AND synced_order."dateCreated" >= :startOfPreviousMonth AND synced_order."dateCreated" < :startOfMonth), 0)',
            'revenuePreviousMonth',
          )
          .addSelect(
            'COALESCE(SUM(synced_order.discount) FILTER (WHERE synced_order.status IN (:...successfulStatuses)), 0)',
            'couponDiscountTotal',
          )
          .where('synced_order.userId = :userId', { userId })
          .setParameters({
            startOfMonth,
            startOfPreviousMonth,
            successfulStatuses: ['completed', 'processing'],
            cancelledStatuses: ['cancelled', 'refunded'],
          })
          .getRawOne(),
        this.productRepository.count({ where: { userId } as any }),
        (() => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return this.orderRepository.count({
            where: { userId, dateCreated: MoreThanOrEqual(today) },
          });
        })(),
      ]);

    const totalOrders = Number(orderStats?.totalOrders || 0);
    const successfulOrders = Number(orderStats?.successfulOrders || 0);
    const cancelledOrders = Number(orderStats?.cancelledOrders || 0);
    const totalRevenue = Math.round(Number(orderStats?.totalRevenue || 0));
    const percentageChange = (current: number, previous: number) => {
      if (previous === 0) return current === 0 ? 0 : 100;
      return Number((((current - previous) / previous) * 100).toFixed(2));
    };
    const customersThisMonth = Number(customerStats?.customersThisMonth || 0);
    const customersPreviousMonth = Number(
      customerStats?.customersPreviousMonth || 0,
    );
    const ordersThisMonth = Number(orderStats?.ordersThisMonth || 0);
    const ordersPreviousMonth = Number(orderStats?.ordersPreviousMonth || 0);
    const revenueThisMonth = Number(orderStats?.revenueThisMonth || 0);
    const revenuePreviousMonth = Number(orderStats?.revenuePreviousMonth || 0);

    return {
      success: true,
      data: {
        total_customers: Number(customerStats?.totalCustomers || 0),
        ordinary_customers: Number(customerStats?.ordinaryCustomers || 0),
        club_members: Number(customerStats?.clubMembers || 0),
        total_orders: totalOrders,
        total_products: totalProducts,
        total_revenue: totalRevenue,
        orders_today: ordersToday,
        orders_this_month: ordersThisMonth,
        customer_growth_percent: percentageChange(
          customersThisMonth,
          customersPreviousMonth,
        ),
        order_growth_percent: percentageChange(
          ordersThisMonth,
          ordersPreviousMonth,
        ),
        monthly_order_growth_percent: percentageChange(
          ordersThisMonth,
          ordersPreviousMonth,
        ),
        revenue_growth_percent: percentageChange(
          revenueThisMonth,
          revenuePreviousMonth,
        ),
        average_order_value:
          successfulOrders > 0
            ? Math.round(totalRevenue / successfulOrders)
            : 0,
        cancellation_rate:
          totalOrders > 0
            ? Number(((cancelledOrders / totalOrders) * 100).toFixed(2))
            : 0,
        total_points: Number(customerStats?.totalPoints || 0),
        usable_points: Number(customerStats?.usablePoints || 0),
        wallet_balance: Math.round(Number(customerStats?.walletBalance || 0)),
        coupon_discount_total: Math.round(
          Number(orderStats?.couponDiscountTotal || 0),
        ),
      },
    };
  }

  async getCustomers(userId: string, page = 1, limit = 50) {
    const [customers, total] = await this.customerRepository.findAndCount({
      where: { userId },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' } as any,
    });

    // فرانت (جدول مشتریان، داشبورد و ...) بر اساس فرمت snake_case ووکامرس
    // نوشته شده؛ اینجا فیلدهای camelCase موجودیت را به همان قالب نگاشت می‌کنیم
    // تا سازگاری با تمام مصرف‌کننده‌های فعلی حفظ شود.
    const data = customers.map((c: any) => ({
      ...c,
      first_name: c.firstName,
      last_name: c.lastName,
      total_spent: c.totalSpent,
      order_count: c.orderCount,
      last_order: c.lastOrderAt,
      date_created: c.createdAt,
      province: c.province,
      date_of_birth: c.dateOfBirth,
    }));

    return {
      success: true,
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getOrders(userId: string, page = 1, limit = 50) {
    const [orders, total] = await this.orderRepository.findAndCount({
      where: { userId },
      skip: (page - 1) * limit,
      take: limit,
      order: { dateCreated: 'DESC' } as any,
    });

    return {
      success: true,
      data: orders,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getProducts(userId: string, page = 1, limit = 50) {
    const [products, total] = await this.productRepository.findAndCount({
      where: { userId },
      skip: (page - 1) * limit,
      take: limit,
      order: { totalSales: 'DESC' } as any,
    });

    return {
      success: true,
      data: products,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * ✅ همگام‌سازی مشتریان - با پشتیبانی کامل از فیلدهای باشگاه مشتریان + تاریخ تولد
   */
  async syncCustomers(userId: string, customers: any[]) {
    let created = 0;
    let updated = 0;
    let failed = 0;
    const skipped = 0;
    const errors: AppErrorPayload[] = [];

    for (const data of customers) {
      const wpCustomerId = parseInt(
        data.wpCustomerId ?? data.wp_customer_id ?? data.id ?? data.ID ?? 0,
        10,
      );
      if (!wpCustomerId) {
        failed++;
        errors.push(
          buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
            source: 'plugin',
            resource: 'customers',
            recordId: data.id ?? data.ID,
          }),
        );
        continue;
      }

      try {
        const existing = await this.customerRepository.findOne({
          where: { wpCustomerId, userId },
        });

        let dateOfBirth: Date | null = null;
        const rawDob =
          data.dateOfBirth ?? data.date_of_birth ?? data.birthday ?? null;
        if (rawDob) {
          const parsed = new Date(rawDob);
          if (!Number.isNaN(parsed.getTime())) {
            dateOfBirth = parsed;
          } else {
            errors.push(
              buildAppError(APP_ERROR_CODES.DATA_INVALID_DATE, {
                source: 'plugin',
                resource: 'customers',
                recordId: wpCustomerId,
                details: { field: 'dateOfBirth' },
              }),
            );
          }
        }

        const totalSpent = Number(data.totalSpent ?? data.total_spent ?? 0);
        if (!Number.isFinite(totalSpent)) {
          throw new HttpException(
            buildAppError(APP_ERROR_CODES.DATA_INVALID_TOTAL, {
              source: 'plugin',
              resource: 'customers',
              recordId: wpCustomerId,
            }),
            400,
          );
        }

        const payload: any = {
          wpCustomerId,
          wpUserId: parseInt(data.wpUserId ?? data.wp_user_id ?? 0, 10) || null,
          firstName: data.firstName ?? data.first_name ?? '',
          lastName: data.lastName ?? data.last_name ?? '',
          email: data.email ?? null,
          phone: data.phone ?? null,
          dateOfBirth,
          totalSpent,
          orderCount: parseInt(data.orderCount ?? data.order_count ?? 0, 10),
          lastOrderAt: data.lastOrderAt ?? data.last_order ?? null,
          firstOrderAt: data.firstOrderAt ?? data.first_order ?? null,
          isMember:
            data.isMember !== undefined
              ? Boolean(data.isMember)
              : Boolean(data.is_member ?? false),
          memberCode: data.memberCode ?? data.member_code ?? null,
          loyaltyLevel: data.loyaltyLevel ?? data.level ?? 'عادی',
          loyaltyTier: data.loyaltyTier ?? data.loyalty_tier ?? null,
          loyaltyPoints: parseInt(
            data.loyaltyPoints ?? data.loyalty_points ?? 0,
            10,
          ),
          totalPoints: parseInt(data.totalPoints ?? data.total_points ?? 0, 10),
          usablePoints: parseInt(
            data.usablePoints ?? data.usable_points ?? 0,
            10,
          ),
          walletBalance: parseFloat(
            data.walletBalance ?? data.wallet_balance ?? 0,
          ),
          walletDeposit: parseFloat(
            data.walletDeposit ?? data.wallet_deposit ?? 0,
          ),
          walletWithdraw: parseFloat(
            data.walletWithdraw ?? data.wallet_withdraw ?? 0,
          ),
          joinedAt: data.joinedAt ?? data.joined_at ?? null,
          loyaltyLastOrderAt:
            data.loyaltyLastOrderAt ?? data.loyalty_last_order_at ?? null,
          storageType: data.storageType ?? data.storage_type ?? null,
          isActive:
            data.isActive !== undefined
              ? Boolean(data.isActive)
              : data.is_active !== false,
          metadata: data.metadata ?? null,
        };

        if (existing) {
          await this.customerRepository.update((existing as any).id, payload);
          updated++;
        } else {
          await this.customerRepository.save({
            wpCustomerId,
            userId,
            user: { id: userId },
            ...payload,
          });
          created++;
        }
      } catch (error) {
        failed++;
        errors.push(this.toPersistenceError(error, 'customers', wpCustomerId));
      }
    }

    const result = this.buildPluginSyncResult(
      'customers',
      customers.length,
      created,
      updated,
      failed,
      skipped,
      errors,
    );
    this.logger.log(
      `Sync customers status=${result.status} created=${created} updated=${updated} failed=${failed}`,
    );
    return result;
  }

  /**
   * ✅ همگام‌سازی سفارشات - با پشتیبانی کامل از فیلدهای باشگاه مشتریان
   */
  async syncOrders(userId: string, orders: any[]) {
    let created = 0;
    let updated = 0;
    let failed = 0;
    const skipped = 0;
    const errors: AppErrorPayload[] = [];

    for (const data of orders) {
      const wpOrderId = parseInt(
        data.wpOrderId ?? data.wp_order_id ?? data.ID ?? data.id ?? 0,
        10,
      );
      if (!wpOrderId) {
        failed++;
        errors.push(
          buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
            source: 'plugin',
            resource: 'orders',
            recordId: data.id ?? data.ID,
          }),
        );
        continue;
      }

      try {
        const total = Number(data.total ?? 0);
        if (!Number.isFinite(total)) {
          throw new HttpException(
            buildAppError(APP_ERROR_CODES.DATA_INVALID_TOTAL, {
              source: 'plugin',
              resource: 'orders',
              recordId: wpOrderId,
            }),
            400,
          );
        }
        const rawCreated = data.dateCreated ?? data.date_created ?? new Date();
        const dateCreated = new Date(rawCreated);
        if (!Number.isFinite(dateCreated.getTime())) {
          throw new HttpException(
            buildAppError(APP_ERROR_CODES.DATA_INVALID_DATE, {
              source: 'plugin',
              resource: 'orders',
              recordId: wpOrderId,
              details: { field: 'dateCreated' },
            }),
            400,
          );
        }

        const existing = await this.orderRepository.findOne({
          where: { wpOrderId, userId },
        });
        let customerId: string | null = null;
        const wpCustomerId = parseInt(
          data.wpCustomerId ?? data.wp_customer_id ?? 0,
          10,
        );
        const customerMobile =
          data.customerMobile ?? data.customer_mobile ?? data.phone ?? '';

        if (wpCustomerId) {
          const customer = await this.customerRepository.findOne({
            where: { wpCustomerId, userId },
          });
          if (customer) customerId = (customer as any).id;
        } else if (customerMobile) {
          const customer = await this.customerRepository.findOne({
            where: { phone: customerMobile, userId },
          });
          if (customer) customerId = (customer as any).id;
        }

        const payload: any = {
          orderNumber:
            data.orderNumber ?? data.order_number ?? String(wpOrderId),
          status: data.status ?? 'pending',
          total,
          discount: parseFloat(data.discount ?? 0),
          shipping: parseFloat(data.shipping ?? 0),
          currency: data.currency ?? 'IRT',
          paymentMethod: data.paymentMethod ?? data.payment_method ?? null,
          items: data.items ?? null,
          billingAddress: data.billingAddress ?? data.billing_address ?? null,
          shippingAddress:
            data.shippingAddress ?? data.shipping_address ?? null,
          dateCreated,
          dateCompleted: data.dateCompleted ?? data.date_completed ?? null,
          wpCustomerId: wpCustomerId || null,
          customerId,
          loyaltyPointsUsed: parseInt(
            data.loyaltyPointsUsed ?? data.points_used ?? 0,
            10,
          ),
          loyaltyDiscountAmount: parseFloat(
            data.loyaltyDiscountAmount ??
              data.points_discount_amount ??
              data.points_discount ??
              0,
          ),
          loyaltyPointsEarned: parseInt(
            data.loyaltyPointsEarned ?? data.points_earned ?? 0,
            10,
          ),
          loyaltyMemberCode: data.loyaltyMemberCode ?? data.member_code ?? null,
          loyaltyCustomerMobile:
            data.loyaltyCustomerMobile ?? data.customer_mobile ?? null,
          loyaltyProcessed:
            data.loyaltyProcessed !== undefined
              ? Boolean(data.loyaltyProcessed)
              : Boolean(data.loyalty_processed ?? false),
        };

        if (existing) {
          await this.orderRepository.update((existing as any).id, payload);
          updated++;
        } else {
          await this.orderRepository.save({
            wpOrderId,
            userId,
            user: { id: userId },
            ...payload,
          });
          created++;
        }
      } catch (error) {
        failed++;
        errors.push(this.toPersistenceError(error, 'orders', wpOrderId));
      }
    }

    const result = this.buildPluginSyncResult(
      'orders',
      orders.length,
      created,
      updated,
      failed,
      skipped,
      errors,
    );
    this.logger.log(
      `Sync orders status=${result.status} created=${created} updated=${updated} failed=${failed}`,
    );
    return result;
  }

  async syncProducts(userId: string, products: any[]) {
    let created = 0;
    let updated = 0;
    let failed = 0;
    const skipped = 0;
    const errors: AppErrorPayload[] = [];

    for (const data of products) {
      const wpProductId = parseInt(
        data.wpProductId ?? data.wp_product_id ?? data.ID ?? data.id ?? 0,
        10,
      );
      if (!wpProductId) {
        failed++;
        errors.push(
          buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
            source: 'plugin',
            resource: 'products',
            recordId: data.id ?? data.ID,
          }),
        );
        continue;
      }

      try {
        const price = Number(data.price ?? 0);
        const regularPrice = Number(
          data.regularPrice ?? data.regular_price ?? 0,
        );
        const salePrice = Number(data.salePrice ?? data.sale_price ?? 0);
        if (![price, regularPrice, salePrice].every(Number.isFinite)) {
          throw new HttpException(
            buildAppError(APP_ERROR_CODES.DATA_INVALID_PRICE, {
              source: 'plugin',
              resource: 'products',
              recordId: wpProductId,
            }),
            400,
          );
        }

        const existing = await this.productRepository.findOne({
          where: { wpProductId, userId },
        });
        const payload: any = {
          name: data.name ?? '',
          sku: data.sku ?? null,
          description: data.description ?? null,
          price,
          regularPrice,
          salePrice,
          stockQuantity: parseInt(
            data.stockQuantity ?? data.stock_quantity ?? 0,
            10,
          ),
          stockStatus: data.stockStatus ?? data.stock_status ?? null,
          categories: data.categories ?? null,
          tags: data.tags ?? null,
          images: data.images ?? null,
          mainImage: data.mainImage ?? data.main_image ?? null,
          isActive:
            data.isActive !== undefined
              ? Boolean(data.isActive)
              : data.is_active !== false,
          totalSales: parseInt(data.totalSales ?? data.total_sales ?? 0, 10),
          totalRevenue: parseFloat(
            data.totalRevenue ?? data.total_revenue ?? 0,
          ),
          purchasePoints: parseInt(
            data.purchasePoints ?? data.purchase_points ?? 0,
            10,
          ),
          metadata: data.metadata ?? null,
        };

        if (existing) {
          await this.productRepository.update((existing as any).id, payload);
          updated++;
        } else {
          await this.productRepository.save({
            wpProductId,
            userId,
            user: { id: userId },
            ...payload,
          });
          created++;
        }
      } catch (error) {
        failed++;
        errors.push(this.toPersistenceError(error, 'products', wpProductId));
      }
    }

    const result = this.buildPluginSyncResult(
      'products',
      products.length,
      created,
      updated,
      failed,
      skipped,
      errors,
    );
    this.logger.log(
      `Sync products status=${result.status} created=${created} updated=${updated} failed=${failed}`,
    );
    return result;
  }

  /**
   * ✅ همگام‌سازی کامل یکباره (برای تست sync از پنل)
   */
  async syncAll(
    userId: string,
    data: { customers?: any[]; orders?: any[]; products?: any[] },
  ) {
    const results: Record<string, any> = {};
    const resources: SyncResourceResult[] = [];

    if (data.customers) {
      results.customers = await this.syncCustomers(userId, data.customers);
      resources.push(results.customers.resourceResult);
    }
    if (data.orders) {
      results.orders = await this.syncOrders(userId, data.orders);
      resources.push(results.orders.resourceResult);
    }
    if (data.products) {
      results.products = await this.syncProducts(userId, data.products);
      resources.push(results.products.resourceResult);
    }

    const summary = calculateSyncRunSummary(resources);
    return {
      success:
        summary.status === 'success' || summary.status === 'partial_success',
      status: summary.status,
      message: summary.userMessage,
      data: results,
      resources,
      summary,
    };
  }

  /**
   * ساخت مشتری از پنل CRM داخل وردپرس/ووکامرس
   */
  async createCustomerFromPanel(userId: string, dto: CreatePluginCustomerDto) {
    if (!dto?.full_name?.trim()) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        { resource: 'customers' },
        { userMessage: 'نام و نام خانوادگی الزامی است.' },
      );
    }
    if (!dto?.mobile?.trim()) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        { resource: 'customers' },
        { userMessage: 'شماره موبایل الزامی است.' },
      );
    }
    if (!/^09\d{9}$/.test(dto.mobile.trim())) {
      this.fail(APP_ERROR_CODES.DATA_INVALID_PHONE, { resource: 'customers' });
    }
    if (!dto?.password?.trim()) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        { resource: 'customers' },
        { userMessage: 'رمز عبور الزامی است.' },
      );
    }
    if (dto.password.length < 6) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        { resource: 'customers' },
        { userMessage: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' },
      );
    }

    const apiToken = await this.apiTokenRepository.findOne({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' } as any,
    });
    if (!apiToken || !(apiToken as any).token) {
      this.fail(APP_ERROR_CODES.AUTH_TOKEN_MISSING, { resource: 'customers' });
    }

    let siteUrl = (apiToken as any).siteUrl || (apiToken as any).domain || '';
    if (!siteUrl) {
      const verifiedSite = await this.siteKeysRepository.findOne({
        where: { userId, verified: true },
        order: { createdAt: 'DESC' } as any,
      });
      siteUrl = (verifiedSite as any)?.domain || '';
    }
    if (!siteUrl) {
      this.fail(APP_ERROR_CODES.AUTH_SITE_MISMATCH, { resource: 'customers' });
    }

    const candidates = this.buildWordPressCandidates(siteUrl);
    if (!candidates.length) {
      this.fail(
        APP_ERROR_CODES.VALIDATION_FAILED,
        { resource: 'customers' },
        { userMessage: 'آدرس سایت متصل معتبر نیست.' },
      );
    }

    const requestBody: Record<string, any> = {
      full_name: dto.full_name.trim(),
      mobile: dto.mobile.trim(),
      email: dto.email?.trim() || '',
      password: dto.password,
    };
    if ((dto as any).birthday)
      requestBody.date_of_birth = (dto as any).birthday;
    if ((dto as any).date_of_birth)
      requestBody.date_of_birth = (dto as any).date_of_birth;

    let lastError = buildAppError(APP_ERROR_CODES.WP_PLUGIN_INACTIVE, {
      source: 'wordpress',
      resource: 'customers',
    });

    for (const targetUrl of candidates) {
      let confirmedCustomer: any | null = null;
      let responseMessage = '';
      try {
        this.logger.log(`Creating WordPress customer on: ${targetUrl}`);
        const response = await firstValueFrom(
          this.httpService.post(
            `${targetUrl}/wp-json/woocaplus/v1/customers`,
            requestBody,
            {
              timeout: 15000,
              headers: {
                Authorization: `Bearer ${(apiToken as any).token}`,
                'Content-Type': 'application/json',
                'X-Site-Url': targetUrl,
              },
              httpsAgent: this.createHttpsAgent(targetUrl),
              validateStatus: () => true,
            },
          ),
        );
        const responseData = response.data || {};
        const createdCustomer = responseData?.data || responseData;
        const createdMobile = String(
          createdCustomer?.phone || createdCustomer?.mobile || '',
        ).trim();
        if (
          response.status >= 200 &&
          response.status < 300 &&
          responseData?.success === true &&
          createdCustomer?.id &&
          createdMobile === dto.mobile.trim()
        ) {
          confirmedCustomer = createdCustomer;
          responseMessage = responseData?.message || 'مشتری با موفقیت ثبت شد';
        } else {
          lastError = this.normalizePluginError(
            { status: response.status, data: responseData },
            { source: 'wordpress', resource: 'customers' },
          );
          if (
            response.status >= 200 &&
            response.status < 300 &&
            responseData?.success === true
          ) {
            lastError = buildAppError(
              APP_ERROR_CODES.NETWORK_INVALID_JSON,
              { source: 'wordpress', resource: 'customers' },
              { userMessage: 'پاسخ ثبت مشتری کامل یا قابل تأیید نیست.' },
            );
          }
        }
      } catch (error) {
        lastError = this.normalizePluginError(error, {
          source: 'wordpress',
          resource: 'customers',
        });
      }

      if (confirmedCustomer) {
        try {
          const panelCustomer = await this.persistCreatedCustomer(
            userId,
            confirmedCustomer,
          );
          return {
            success: true,
            message: responseMessage,
            data: panelCustomer,
          };
        } catch (error) {
          const normalized = this.normalizePluginError(error, {
            source: 'database',
            resource: 'customers',
            recordId: confirmedCustomer?.id,
          });
          const persistenceError = buildAppError(
            normalized.code === APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING
              ? normalized.code
              : APP_ERROR_CODES.DB_WRITE_FAILED,
            {
              source: 'database',
              resource: 'customers',
              recordId: confirmedCustomer?.id,
              rawCode: normalized.rawCode,
            },
          );
          this.throwPayload(persistenceError);
        }
      }

      this.logger.warn(
        `Create customer failed target=${targetUrl} code=${lastError.code}`,
      );
    }
    this.throwPayload(lastError);
  }

  private async persistCreatedCustomer(userId: string, createdCustomer: any) {
    const wpCustomerId = Number(createdCustomer?.id);
    if (!Number.isInteger(wpCustomerId) || wpCustomerId <= 0) {
      this.fail(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
        resource: 'customers',
      });
    }

    const fullName = String(createdCustomer?.full_name || '').trim();
    const firstName = String(
      createdCustomer?.first_name || fullName.split(/\s+/)[0] || '',
    ).trim();
    const lastName = String(
      createdCustomer?.last_name ||
        fullName.split(/\s+/).slice(1).join(' ') ||
        '',
    ).trim();
    const phone = String(
      createdCustomer?.phone || createdCustomer?.mobile || '',
    ).trim();
    const email = String(createdCustomer?.email || '').trim() || null;
    const sourceUpdatedAt = createdCustomer?.date_created
      ? new Date(createdCustomer.date_created)
      : new Date();

    const payload: Partial<Customer> = {
      wpCustomerId,
      wpUserId:
        Number(createdCustomer?.wp_user_id || wpCustomerId) || wpCustomerId,
      firstName,
      lastName,
      phone,
      email,
      isMember: false,
      memberCode: null,
      loyaltyLevel: null,
      loyaltyTier: null,
      totalPoints: 0,
      usablePoints: 0,
      walletBalance: 0,
      storageType: 'woocommerce',
      sourceUpdatedAt: Number.isNaN(sourceUpdatedAt.getTime())
        ? new Date()
        : sourceUpdatedAt,
      lastSeenAt: new Date(),
    };

    const existing = await this.customerRepository.findOne({
      where: { userId, wpCustomerId },
    });

    if (existing) {
      await this.customerRepository.update(existing.id, payload);
      return { ...existing, ...payload, id: existing.id };
    }

    return this.customerRepository.save({
      ...payload,
      userId,
      user: { id: userId },
    } as any);
  }

  async generateToken(
    userId: string,
    siteUrl?: string,
    siteName?: string,
  ): Promise<{ token: string; secretKey: string }> {
    const pluginSecret = process.env.PLUGIN_JWT_SECRET?.trim();
    if (!pluginSecret) {
      this.logger.error('PLUGIN_JWT_SECRET is not configured');
      this.fail(
        APP_ERROR_CODES.INTERNAL_ERROR,
        {},
        {
          userTitle: 'صدور توکن در دسترس نیست',
          userMessage: 'صدور توکن افزونه روی سرور پیکربندی نشده است.',
          retryable: false,
          actionCode: 'CONTACT_SUPPORT',
        },
      );
    }

    const user = await this.usersService.findById(userId);

    if (siteUrl) {
      const normalizedUrl = this.normalizeUrl(siteUrl);
      const existingSite = await this.apiTokenRepository.findOne({
        where: { siteUrl: normalizedUrl, isActive: true },
      });

      if (existingSite && (existingSite as any).userId !== userId) {
        this.fail(
          APP_ERROR_CODES.CONFLICT,
          {},
          { userMessage: 'این سایت قبلاً ثبت شده است.' },
        );
      }
    }

    await this.apiTokenRepository.update(
      { userId, isActive: true },
      { isActive: false },
    );

    const secretKey = crypto.randomBytes(32).toString('hex');
    const normalizedUrl = siteUrl ? this.normalizeUrl(siteUrl) : undefined;

    const payload = {
      sub: (user as any).id,
      username: (user as any).username,
      plan: (user as any).plan?.slug,
      type: 'plugin',
      siteUrl: normalizedUrl,
      siteName: siteName || normalizedUrl,
    };

    const token = this.jwtService.sign(payload, {
      secret: pluginSecret,
      expiresIn: '90d',
    });

    await this.apiTokenRepository.save({
      token,
      secretKey,
      name: siteName || 'افزونه ووکامرس',
      userId: (user as any).id,
      user,
      siteUrl: normalizedUrl,
      siteName: siteName || normalizedUrl,
      domain: normalizedUrl,
      isActive: true,
      permissions: [
        'read:customers',
        'read:orders',
        'read:products',
        'write:sync',
        'read:loyalty',
      ],
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isHandshaked: false,
      lastHandshakeAt: null,
      handshakeData: null,
    } as any);

    return { token, secretKey };
  }

  async verifyToken(token: string, siteUrl?: string): Promise<any> {
    try {
      const pluginSecret = process.env.PLUGIN_JWT_SECRET?.trim();
      if (!pluginSecret) {
        this.fail(
          APP_ERROR_CODES.INTERNAL_ERROR,
          {},
          {
            userTitle: 'اعتبارسنجی افزونه در دسترس نیست',
            userMessage: 'اعتبارسنجی افزونه روی سرور پیکربندی نشده است.',
            retryable: false,
            actionCode: 'CONTACT_SUPPORT',
          },
        );
      }

      const apiToken = await this.apiTokenRepository.findOne({
        where: { token, isActive: true },
        relations: ['user', 'user.plan'],
      });
      if (!apiToken) this.fail(APP_ERROR_CODES.AUTH_TOKEN_INVALID);

      if (
        (apiToken as any).expiresAt &&
        new Date() > (apiToken as any).expiresAt
      ) {
        await this.apiTokenRepository.update((apiToken as any).id, {
          isActive: false,
        });
        this.fail(APP_ERROR_CODES.AUTH_TOKEN_EXPIRED);
      }
      if (
        (apiToken as any).siteUrl &&
        siteUrl &&
        this.normalizeUrl(siteUrl) !==
          this.normalizeUrl((apiToken as any).siteUrl)
      ) {
        this.fail(APP_ERROR_CODES.AUTH_SITE_MISMATCH);
      }
      if ((apiToken as any).siteUrl && !siteUrl) {
        this.fail(
          APP_ERROR_CODES.AUTH_SITE_MISMATCH,
          {},
          {
            userMessage: 'آدرس سایت برای اعتبارسنجی اتصال الزامی است.',
          },
        );
      }

      const decoded = this.jwtService.verify(token, { secret: pluginSecret });
      if (
        decoded?.type !== 'plugin' ||
        decoded?.sub !== (apiToken as any).userId
      ) {
        this.fail(APP_ERROR_CODES.AUTH_TOKEN_INVALID);
      }

      await this.apiTokenRepository.update((apiToken as any).id, {
        lastUsedAt: new Date(),
      });
      const { password, refreshToken, otpCode, otpExpiresAt, ...user } = (
        apiToken as any
      ).user;
      return {
        valid: true,
        success: true,
        connected: true,
        user: { ...user, plan: (apiToken as any).user.plan },
        site: {
          url: (apiToken as any).siteUrl,
          name: (apiToken as any).siteName,
        },
        permissions: (apiToken as any).permissions,
        message: 'توکن معتبر است',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        this.fail(APP_ERROR_CODES.AUTH_TOKEN_EXPIRED);
      }
      this.fail(APP_ERROR_CODES.AUTH_TOKEN_INVALID);
    }
  }

  async getActiveToken(userId: string): Promise<ApiToken | null> {
    return this.apiTokenRepository.findOne({
      where: { userId, isActive: true },
    });
  }

  async getActiveTokenById(id: string): Promise<ApiToken | null> {
    return this.apiTokenRepository.findOne({
      where: { id, isActive: true },
    });
  }

  async getActiveTokenByValue(token: string): Promise<ApiToken | null> {
    return this.apiTokenRepository.findOne({
      where: { token, isActive: true },
    });
  }

  async getOrCreateToken(userId: string, siteUrl?: string, siteName?: string) {
    const existing = await this.getActiveToken(userId);

    if (existing) {
      if (siteUrl && !(existing as any).siteUrl) {
        await this.apiTokenRepository.update((existing as any).id, {
          siteUrl: this.normalizeUrl(siteUrl),
          siteName: siteName || this.normalizeUrl(siteUrl),
          domain: this.normalizeUrl(siteUrl),
        });
      }

      return {
        token: (existing as any).token,
        secretKey: (existing as any).secretKey,
      };
    }

    return this.generateToken(userId, siteUrl, siteName);
  }

  async deactivateToken(userId: string) {
    await this.apiTokenRepository.update(
      { userId, isActive: true },
      { isActive: false },
    );
  }

  async refreshToken(oldToken: string): Promise<{ token: string }> {
    try {
      const pluginSecret = process.env.PLUGIN_JWT_SECRET?.trim();
      if (!pluginSecret) {
        this.fail(
          APP_ERROR_CODES.INTERNAL_ERROR,
          {},
          {
            userTitle: 'اعتبارسنجی افزونه در دسترس نیست',
            userMessage: 'اعتبارسنجی افزونه روی سرور پیکربندی نشده است.',
            retryable: false,
            actionCode: 'CONTACT_SUPPORT',
          },
        );
      }
      const decoded = this.jwtService.verify(oldToken, {
        secret: pluginSecret,
      });
      const apiToken = await this.apiTokenRepository.findOne({
        where: { token: oldToken },
      });
      if (!apiToken) this.fail(APP_ERROR_CODES.AUTH_TOKEN_INVALID);
      await this.apiTokenRepository.update((apiToken as any).id, {
        isActive: false,
      });
      const result = await this.generateToken(
        decoded.sub,
        (apiToken as any).siteUrl,
        (apiToken as any).siteName,
      );
      return { token: result.token };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        this.fail(APP_ERROR_CODES.AUTH_TOKEN_EXPIRED);
      }
      this.fail(APP_ERROR_CODES.AUTH_TOKEN_INVALID);
    }
  }

  async getUserTokens(userId: string): Promise<ApiToken[]> {
    return this.apiTokenRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' } as any,
    });
  }

  async getAllActiveTokens(): Promise<ApiToken[]> {
    return this.apiTokenRepository.find({
      where: { isActive: true },
      relations: ['user'],
    });
  }

  async deleteToken(tokenId: string): Promise<void> {
    await this.apiTokenRepository.delete(tokenId);
  }

  async checkSiteConnection(userId: string): Promise<{
    connected: boolean;
    state:
      | 'plugin_not_installed'
      | 'plugin_inactive'
      | 'waiting_for_completion'
      | 'connecting'
      | 'connected'
      | 'authentication_failed'
      | 'disconnected'
      | 'connection_error';
    siteUrl: string | null;
    message: string;
    code?: AppErrorCode;
    error?: AppErrorPayload;
  }> {
    const pendingSite = await this.siteKeysRepository.findOne({
      where: { userId, verified: false },
      order: { createdAt: 'DESC' } as any,
    });

    // A pending registration always wins. An old active token must never turn
    // a site which has not completed the current handshake into “connected”.
    if (pendingSite) {
      return {
        connected: false,
        state: 'waiting_for_completion',
        siteUrl: (pendingSite as any).domain,
        message:
          'دامنه ثبت شده است، اما اتصال خودکار هنوز کامل نشده؛ بررسی مجدد را اجرا کنید.',
      };
    }

    const verifiedSite = await this.siteKeysRepository.findOne({
      where: { userId, verified: true },
      order: { createdAt: 'DESC' } as any,
    });

    const siteRecord = verifiedSite;

    if (!siteRecord) {
      return {
        connected: false,
        state: 'disconnected',
        siteUrl: null,
        message: 'سایتی ثبت نشده است',
      };
    }

    const token = await this.getActiveToken(userId);

    if (!token) {
      return {
        connected: false,
        state: 'authentication_failed',
        siteUrl: (siteRecord as any).domain,
        message: 'توکن اتصال یافت نشد',
        code: APP_ERROR_CODES.AUTH_TOKEN_MISSING,
        error: buildAppError(APP_ERROR_CODES.AUTH_TOKEN_MISSING, {
          source: 'plugin',
        }),
      };
    }

    const probe = await this.probeWordPressPlugin(
      token,
      (siteRecord as any).domain,
    );

    if (!probe.connected) {
      return {
        connected: false,
        state: probe.state,
        siteUrl: (siteRecord as any).domain,
        message: probe.message,
        code: probe.error?.code,
        error: probe.error,
      };
    }

    return {
      connected: true,
      state: 'connected',
      siteUrl: (siteRecord as any).domain,
      message: 'اتصال برقرار است',
    };
  }

  async verifyTokenWithWordPress(
    apiToken: ApiToken,
    fullUrl?: string,
  ): Promise<boolean> {
    const probe = await this.probeWordPressPlugin(apiToken, fullUrl);
    if (probe.connected) return true;
    if (probe.error) this.throwPayload(probe.error);
    return false;
  }

  private async probeWordPressPlugin(
    apiToken: ApiToken,
    fullUrl?: string,
  ): Promise<{
    connected: boolean;
    state:
      | 'plugin_not_installed'
      | 'plugin_inactive'
      | 'authentication_failed'
      | 'connection_error';
    message: string;
    error?: AppErrorPayload;
  }> {
    const candidates = this.buildWordPressCandidates(
      fullUrl || (apiToken as any).siteUrl,
    );
    if (!candidates.length) {
      const error = buildAppError(APP_ERROR_CODES.AUTH_SITE_MISMATCH, {
        source: 'plugin',
      });
      return {
        connected: false,
        state: 'connection_error',
        message: error.userMessage,
        error,
      };
    }

    const maxAttempts = 3;
    let lastError = buildAppError(APP_ERROR_CODES.WP_PLUGIN_INACTIVE, {
      source: 'wordpress',
    });

    for (const targetUrl of candidates) {
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const response = await firstValueFrom(
            this.httpService.post(
              `${targetUrl}/wp-json/woocaplus/v1/verify-token`,
              { siteUrl: targetUrl },
              {
                timeout: this.wordpressProbeTimeoutMs,
                headers: {
                  Authorization: `Bearer ${(apiToken as any).token}`,
                  'Content-Type': 'application/json',
                  'X-Site-Url': targetUrl,
                },
                httpsAgent: this.createHttpsAgent(targetUrl),
                validateStatus: () => true,
              },
            ),
          );
          if (
            response.status >= 200 &&
            response.status < 300 &&
            response.data?.valid === true &&
            response.data?.success === true
          ) {
            return { connected: true, state: 'connection_error', message: '' };
          }

          lastError = this.normalizePluginError(
            { status: response.status, data: response.data },
            { source: 'wordpress', attempt },
          );
          if (response.status === 404) {
            lastError = buildAppError(APP_ERROR_CODES.WP_PLUGIN_INACTIVE, {
              source: 'wordpress',
              attempt,
              httpStatus: response.status,
            });
            return {
              connected: false,
              state: 'plugin_not_installed',
              message: lastError.userMessage,
              error: lastError,
            };
          }
          if (response.status === 401 || response.status === 403) {
            lastError = buildAppError(
              response.status === 401
                ? APP_ERROR_CODES.AUTH_TOKEN_INVALID
                : APP_ERROR_CODES.AUTH_PERMISSION_DENIED,
              { source: 'plugin', attempt, httpStatus: response.status },
            );
            return {
              connected: false,
              state: 'authentication_failed',
              message: lastError.userMessage,
              error: lastError,
            };
          }
        } catch (error) {
          lastError = this.normalizePluginError(error, {
            source: 'wordpress',
            attempt,
          });
        }

        this.logger.warn(
          `WordPress verification failed target=${targetUrl} attempt=${attempt}/${maxAttempts} code=${lastError.code}`,
        );
        if (!lastError.retryable) break;
        if (attempt < maxAttempts) {
          await new Promise((resolve) =>
            setTimeout(resolve, Math.min(250 * 2 ** (attempt - 1), 1000)),
          );
        }
      }
    }

    return {
      connected: false,
      state:
        lastError.code === APP_ERROR_CODES.WP_PLUGIN_INACTIVE
          ? 'plugin_inactive'
          : 'connection_error',
      message: lastError.userMessage,
      error: lastError,
    };
  }

  private async getWordPressSiteInfo(
    apiToken: ApiToken,
    fullUrl?: string,
  ): Promise<Record<string, unknown> | null> {
    for (const targetUrl of this.buildWordPressCandidates(
      fullUrl || (apiToken as any).siteUrl,
    )) {
      try {
        const response = await firstValueFrom(
          this.httpService.get(`${targetUrl}/wp-json/woocaplus/v1/site-info`, {
            timeout: this.wordpressProbeTimeoutMs,
            headers: {
              Authorization: `Bearer ${(apiToken as any).token}`,
              'X-Site-Url': targetUrl,
            },
            httpsAgent: this.createHttpsAgent(targetUrl),
            validateStatus: () => true,
          }),
        );
        if (
          response.status >= 200 &&
          response.status < 300 &&
          response.data?.success === true &&
          response.data?.data
        ) {
          return response.data.data;
        }
      } catch (error) {
        const normalized = this.normalizePluginError(error, {
          source: 'wordpress',
        });
        this.logger.warn(
          `WordPress site-info request failed target=${targetUrl} code=${normalized.code}`,
        );
      }
    }
    return null;
  }

  private buildWordPressCandidates(url?: string): string[] {
    const raw = (url || '').trim();
    if (!raw) {
      return [];
    }

    const normalizedDomain = this.normalizeUrl(raw);
    const hasProtocol = raw.startsWith('http://') || raw.startsWith('https://');
    const candidates = new Set<string>();

    if (hasProtocol) {
      candidates.add(raw.replace(/\/+$/, ''));
    }

    candidates.add(`https://${normalizedDomain}`);

    if (hasProtocol && raw.startsWith('http://')) {
      candidates.add(`http://${normalizedDomain}`);
    }

    return Array.from(candidates).map((item) => item.replace(/\/+$/, ''));
  }

  private createHttpsAgent(targetUrl: string): https.Agent {
    return new https.Agent({
      rejectUnauthorized: !this.canUseLocalSelfSignedCertificate(targetUrl),
    });
  }

  private canUseLocalSelfSignedCertificate(targetUrl: string): boolean {
    if (process.env.NODE_ENV === 'production') {
      return false;
    }

    try {
      const hostname = new URL(targetUrl).hostname.toLowerCase();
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

  private normalizeExternalUrl(url: string): string {
    if (!url) return '';
    let normalized = url.trim();
    if (
      !normalized.startsWith('http://') &&
      !normalized.startsWith('https://')
    ) {
      normalized = `https://${normalized}`;
    }
    return normalized.replace(/\/+$/, '');
  }

  private normalizeUrl(url: string): string {
    let normalized = (url || '').trim().toLowerCase();
    if (!normalized) {
      return '';
    }
    normalized = normalized.replace(/\/+$/, '');
    normalized = normalized.replace(/^(https?:\/\/)www\./, '$1');
    normalized = normalized.replace(/^www\./, '');
    normalized = normalized.replace(/^https?:\/\//, '');
    return normalized;
  }
}
