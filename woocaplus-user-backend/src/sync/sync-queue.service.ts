import {
  HttpException,
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { Repository } from 'typeorm';
import {
  APP_ERROR_CODES,
  AppErrorPayload,
  buildAppError,
  normalizeExternalError,
  throwAppError,
} from '../common/errors/app-error-catalog';
import { PluginService } from '../plugin/plugin.service';
import { SyncRun, SyncRunCounters } from './entities/sync-run.entity';
import { SyncMetricsService } from './sync-metrics.service';

export const SYNC_QUEUE = 'woocaplus-site-sync';

interface SyncJobData {
  apiTokenId: string;
  runId: string;
  requestId?: string;
}

export interface EnqueueResult {
  runId: string | null;
  jobId: string;
  deduplicated: boolean;
  status: 'queued' | 'existing';
}

@Injectable()
export class SyncQueueService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(SyncQueueService.name);
  private connection: IORedis | null = null;
  private queue: Queue<SyncJobData> | null = null;

  constructor(
    private readonly plugin: PluginService,
    @InjectRepository(SyncRun)
    private readonly runs: Repository<SyncRun>,
    private readonly metrics: SyncMetricsService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.SYNC_QUEUE_ENABLED !== 'true') {
      this.metrics.setRedisReady('producer', false);
      return;
    }

    const connection = new IORedis(
      process.env.REDIS_URL || 'redis://127.0.0.1:6379',
      {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
        lazyConnect: true,
        connectTimeout: Number(process.env.REDIS_CONNECT_TIMEOUT_MS || 3000),
        connectionName: 'woocaplus-api-sync-producer',
      },
    );

    connection.on('ready', () => this.metrics.setRedisReady('producer', true));
    connection.on('close', () => this.metrics.setRedisReady('producer', false));
    connection.on('error', (error) => {
      const normalized = this.redisError(error);
      this.metrics.setRedisReady('producer', false);
      this.metrics.recordError(normalized);
      this.logger.error(`Sync producer Redis error code=${normalized.code}`);
    });

    try {
      await connection.connect();
      await connection.ping();
      this.connection = connection;
      this.queue = new Queue<SyncJobData>(SYNC_QUEUE, { connection });
      await this.queue.waitUntilReady();
      this.metrics.setRedisReady('producer', true);
    } catch (error) {
      connection.disconnect();
      const normalized = this.redisError(error);
      this.metrics.setRedisReady('producer', false);
      this.metrics.recordError(normalized);

      const developmentFallback =
        process.env.NODE_ENV !== 'production' &&
        process.env.SYNC_DEV_ALLOW_QUEUE_FALLBACK === 'true';

      if (!developmentFallback) {
        this.logger.error(`Sync queue startup failed code=${normalized.code}`);
        throw new HttpException(normalized, normalized.httpStatus);
      }

      this.logger.warn(
        `Redis unavailable; development queue fallback is active code=${normalized.code}`,
      );
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async scheduleAll(): Promise<void> {
    if (process.env.SYNC_SCHEDULER_ENABLED !== 'true') return;

    if (!this.queue) {
      const error = buildAppError(APP_ERROR_CODES.QUEUE_DISABLED, {
        source: 'queue',
      });
      this.metrics.recordError(error);
      this.logger.warn(`Scheduled sync skipped code=${error.code}`);
      return;
    }

    try {
      const depth = await this.getQueueDepth();
      if (depth >= this.maxQueueDepth()) {
        const error = buildAppError(APP_ERROR_CODES.QUEUE_FULL, {
          source: 'queue',
          details: { depth, maxDepth: this.maxQueueDepth() },
        });
        this.metrics.queued.inc({ result: 'backpressure' });
        this.metrics.recordError(error);
        this.logger.warn(
          `Sync scheduling paused code=${error.code} depth=${depth}`,
        );
        return;
      }

      const tokens = await this.plugin.getAllActiveTokens();
      const bucket = Math.floor(
        Date.now() / Number(process.env.SYNC_INTERVAL_MS || 300000),
      );

      for (let index = 0; index < tokens.length; index++) {
        const token = tokens[index];
        if (!token.siteUrl) {
          const error = buildAppError(APP_ERROR_CODES.AUTH_SITE_MISMATCH, {
            source: 'plugin',
          });
          this.metrics.recordError(error);
          this.logger.warn(
            `Scheduled token skipped tokenId=${token.id} code=${error.code}`,
          );
          continue;
        }

        try {
          await this.enqueue(
            token.id,
            token.userId,
            `scheduled-${token.id}-${bucket}`,
            index * Number(process.env.SYNC_STAGGER_MS || 250),
          );
        } catch (error) {
          const normalized = normalizeExternalError(error, {
            source: 'queue',
          });
          this.metrics.recordError(normalized);
          this.logger.warn(
            `Scheduled enqueue failed tokenId=${token.id} code=${normalized.code}`,
          );
        }
      }
    } catch (error) {
      const normalized = this.queueError(error);
      this.metrics.recordError(normalized);
      this.logger.error(`Scheduled sync failed code=${normalized.code}`);
    }
  }

  async enqueue(
    apiTokenId: string,
    userId: string,
    jobId?: string,
    delay = 0,
    requestId?: string,
  ): Promise<EnqueueResult> {
    if (!this.queue) {
      throwAppError(APP_ERROR_CODES.QUEUE_DISABLED, {
        source: 'queue',
        requestId,
      });
    }

    const depth = await this.getQueueDepthSafe(requestId);
    if (depth >= this.maxQueueDepth()) {
      throwAppError(
        APP_ERROR_CODES.QUEUE_FULL,
        {
          source: 'queue',
          requestId,
          details: { depth, maxDepth: this.maxQueueDepth() },
        },
        {
          userMessage:
            'صف همگام‌سازی در حال حاضر پر است و درخواست جدید ثبت نشد.',
          suggestedAction: 'چند دقیقه دیگر دوباره تلاش کنید.',
        },
      );
    }

    const token = await this.plugin.getActiveTokenById(apiTokenId);
    if (!token) {
      throwAppError(APP_ERROR_CODES.AUTH_TOKEN_MISSING, {
        source: 'plugin',
        requestId,
      });
    }
    if (token.userId !== userId) {
      throwAppError(APP_ERROR_CODES.TENANT_SCOPE_INVALID, {
        source: 'queue',
        requestId,
      });
    }
    if (!token.siteUrl) {
      throwAppError(APP_ERROR_CODES.AUTH_SITE_MISMATCH, {
        source: 'plugin',
        requestId,
      });
    }

    const id = jobId || `manual-${apiTokenId}-${Date.now()}`;

    try {
      const existingJob = await this.queue.getJob(id);
      if (existingJob) {
        this.metrics.queued.inc({ result: 'deduplicated' });
        return {
          runId: existingJob.data?.runId ?? null,
          jobId: id,
          deduplicated: true,
          status: 'existing',
        };
      }
    } catch (error) {
      const normalized = this.queueError(error, requestId);
      this.metrics.recordError(normalized);
      throw new HttpException(normalized, normalized.httpStatus);
    }

    const run = await this.runs.save(
      this.runs.create({
        apiTokenId,
        userId: token.userId,
        status: 'queued',
        jobId: id,
        counters: {
          attempt: 0,
          maxAttempts: Number(process.env.SYNC_JOB_ATTEMPTS || 5),
          errors: [],
        },
      }),
    );

    try {
      await this.queue.add(
        'sync-site',
        { apiTokenId, runId: run.id, requestId },
        {
          jobId: id,
          delay: Math.max(0, delay),
          attempts: Number(process.env.SYNC_JOB_ATTEMPTS || 5),
          backoff: {
            type: 'exponential',
            delay:
              Number(process.env.SYNC_RETRY_BASE_MS || 5000) +
              Math.floor(Math.random() * 1000),
          },
          removeOnComplete: { age: 86400, count: 10000 },
          removeOnFail: { age: 604800, count: 10000 },
        },
      );

      this.metrics.queued.inc({ result: 'queued' });
      return {
        runId: run.id,
        jobId: id,
        deduplicated: false,
        status: 'queued',
      };
    } catch (error) {
      const normalized = this.queueError(error, requestId, run.id);
      this.metrics.recordError(normalized);
      await this.updateRun(run.id, {
        status: 'failed',
        completedAt: new Date(),
        error: normalized.userMessage,
        counters: this.mergeCounters(run.counters, {
          errors: [normalized],
          errorCount: 1,
        }),
      });
      throw new HttpException(normalized, normalized.httpStatus);
    }
  }

  /**
   * TypeORM cannot accurately model deeply nested jsonb values through
   * QueryDeepPartialEntity. Limit the compatibility cast to this persistence
   * boundary and keep SyncRunCounters strongly typed everywhere else.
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

  private async getQueueDepthSafe(requestId?: string): Promise<number> {
    try {
      return await this.getQueueDepth();
    } catch (error) {
      const normalized = this.queueError(error, requestId);
      this.metrics.recordError(normalized);
      throw new HttpException(normalized, normalized.httpStatus);
    }
  }

  private async getQueueDepth(): Promise<number> {
    if (!this.queue) return 0;
    const counts = await this.queue.getJobCounts('waiting', 'delayed');
    const depth = counts.waiting + counts.delayed;
    this.metrics.queueDepth.set(depth);
    return depth;
  }

  private maxQueueDepth(): number {
    return Math.max(1, Number(process.env.SYNC_QUEUE_MAX_DEPTH || 5000));
  }

  private queueError(
    error: unknown,
    requestId?: string,
    runId?: string,
  ): AppErrorPayload {
    const normalized = normalizeExternalError(error, {
      source: 'queue',
      requestId,
      runId,
    });

    if (
      normalized.code === APP_ERROR_CODES.NETWORK_CONNECTION_REFUSED ||
      normalized.code === APP_ERROR_CODES.NETWORK_TIMEOUT ||
      normalized.code === APP_ERROR_CODES.UNKNOWN
    ) {
      return buildAppError(APP_ERROR_CODES.REDIS_UNAVAILABLE, {
        source: 'redis',
        requestId,
        runId,
        rawCode: normalized.rawCode,
      });
    }

    return normalized;
  }

  private redisError(error: unknown): AppErrorPayload {
    const normalized = normalizeExternalError(error, { source: 'redis' });
    return buildAppError(APP_ERROR_CODES.REDIS_UNAVAILABLE, {
      source: 'redis',
      rawCode: normalized.rawCode,
    });
  }

  private mergeCounters(
    existing: SyncRunCounters | null | undefined,
    next: SyncRunCounters,
  ): SyncRunCounters {
    return { ...(existing ?? {}), ...next };
  }

  async onApplicationShutdown(): Promise<void> {
    this.metrics.setRedisReady('producer', false);
    await this.queue?.close();
    if (this.connection) {
      try {
        await this.connection.quit();
      } catch {
        this.connection.disconnect();
      }
    }
  }
}
