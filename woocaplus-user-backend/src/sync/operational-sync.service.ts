/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call */
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { Repository } from 'typeorm';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { PluginService } from '../plugin/plugin.service';
import { SyncState, SyncEntityType } from './entities/sync-state.entity';
import { SyncMetricsService } from './sync-metrics.service';
import { OrderLineItemsService } from '../club-analytics/order-line-items.service';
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

interface PageWriteResult {
  total: number;
  succeeded: number;
  failed: number;
  skipped: number;
  errors: SyncRecordError[];
}

export interface OperationalSyncResult {
  success: boolean;
  status: SyncRunStatus;
  message: string;
  counts: Record<string, number>;
  resources: SyncResourceResult[];
  summary: SyncRunSummary;
  error?: AppErrorPayload;
}

@Injectable()
export class OperationalSyncService {
  private readonly logger = new Logger(OperationalSyncService.name);

  constructor(
    private readonly http: HttpService,
    private readonly plugin: PluginService,
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(SyncState) private readonly states: Repository<SyncState>,
    private readonly metrics: SyncMetricsService,
    private readonly orderLineItems: OrderLineItemsService,
  ) {}

  /** Backward-compatible counts-only method for current worker callers. */
  async syncSite(apiTokenId: string): Promise<Record<string, number>> {
    const result = await this.syncSiteDetailed(apiTokenId);
    if (result.status === 'failed' && result.error) {
      throw new HttpException(result.error, result.error.httpStatus);
    }
    return result.counts;
  }

  async syncSiteDetailed(
    apiTokenId: string,
    runId?: string,
    requestId?: string,
  ): Promise<OperationalSyncResult> {
    const token = await this.plugin.getActiveTokenById(apiTokenId);

    if (!token?.siteUrl) {
      throwAppError(APP_ERROR_CODES.AUTH_TOKEN_MISSING, {
        source: 'plugin',
        runId,
        requestId,
      });
    }
    if (!token.userId) {
      throwAppError(APP_ERROR_CODES.TENANT_SCOPE_INVALID, {
        source: 'backend',
        runId,
        requestId,
      });
    }

    this.logger.log(
      `Operational sync start user=${token.userId} site=${token.siteUrl} runId=${runId || '-'} requestId=${requestId || '-'}`,
    );

    try {
      const verified = await this.plugin.verifyTokenWithWordPress(
        token,
        token.siteUrl,
      );
      if (!verified) {
        throwAppError(APP_ERROR_CODES.AUTH_TOKEN_INVALID, {
          source: 'plugin',
          runId,
          requestId,
        });
      }
    } catch (error) {
      const normalized = this.toAppError(error, {
        source: 'plugin',
        runId,
        requestId,
      });
      const summary = {
        ...calculateSyncRunSummary([]),
        status: 'failed' as const,
        userTitle: normalized.userTitle,
        userMessage: normalized.userMessage,
      };
      return {
        success: false,
        status: 'failed',
        message: normalized.userMessage,
        counts: {},
        resources: [],
        summary,
        error: normalized,
      };
    }

    const runSeenAt = new Date();
    const resources: SyncResourceResult[] = [];

    for (const entity of [
      'customers',
      'orders',
      'products',
    ] as SyncEntityType[]) {
      resources.push(
        await this.syncEntity(token, entity, runSeenAt, runId, requestId),
      );
    }

    const customerResult = resources.find(
      (item) => item.resource === 'customers',
    );
    const orderResult = resources.find((item) => item.resource === 'orders');

    if (
      customerResult?.status !== 'failed' &&
      orderResult?.status !== 'failed'
    ) {
      try {
        await this.bulkLinkOrders(token.userId);
      } catch (error) {
        this.appendResourceWarning(
          resources,
          'orders',
          this.toAppError(error, {
            source: 'database',
            resource: 'orders',
            runId,
            requestId,
            details: { operation: 'bulk-link-orders' },
          }),
        );
      }
    }

    const summary = calculateSyncRunSummary(resources);
    const counts = Object.fromEntries(
      resources.map((item) => [item.resource, item.succeeded]),
    );
    const success =
      summary.status === 'success' || summary.status === 'partial_success';

    this.logger.log(
      `Operational sync finished user=${token.userId} status=${summary.status} total=${summary.total} succeeded=${summary.succeeded} failed=${summary.failed} resources=${resources
        .map(
          (item) =>
            `${item.resource}:${item.status}:${item.succeeded}/${item.total}`,
        )
        .join(',')}`,
    );

    return {
      success,
      status: summary.status,
      message: summary.userMessage,
      counts,
      resources,
      summary,
      ...(!success
        ? {
            error: buildAppError(APP_ERROR_CODES.SYNC_RESOURCE_FAILED, {
              source: 'worker',
              runId,
              requestId,
              details: { failedResources: summary.failedResources },
            }),
          }
        : {}),
    };
  }

