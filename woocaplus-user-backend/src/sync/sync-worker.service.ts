import {
  HttpException,
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Job, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { Repository } from 'typeorm';
import {
  APP_ERROR_CODES,
  AppErrorPayload,
  SyncResourceResult,
  buildAppError,
  isAppErrorCode,
  normalizeExternalError,
} from '../common/errors/app-error-catalog';
import { SyncRun, SyncRunCounters } from './entities/sync-run.entity';
import { SyncState, SyncEntityType } from './entities/sync-state.entity';
import {
  OperationalSyncResult,
  OperationalSyncService,
} from './operational-sync.service';
import { SYNC_QUEUE } from './sync-queue.service';
import { SyncMetricsService } from './sync-metrics.service';

interface SyncJobData {
  apiTokenId: string;
  runId: string;
  requestId?: string;
}

@Injectable()
export class SyncWorkerService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(SyncWorkerService.name);
  private redis: IORedis | null = null;
  private worker: Worker<SyncJobData> | null = null;

  constructor(
    private readonly sync: OperationalSyncService,
    @InjectRepository(SyncRun)
    private readonly runs: Repository<SyncRun>,
    @InjectRepository(SyncState)
    private readonly states: Repository<SyncState>,
    private readonly metrics: SyncMetricsService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.SYNC_WORKER_ENABLED !== 'true') {
      this.metrics.setWorkerReady(false);
      this.metrics.setRedisReady('worker', false);
      return;
    }

    this.redis = new IORedis(
      process.env.REDIS_URL || 'redis://127.0.0.1:6379',
      {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
        lazyConnect: true,
        connectTimeout: Number(process.env.REDIS_CONNECT_TIMEOUT_MS || 3000),
        connectionName: 'woocaplus-sync-worker',
      },
    );

    this.redis.on('ready', () => this.metrics.setRedisReady('worker', true));
    this.redis.on('close', () => this.metrics.setRedisReady('worker', false));
    this.redis.on('error', (error) => {
      const normalized = this.redisError(error);
      this.metrics.setRedisReady('worker', false);
      this.metrics.recordError(normalized);
      this.logger.error(`Sync worker Redis error code=${normalized.code}`);
    });

    try {
      await this.redis.connect();
      await this.redis.ping();

      this.worker = new Worker<SyncJobData>(
        SYNC_QUEUE,
        (job) => this.process(job),
        {
          connection: this.redis,
          concurrency: Number(process.env.SYNC_WORKER_CONCURRENCY || 5),
          limiter: {
            max: Number(process.env.SYNC_WORKER_RATE_MAX || 50),
            duration: Number(process.env.SYNC_WORKER_RATE_WINDOW_MS || 1000),
          },
        },
      );

      this.worker.on('ready', () => {
        this.metrics.setWorkerReady(true);
        this.logger.log('Sync worker is ready');
      });
      this.worker.on('closing', () => this.metrics.setWorkerReady(false));
      this.worker.on('closed', () => this.metrics.setWorkerReady(false));
      this.worker.on('error', (error) => {
        const normalized = normalizeExternalError(error, {
          source: 'worker',
        });
        this.metrics.recordError(normalized);
        this.logger.error(`Sync worker error code=${normalized.code}`);
      });
      this.worker.on('failed', (job, error) => {
        const normalized = normalizeExternalError(error, {
          source: 'worker',
          runId: job?.data?.runId,
          attempt: job ? job.attemptsMade : undefined,
        });
        this.metrics.recordError(normalized);
        this.logger.error(
          `Sync job failed jobId=${job?.id ?? 'unknown'} runId=${job?.data?.runId ?? 'unknown'} code=${normalized.code} attempt=${job?.attemptsMade ?? 0}`,
        );
      });

      await this.worker.waitUntilReady();
      this.metrics.setRedisReady('worker', true);
      this.metrics.setWorkerReady(true);
    } catch (error) {
      const normalized = this.redisError(error);
      this.metrics.setRedisReady('worker', false);
      this.metrics.setWorkerReady(false);
      this.metrics.recordError(normalized);
      this.logger.error(`Sync worker startup failed code=${normalized.code}`);
      await this.safeDisconnectRedis();
      throw new HttpException(normalized, normalized.httpStatus);
    }
  }

  private async process(job: Job<SyncJobData>): Promise<void> {
    const run = await this.runs.findOne({ where: { id: job.data.runId } });
    if (!run || run.apiTokenId !== job.data.apiTokenId) {
      const error = buildAppError(APP_ERROR_CODES.TENANT_SCOPE_INVALID, {
        source: 'worker',
        runId: job.data.runId,
        requestId: job.data.requestId,
        attempt: job.attemptsMade + 1,
      });
      this.metrics.recordError(error);
      throw this.retryError(error);
    }

    const attempt = job.attemptsMade + 1;
    const maxAttempts = Math.max(1, Number(job.opts.attempts || 1));
    const lockKey = `woocaplus:sync:lock:${job.data.apiTokenId}`;
    const circuitKey = `woocaplus:sync:circuit:${job.data.apiTokenId}`;
    const failuresKey = `woocaplus:sync:failures:${job.data.apiTokenId}`;
    const lockValue = `${process.pid}:${job.id}`;
    const lockTtl = Number(process.env.SYNC_LOCK_TTL_MS || 900000);

    if (!this.redis) {
      const error = buildAppError(APP_ERROR_CODES.REDIS_UNAVAILABLE, {
        source: 'redis',
        runId: run.id,
        requestId: job.data.requestId,
        attempt,
      });
      await this.persistAttemptFailure(run, error, attempt, maxAttempts);
      throw this.retryError(error);
    }

    if (await this.redis.exists(circuitKey)) {
      const error = buildAppError(APP_ERROR_CODES.CIRCUIT_OPEN, {
        source: 'worker',
        runId: run.id,
        requestId: job.data.requestId,
        attempt,
      });
      await this.persistAttemptFailure(run, error, attempt, maxAttempts);
      this.metrics.recordError(error);
      this.metrics.retries.inc({
        result: attempt < maxAttempts ? 'scheduled' : 'exhausted',
      });
      throw this.retryError(error);
    }

    const acquired = await this.redis.set(
      lockKey,
      lockValue,
      'PX',
      lockTtl,
      'NX',
    );

    if (!acquired) {
      const error = buildAppError(APP_ERROR_CODES.JOB_LOCKED, {
        source: 'worker',
        runId: run.id,
        requestId: job.data.requestId,
        attempt,
      });
      await this.updateRun(run.id, {
        status: 'skipped',
        completedAt: new Date(),
        error: error.userMessage,
        counters: this.mergeCounters(run.counters, {
          attempt,
          maxAttempts,
          errors: [error],
        }),
      });
      this.metrics.queued.inc({ result: 'deduplicated' });
      this.metrics.recordError(error);
      return;
    }

    const end = this.metrics.duration.startTimer();
    const renewEvery = Math.max(1000, Math.floor(lockTtl / 3));
    const lockRenewal = setInterval(() => {
      void this.extendOwnedLock(lockKey, lockValue, lockTtl).catch((error) => {
        const normalized = this.redisError(error, run.id, attempt);
        this.metrics.recordError(normalized);
        this.logger.warn(
          `Sync lock renewal failed runId=${run.id} code=${normalized.code}`,
        );
      });
    }, renewEvery);
    lockRenewal.unref();

    await this.updateRun(run.id, {
      status: attempt > 1 ? 'retrying' : 'running',
      startedAt: run.startedAt ?? new Date(),
      completedAt: null,
      error: null,
      counters: this.mergeCounters(run.counters, { attempt, maxAttempts }),
    });

    try {
      const timeoutMs = Number(process.env.SYNC_JOB_TIMEOUT_MS || 840000);
      const result = await this.withTimeout(
        this.sync.syncSiteDetailed(
          job.data.apiTokenId,
          run.id,
          job.data.requestId,
        ),
        timeoutMs,
        run.id,
        attempt,
      );

      await this.persistResourceStates(run, result.resources);
      for (const resource of result.resources) {
        this.metrics.recordResource(resource);
      }

      if (result.status === 'failed') {
        const error =
          result.error ??
          buildAppError(APP_ERROR_CODES.SYNC_RESOURCE_FAILED, {
            source: 'worker',
            runId: run.id,
            requestId: job.data.requestId,
            attempt,
            details: {
              failedResources: result.summary.failedResources,
            },
          });

        const retryable = this.isResultRetryable(result, error);
        await this.persistAttemptFailure(
          run,
          error,
          attempt,
          maxAttempts,
          result,
          retryable,
        );
        this.metrics.recordError(error);

        await this.recordCircuitFailure(failuresKey, circuitKey);
        if (retryable && attempt < maxAttempts) {
          this.metrics.retries.inc({ result: 'scheduled' });
        } else {
          this.metrics.retries.inc({
            result: retryable ? 'exhausted' : 'not_retryable',
          });
          this.metrics.queued.inc({ result: 'failed' });
        }
        if (!retryable) job.discard();
        throw this.retryError(error, true);
      }

      await this.updateRun(run.id, {
        status: result.status,
        completedAt: new Date(),
        counters: this.buildResultCounters(result, attempt, maxAttempts),
        error: result.status === 'partial_success' ? result.message : null,
      });

      await this.redis.del(failuresKey, circuitKey);
      this.metrics.queued.inc({ result: result.status });
    } catch (error) {
      const normalized = this.toWorkerError(
        error,
        run.id,
        job.data.requestId,
        attempt,
      );

      const alreadyPersisted = this.isPersistedRetry(error);
      if (!alreadyPersisted) {
        await this.persistAttemptFailure(run, normalized, attempt, maxAttempts);
        this.metrics.recordError(normalized);
        await this.recordCircuitFailure(failuresKey, circuitKey);
      }

      if (alreadyPersisted) {
        if (!normalized.retryable) job.discard();
        throw error;
      }

      if (normalized.retryable && attempt < maxAttempts) {
        this.metrics.retries.inc({ result: 'scheduled' });
      } else {
        this.metrics.retries.inc({
          result: normalized.retryable ? 'exhausted' : 'not_retryable',
        });
        this.metrics.queued.inc({ result: 'failed' });
      }
      if (!normalized.retryable) job.discard();
      throw this.retryError(normalized, true);
    } finally {
      clearInterval(lockRenewal);
      end();
      await this.releaseOwnedLock(lockKey, lockValue, run.id, attempt);
    }
  }

  private async persistAttemptFailure(
    run: SyncRun,
    error: AppErrorPayload,
    attempt: number,
    maxAttempts: number,
    result?: OperationalSyncResult,
    retryable = error.retryable,
  ): Promise<void> {
    const willRetry = retryable && attempt < maxAttempts;
    await this.updateRun(run.id, {
      status: willRetry ? 'retrying' : 'failed',
      completedAt: willRetry ? null : new Date(),
      error: error.userMessage,
      counters: result
        ? this.buildResultCounters(result, attempt, maxAttempts, [error])
        : this.mergeCounters(run.counters, {
            attempt,
            maxAttempts,
            errors: [error],
          }),
    });
  }

  private async persistResourceStates(
    run: SyncRun,
    resources: SyncResourceResult[],
  ): Promise<void> {
    for (const resource of resources) {
      if (!['customers', 'orders', 'products'].includes(resource.resource)) {
        continue;
      }

      const firstError = resource.errors?.[0]?.error ?? null;
      const failed =
        resource.status === 'failed' || resource.status === 'partial_success';

      await this.upsertState({
        apiTokenId: run.apiTokenId,
        userId: run.userId,
        entityType: resource.resource as SyncEntityType,
        status: resource.status,
        lastAttemptAt: new Date(),
        lastSuccessfulSyncAt:
          resource.status === 'success' ? new Date() : undefined,
        lastFailedSyncAt: failed ? new Date() : null,
        lastErrorCode: firstError?.code ?? null,
        lastError: firstError,
        consecutiveFailures: failed
          ? await this.nextFailureCount(run.apiTokenId, resource.resource)
          : 0,
        lastProcessedCount: resource.processed,
      });
    }
  }

  /**
   * TypeORM recursively interprets object-valued jsonb columns as entity
   * partials in Repository.update(). The runtime value is valid JSON, but the
   * generic QueryDeepPartialEntity type cannot represent nested unknown data.
   * Keep the domain model strongly typed and isolate the compatibility cast at
   * the persistence boundary.
   */
  private async updateRun(
    id: string,
    patch: Omit<Partial<SyncRun>, 'counters'> & {
      counters?: SyncRunCounters;
    },
  ): Promise<void> {
    type UpdatePayload = Parameters<Repository<SyncRun>['update']>[1];
    await this.runs.update(id, patch as unknown as UpdatePayload);
  }

  /** Same TypeORM jsonb compatibility boundary for SyncState.lastError. */
  private async upsertState(state: Partial<SyncState>): Promise<void> {
    type UpsertPayload = Parameters<Repository<SyncState>['upsert']>[0];
    await this.states.upsert(state as unknown as UpsertPayload, {
      conflictPaths: ['apiTokenId', 'entityType'],
      skipUpdateIfNoValuesChanged: false,
    });
  }

  private async nextFailureCount(
    apiTokenId: string,
    entityType: string,
  ): Promise<number> {
    const state = await this.states.findOne({
      where: {
        apiTokenId,
        entityType: entityType as SyncEntityType,
      },
    });
    return Math.max(0, Number(state?.consecutiveFailures || 0)) + 1;
  }

  private isResultRetryable(
    result: OperationalSyncResult,
    fallback: AppErrorPayload,
  ): boolean {
    if (fallback.retryable) return true;
    return result.resources.some((resource) =>
      (resource.errors ?? []).some((entry) => entry.error.retryable),
    );
  }

  private buildResultCounters(
    result: OperationalSyncResult,
    attempt: number,
    maxAttempts: number,
    extraErrors: AppErrorPayload[] = [],
  ): SyncRunCounters {
    const errors = [
      ...result.resources.flatMap((resource) =>
        (resource.errors ?? []).map((entry) => entry.error),
      ),
      ...extraErrors,
    ];

    return {
      ...result.counts,
      attempt,
      maxAttempts,
      total: result.summary.total,
      processed: result.summary.processed,
      succeeded: result.summary.succeeded,
      failed: result.summary.failed,
      skipped: result.summary.skipped,
      warningCount: result.resources.filter(
        (resource) => resource.status === 'partial_success',
      ).length,
      errorCount: errors.length,
      resources: result.resources,
      summary: result.summary,
      errors,
    };
  }

  private mergeCounters(
    existing: SyncRunCounters | null | undefined,
    next: SyncRunCounters,
  ): SyncRunCounters {
    return { ...(existing ?? {}), ...next };
  }

  private async recordCircuitFailure(
    failuresKey: string,
    circuitKey: string,
  ): Promise<void> {
    if (!this.redis) return;
    try {
      const failures = await this.redis.incr(failuresKey);
      await this.redis.expire(
        failuresKey,
        Number(process.env.SYNC_CIRCUIT_FAILURE_WINDOW_SECONDS || 900),
      );
      if (failures >= Number(process.env.SYNC_CIRCUIT_FAILURE_THRESHOLD || 5)) {
        await this.redis.set(
          circuitKey,
          'open',
          'EX',
          Number(process.env.SYNC_CIRCUIT_OPEN_SECONDS || 300),
        );
      }
    } catch (error) {
      const normalized = this.redisError(error);
      this.metrics.recordError(normalized);
      this.logger.warn(`Circuit update failed code=${normalized.code}`);
    }
  }

  private async extendOwnedLock(
    key: string,
    value: string,
    ttl: number,
  ): Promise<void> {
    if (!this.redis) return;
    const script =
      'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("pexpire", KEYS[1], ARGV[2]) else return 0 end';
    await this.redis.eval(script, 1, key, value, String(ttl));
  }

  private async releaseOwnedLock(
    key: string,
    value: string,
    runId: string,
    attempt: number,
  ): Promise<void> {
    if (!this.redis) return;
    try {
      const script =
        'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end';
      await this.redis.eval(script, 1, key, value);
    } catch (error) {
      const normalized = this.redisError(error, runId, attempt);
      this.metrics.recordError(normalized);
      this.logger.warn(
        `Sync lock release failed runId=${runId} code=${normalized.code}`,
      );
    }
  }

  private async withTimeout<T>(
    operation: Promise<T>,
    timeoutMs: number,
    runId: string,
    attempt: number,
  ): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        operation,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            const error = buildAppError(APP_ERROR_CODES.JOB_TIMEOUT, {
              source: 'worker',
              runId,
              attempt,
              details: { timeoutMs },
            });
            reject(this.retryError(error));
          }, timeoutMs);
          timer.unref();
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private toWorkerError(
    error: unknown,
    runId?: string,
    requestId?: string,
    attempt?: number,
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
      source: 'worker',
      runId,
      requestId,
      attempt,
    });
  }

  private redisError(
    error: unknown,
    runId?: string,
    attempt?: number,
  ): AppErrorPayload {
    const normalized = normalizeExternalError(error, {
      source: 'redis',
      runId,
      attempt,
    });
    return buildAppError(APP_ERROR_CODES.REDIS_UNAVAILABLE, {
      source: 'redis',
      runId,
      attempt,
      rawCode: normalized.rawCode,
      httpStatus: normalized.httpStatus,
    });
  }

  private retryError(error: AppErrorPayload, persisted = false): Error {
    const retryError = new Error(error.userMessage) as Error & {
      code: string;
      data: { error: AppErrorPayload };
      wcpRetryEnvelope: true;
      wcpPersisted: boolean;
    };
    retryError.code = error.code;
    retryError.data = { error };
    retryError.wcpRetryEnvelope = true;
    retryError.wcpPersisted = persisted;
    return retryError;
  }

  private isPersistedRetry(error: unknown): boolean {
    return Boolean(
      error &&
      typeof error === 'object' &&
      (error as { wcpPersisted?: unknown }).wcpPersisted === true,
    );
  }

  private async safeDisconnectRedis(): Promise<void> {
    if (!this.redis) return;
    try {
      this.redis.disconnect();
    } catch {
      // Startup error is already logged with a normalized code.
    }
  }

  async onApplicationShutdown(): Promise<void> {
    this.metrics.setWorkerReady(false);
    this.metrics.setRedisReady('worker', false);
    await this.worker?.close();
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        this.redis.disconnect();
      }
    }
  }
}