  private async syncEntity(
    token: any,
    entity: SyncEntityType,
    runSeenAt: Date,
    runId?: string,
    requestId?: string,
  ): Promise<SyncResourceResult> {
    const resource = entity as SyncResource;
    const startedAt = new Date().toISOString();
    let total = 0;
    let succeeded = 0;
    let failed = 0;
    let skipped = 0;
    const errors: SyncRecordError[] = [];
    let completedAllPages = true;
    let pageNumber = 0;

    try {
      let state = await this.states.findOne({
        where: { apiTokenId: token.id, entityType: entity },
      });
      if (!state) {
        state = this.states.create({
          apiTokenId: token.id,
          userId: token.userId,
          entityType: entity,
          checkpoint: null,
          cursor: null,
        });
      }

      const reconciliationDue =
        !state.lastFullReconciliationAt ||
        Date.now() - state.lastFullReconciliationAt.getTime() >
          Number(process.env.SYNC_FULL_RECONCILE_MS || 604800000);

      const persistedCursor = state.cursor || null;
      const resumed = persistedCursor !== null;

      const full =
        persistedCursor && state.lastFullReconciliationAt
          ? false
          : reconciliationDue;

      let cursor: string | null = persistedCursor;
      let pageSize = this.syncPageSize();
      const minPageSize = this.syncMinPageSize(pageSize);

      this.logger.log(
        `Sync resource start resource=${resource} mode=${full ? 'full' : 'incremental'} resumed=${resumed} cursor=${cursor ? 'yes' : 'no'} checkpoint=${state.checkpoint?.toISOString() || '-'} pageSize=${pageSize}`,
      );

      do {
        pageNumber++;
        const params = new URLSearchParams();

        if (!full && state.checkpoint) {
          params.set('modified_after', state.checkpoint.toISOString());
        }
        if (cursor) {
          params.set('cursor', cursor);
        }

        let response: any;

        for (;;) {
          params.set('per_page', String(pageSize));

          this.logger.log(
            `Sync page request resource=${resource} page=${pageNumber} pageSize=${pageSize} cursor=${cursor ? 'yes' : 'no'} modifiedAfter=${params.get('modified_after') || '-'}`,
          );

          try {
            response = await firstValueFrom(
              this.http.get(
                `${this.siteUrl(token.siteUrl)}/wp-json/woocaplus/v1/${entity}?${params}`,
                {
                  timeout: Number(process.env.SYNC_HTTP_TIMEOUT_MS || 30000),
                  headers: {
                    Authorization: `Bearer ${token.token}`,
                    'X-Site-Url': this.siteUrl(token.siteUrl),
                  },
                },
              ),
            );
            break;
          } catch (error) {
            let normalized = this.toAppError(error, {
              source: 'wordpress',
              resource,
              runId,
              requestId,
            });

            if (
              normalized.httpStatus === 404 &&
              normalized.code === APP_ERROR_CODES.NOT_FOUND
            ) {
              normalized = buildAppError(APP_ERROR_CODES.WP_REST_NO_ROUTE, {
                source: 'wordpress',
                resource,
                runId,
                requestId,
                httpStatus: normalized.httpStatus,
              });
            } else if (
              normalized.httpStatus >= 500 &&
              normalized.code === APP_ERROR_CODES.BACKEND_INTERNAL_ERROR
            ) {
              normalized = buildAppError(APP_ERROR_CODES.WP_FATAL_ERROR, {
                source: 'wordpress',
                resource,
                runId,
                requestId,
                httpStatus: normalized.httpStatus,
              });
            }

            if (
              normalized.code === APP_ERROR_CODES.NETWORK_TIMEOUT &&
              pageSize > minPageSize
            ) {
              const previousPageSize = pageSize;
              pageSize = Math.max(
                minPageSize,
                Math.floor(previousPageSize / 2),
              );

              this.logger.warn(
                `WordPress sync page timed out resource=${resource} pageSize=${previousPageSize}; retrying same cursor with pageSize=${pageSize}`,
              );
              continue;
            }

            throw new HttpException(normalized, normalized.httpStatus);
          }
        }

        if (!response.data?.success || !Array.isArray(response.data.data)) {
          const normalized = normalizeExternalError(
            {
              code: response.data?.code,
              message: response.data?.message,
              status: response.status,
              data: response.data?.data,
            },
            {
              source: 'wordpress',
              resource,
              runId,
              requestId,
            },
          );
          const invalidResponse =
            response.status === 404 &&
            normalized.code === APP_ERROR_CODES.NOT_FOUND
              ? buildAppError(APP_ERROR_CODES.WP_REST_NO_ROUTE, {
                  source: 'wordpress',
                  resource,
                  runId,
                  requestId,
                  httpStatus: response.status,
                })
              : response.status >= 500 &&
                  normalized.code === APP_ERROR_CODES.BACKEND_INTERNAL_ERROR
                ? buildAppError(APP_ERROR_CODES.WP_FATAL_ERROR, {
                    source: 'wordpress',
                    resource,
                    runId,
                    requestId,
                    httpStatus: response.status,
                  })
                : normalized.code === APP_ERROR_CODES.UNKNOWN
                  ? buildAppError(APP_ERROR_CODES.NETWORK_INVALID_JSON, {
                      source: 'wordpress',
                      resource,
                      runId,
                      requestId,
                    })
                  : normalized;
          throw new HttpException(invalidResponse, invalidResponse.httpStatus);
        }

        const tombstones = Array.isArray(response.data.meta?.deleted_ids)
          ? response.data.meta.deleted_ids.map((id: unknown) => ({
              id,
              deleted: true,
            }))
          : [];
        const page = [...response.data.data, ...tombstones];
        const pageResult = await this.upsertPage(
          entity,
          token.userId,
          page,
          runSeenAt,
          runId,
          requestId,
        );

        total += pageResult.total;
        succeeded += pageResult.succeeded;
        failed += pageResult.failed;
        skipped += pageResult.skipped;
        errors.push(...pageResult.errors);

        this.logger.log(
          `Sync page stored resource=${resource} page=${pageNumber} received=${page.length} succeeded=${pageResult.succeeded} failed=${pageResult.failed} skipped=${pageResult.skipped} nextCursor=${response.data.meta?.next_cursor ? 'yes' : 'no'}`,
        );

        if (pageResult.failed > 0) {
          completedAllPages = false;
          // Do not advance the cursor/checkpoint after a partial page write.
          // Successful rows are idempotent and may be written again on retry;
          // failed rows must remain eligible for the next run.
          cursor = null;
          break;
        }

        const nextCursor = response.data.meta?.next_cursor || null;

        if (nextCursor && nextCursor === cursor) {
          throw new HttpException(
            buildAppError(APP_ERROR_CODES.WC_PAGINATION_INVALID, {
              source: 'wordpress',
              resource,
              runId,
              requestId,
              details: { reason: 'cursor_did_not_advance' },
            }),
            422,
          );
        }

        cursor = nextCursor;
        state.cursor = cursor;
        state.checkpoint = response.data.meta?.checkpoint
          ? this.requiredDate(
              response.data.meta.checkpoint,
              `${entity} checkpoint`,
              resource,
              runId,
              requestId,
            )
          : state.checkpoint || runSeenAt;
        state.lastSuccessfulSyncAt = new Date();
        await this.states.save(state);
        this.metrics.pages.inc({ entity });
      } while (cursor);

      if (full && completedAllPages) {
        if (resumed) {
          this.logger.log(
            `Completed resumed full sync resource=${resource}; stale reconciliation deferred to next clean full run`,
          );
        } else {
          try {
            await this.markStale(entity, token.userId, runSeenAt);
            state.lastFullReconciliationAt = new Date();
            await this.states.save(state);
          } catch (error) {
            errors.push({
              error: this.toAppError(error, {
                source: 'database',
                resource,
                runId,
                requestId,
                details: { operation: 'mark-stale' },
              }),
            });
          }
        }
      }
    } catch (error) {
      completedAllPages = false;
      errors.push({
        error: this.toAppError(error, {
          source: 'wordpress',
          resource,
          runId,
          requestId,
        }),
      });
      if (succeeded === 0) {
        failed = Math.max(1, failed);
      }
      this.logger.error(
        `Operational sync failed resource=${resource} code=${errors.at(-1)?.error.code ?? APP_ERROR_CODES.UNKNOWN}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    this.logger.log(
      `Sync resource finished resource=${resource} pages=${pageNumber} total=${total} succeeded=${succeeded} failed=${failed} skipped=${skipped} completedAllPages=${completedAllPages}`,
    );

    return this.makeResourceResult(
      resource,
      total,
      succeeded,
      failed,
      skipped,
      errors,
      startedAt,
    );
  }

  private async upsertPage(
    entity: SyncEntityType,
    userId: string,
    rows: any[],
    seen: Date,
    runId?: string,
    requestId?: string,
  ): Promise<PageWriteResult> {
    const resource = entity as SyncResource;
    const result: PageWriteResult = {
      total: rows.length,
      succeeded: 0,
      failed: 0,
      skipped: 0,
      errors: [],
    };
    const active: any[] = [];
    const deletedIds: number[] = [];

    for (const row of rows) {
      if (row?.deleted) {
        const id = Number(row.id || row.wpOrderId || row.wpProductId);
        if (Number.isFinite(id) && id > 0) {
          deletedIds.push(id);
        } else {
          result.failed++;
          result.errors.push({
            recordId: row?.id,
            error: buildAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
              source: 'wordpress',
              resource,
              runId,
              requestId,
              recordId: row?.id,
            }),
          });
        }
        continue;
      }

      try {
        active.push(this.mapRow(entity, userId, row, seen, runId, requestId));
      } catch (error) {
        result.failed++;
        result.errors.push({
          recordId: row?.id || row?.wpOrderId || row?.wpProductId,
          error: this.toAppError(error, {
            source: 'wordpress',
            resource,
            runId,
            requestId,
            recordId: row?.id || row?.wpOrderId || row?.wpProductId,
          }),
        });
      }
    }

    const repo: Repository<any> =
      entity === 'customers'
        ? this.customers
        : entity === 'orders'
          ? this.orders
          : this.products;
    const idColumn =
      entity === 'customers'
        ? 'wpCustomerId'
        : entity === 'orders'
          ? 'wpOrderId'
          : 'wpProductId';

    if (active.length > 0) {
      try {
        await repo.upsert(active, {
          conflictPaths: ['userId', idColumn],
          skipUpdateIfNoValuesChanged: true,
        });
        result.succeeded += active.length;
      } catch (bulkError) {
        this.logger.warn(
          `Bulk upsert failed resource=${resource}; falling back to record writes code=${this.errorCode(bulkError) ?? 'unknown'}`,
        );
        for (const row of active) {
          const recordId = row[idColumn];
          try {
            await repo.upsert([row], {
              conflictPaths: ['userId', idColumn],
              skipUpdateIfNoValuesChanged: true,
            });
            result.succeeded++;
          } catch (error) {
            result.failed++;
            result.errors.push({
              recordId,
              error: buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
                source: 'database',
                resource,
                runId,
                requestId,
                recordId,
                rawCode: this.errorCode(error),
              }),
            });
          }
        }
      }
    }

    if (deletedIds.length > 0) {
      try {
        await repo
          .createQueryBuilder()
          .update()
          .set(
            entity === 'orders'
              ? { sourceDeletedAt: new Date() }
              : { sourceDeletedAt: new Date(), isActive: false },
          )
          .where('"userId" = :userId', { userId })
          .andWhere(`"${idColumn}" IN (:...ids)`, { ids: deletedIds })
          .execute();
        result.succeeded += deletedIds.length;
      } catch (error) {
        result.failed += deletedIds.length;
        result.errors.push({
          error: buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
            source: 'database',
            resource,
            runId,
            requestId,
            rawCode: this.errorCode(error),
            details: { operation: 'apply-tombstones' },
          }),
        });
      }
    }

    if (entity === 'orders' && active.length > 0) {
      const wpOrderIds = active
        .map((row) => Number(row.wpOrderId))
        .filter(Boolean);
      try {
        await this.orderLineItems.rebuildForWpOrders(userId, wpOrderIds);
      } catch (error) {
        result.errors.push({
          error: buildAppError(APP_ERROR_CODES.DB_WRITE_FAILED, {
            source: 'database',
            resource: 'orders',
            runId,
            requestId,
            details: { operation: 'rebuild-order-line-items' },
          }),
        });
        this.logger.warn(
          `order_line_items rebuild failed code=${this.errorCode(error) ?? 'unknown'}`,
        );
      }
    }

    return result;
  }

  private mapRow(
    entity: SyncEntityType,
    userId: string,
    row: any,
    seen: Date,
    runId?: string,
    requestId?: string,
  ): any {
    const resource = entity as SyncResource;
    const sourceUpdatedAt = this.requiredDate(
      row.source_updated_at,
      `${entity} source_updated_at`,
      resource,
      runId,
      requestId,
    );
    const common = {
      userId,
      lastSeenAt: seen,
      sourceDeletedAt: null,
      sourceUpdatedAt,
    };

    if (entity === 'customers') {
      const wpCustomerId = this.requiredExternalId(
        row.id,
        resource,
        runId,
        requestId,
      );
      return {
        ...common,
        wpCustomerId,
        wpUserId: Number(row.wp_user_id || row.id),
        firstName: row.first_name || '',
        lastName: row.last_name || '',
        email: row.email || null,
        phone: normalizeIranMobile(row.phone) || null,
        totalSpent: this.decimal(
          row.total_spent,
          resource,
          'total_spent',
          runId,
          requestId,
        ),
        orderCount: Number(row.order_count || 0),
        isMember: !!row.is_member,
        memberCode: row.member_code || null,
        loyaltyLevel: row.level || null,
        totalPoints: Number(row.total_points || 0),
        usablePoints: Number(row.usable_points || 0),
        walletBalance: this.decimal(
          row.wallet_balance,
          resource,
          'wallet_balance',
          runId,
          requestId,
        ),
        walletDeposit: '0.00',
        walletWithdraw: '0.00',
        loyaltyCashbackBalance: this.decimal(
          row.cashback_balance,
          resource,
          'cashback_balance',
          runId,
          requestId,
        ),
        isActive: true,
      };
    }

    if (entity === 'orders') {
      const wpOrderId = this.requiredExternalId(
        row.wpOrderId || row.id,
        resource,
        runId,
        requestId,
      );
      return {
        ...common,
        wpOrderId,
        orderNumber: String(row.orderNumber || row.id),
        status: row.status || 'pending',
        total: this.decimal(row.total, resource, 'total', runId, requestId),
        discount: this.decimal(
          row.discount,
          resource,
          'discount',
          runId,
          requestId,
        ),
        shipping: this.decimal(
          row.shipping,
          resource,
          'shipping',
          runId,
          requestId,
        ),
        currency: row.currency || 'IRT',
        paymentMethod: row.paymentMethod || null,
        items: row.items || [],
        dateCreated: this.requiredDate(
          row.dateCreated,
          'order dateCreated',
          resource,
          runId,
          requestId,
        ),
        dateCompleted: row.dateCompleted
          ? this.requiredDate(
              row.dateCompleted,
              'order dateCompleted',
              resource,
              runId,
              requestId,
            )
          : null,
        wpCustomerId: Number(row.wpCustomerId) || null,
        loyaltyCustomerMobile: row.customer_mobile || null,
      };
    }

    const wpProductId = this.requiredExternalId(
      row.wpProductId || row.id,
      resource,
      runId,
      requestId,
    );
    return {
      ...common,
      wpProductId,
      name: row.name || '',
      sku: row.sku || null,
      price: this.decimal(row.price, resource, 'price', runId, requestId),
      regularPrice: this.decimal(
        row.regularPrice,
        resource,
        'regularPrice',
        runId,
        requestId,
      ),
      salePrice: this.decimal(
        row.salePrice,
        resource,
        'salePrice',
        runId,
        requestId,
      ),
      stockQuantity: Number(row.stockQuantity || 0),
      stockStatus: row.stockStatus || null,
      categories: row.categories || [],
      mainImage: row.mainImage || null,
      totalSales: Number(row.totalSales || 0),
      isActive: row.isActive !== false,
      purchasePoints: Number(row.purchase_points || 0),
    };
  }

  private async markStale(
    entity: SyncEntityType,
    userId: string,
    seen: Date,
  ): Promise<void> {
    const repo: Repository<any> =
      entity === 'customers'
        ? this.customers
        : entity === 'orders'
          ? this.orders
          : this.products;
    await repo
      .createQueryBuilder()
      .update()
      .set(
        entity === 'orders'
          ? { sourceDeletedAt: new Date() }
          : { sourceDeletedAt: new Date(), isActive: false },
      )
      .where('"userId" = :userId', { userId })
      .andWhere('("lastSeenAt" IS NULL OR "lastSeenAt" < :seen)', { seen })
      .execute();
  }

  private async bulkLinkOrders(userId: string): Promise<void> {
    await this.orders.query(
      `UPDATE orders o SET "customerId"=c.id FROM customers c WHERE o."userId"=$1 AND c."userId"=$1 AND o."customerId" IS NULL AND ((o."wpCustomerId" IS NOT NULL AND o."wpCustomerId"=c."wpCustomerId") OR (o."loyaltyCustomerMobile" IS NOT NULL AND o."loyaltyCustomerMobile"=c.phone))`,
      [userId],
    );
  }

  private syncPageSize(): number {
    const configured = Number(process.env.SYNC_PAGE_SIZE || 50);
    if (!Number.isFinite(configured)) return 50;
    return Math.min(100, Math.max(1, Math.trunc(configured)));
  }

  private syncMinPageSize(pageSize: number): number {
    const configured = Number(process.env.SYNC_MIN_PAGE_SIZE || 25);
    if (!Number.isFinite(configured)) return Math.min(pageSize, 25);

    return Math.min(
      pageSize,
      Math.max(1, Math.min(100, Math.trunc(configured))),
    );
  }

  private siteUrl(value: string): string {
    return (/^https?:\/\//i.test(value) ? value : `https://${value}`).replace(
      /\/+$/,
      '',
    );
  }

  private requiredDate(
    value: unknown,
    field: string,
    resource: SyncResource,
    runId?: string,
    requestId?: string,
  ): Date {
    const date = new Date(
      typeof value === 'string' || typeof value === 'number' ? value : '',
    );
    if (!Number.isFinite(date.getTime())) {
      throwAppError(APP_ERROR_CODES.DATA_INVALID_DATE, {
        source: 'wordpress',
        resource,
        runId,
        requestId,
        details: { field },
      });
    }
    return date;
  }

  private requiredExternalId(
    value: unknown,
    resource: SyncResource,
    runId?: string,
    requestId?: string,
  ): number {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
      throwAppError(APP_ERROR_CODES.DATA_EXTERNAL_ID_MISSING, {
        source: 'wordpress',
        resource,
        runId,
        requestId,
      });
    }
    return id;
  }

  private decimal(
    value: unknown,
    resource: SyncResource,
    field: string,
    runId?: string,
    requestId?: string,
  ): string {
    const normalized = this.normalizeMoneyInput(value);
    if (!normalized) {
      if (
        value === null ||
        value === undefined ||
        String(value).trim() === ''
      ) {
        return '0.00';
      }
      throwAppError(
        resource === 'products'
          ? APP_ERROR_CODES.DATA_INVALID_PRICE
          : APP_ERROR_CODES.DATA_INVALID_TOTAL,
        {
          source: 'wordpress',
          resource,
          runId,
          requestId,
          details: { field },
        },
      );
    }

    const [integer, fraction = ''] = normalized.split('.');
    const rounded = `${integer}.${(fraction + '00').slice(0, 2)}`;
    if (fraction.length <= 2) return rounded;
    const increment = Number(fraction[2]) >= 5;
    if (!increment) return rounded;
    const negative = integer.startsWith('-');
    const cents =
      BigInt(integer) * 100n +
      BigInt((negative ? '-' : '') + (fraction + '00').slice(0, 2));
    const next = cents + (negative ? -1n : 1n);
    const absolute = next < 0n ? -next : next;
    return `${next < 0n ? '-' : ''}${absolute / 100n}.${String(
      absolute % 100n,
    ).padStart(2, '0')}`;
  }

  private normalizeMoneyInput(value: unknown): string | null {
    if (value === null || value === undefined) return null;
    let raw = String(value).trim();
    if (!raw || raw === '-' || raw.toLowerCase() === 'nan') return null;

    raw = raw
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
    raw = raw.replace(/[^\d.,\-]/g, '');
    if (!raw || raw === '-' || raw === '.' || raw === ',') return null;

    const negative = raw.startsWith('-');
    raw = raw.replace(/-/g, '');
    if (!raw) return null;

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
    return `${negative ? '-' : ''}${raw}`;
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

  private errorCode(error: unknown): string | undefined {
    if (!error || typeof error !== 'object') return undefined;
    const value = (error as { code?: unknown }).code;
    return typeof value === 'string' ? value : undefined;
  }
}
