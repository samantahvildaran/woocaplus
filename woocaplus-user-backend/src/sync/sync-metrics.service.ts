import { Injectable } from '@nestjs/common';
import {
  Counter,
  Gauge,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';
import type {
  AppErrorPayload,
  SyncResourceResult,
} from '../common/errors/app-error-catalog';

/**
 * Prometheus metrics for the sync pipeline.
 *
 * Labels are intentionally bounded: error codes, resource names and statuses
 * come from the central catalog. Never add tenant IDs, URLs, run IDs or raw
 * messages as labels because that creates high-cardinality metrics and can
 * leak operational data.
 */
@Injectable()
export class SyncMetricsService {
  readonly registry = new Registry();

  readonly queued = new Counter({
    name: 'woocaplus_sync_jobs_total',
    help: 'Sync jobs by result',
    labelNames: ['result'] as const,
    registers: [this.registry],
  });

  readonly pages = new Counter({
    name: 'woocaplus_sync_pages_total',
    help: 'Successfully persisted source pages',
    labelNames: ['entity'] as const,
    registers: [this.registry],
  });

  readonly resources = new Counter({
    name: 'woocaplus_sync_resources_total',
    help: 'Completed sync resources by final status',
    labelNames: ['resource', 'status'] as const,
    registers: [this.registry],
  });

  readonly errors = new Counter({
    name: 'woocaplus_sync_errors_total',
    help: 'Normalized sync errors from the central error catalog',
    labelNames: ['source', 'resource', 'code', 'retryable'] as const,
    registers: [this.registry],
  });

  readonly retries = new Counter({
    name: 'woocaplus_sync_retries_total',
    help: 'Sync retry decisions',
    labelNames: ['result'] as const,
    registers: [this.registry],
  });

  readonly duration = new Histogram({
    name: 'woocaplus_sync_duration_seconds',
    help: 'Site sync duration',
    buckets: [1, 5, 15, 30, 60, 120, 300, 600, 900],
    registers: [this.registry],
  });

  readonly queueDepth = new Gauge({
    name: 'woocaplus_sync_queue_depth',
    help: 'Waiting and delayed sync jobs',
    registers: [this.registry],
  });

  readonly redisReady = new Gauge({
    name: 'woocaplus_sync_redis_ready',
    help: 'Redis readiness for sync services: 1 ready, 0 unavailable',
    labelNames: ['role'] as const,
    registers: [this.registry],
  });

  readonly workerReady = new Gauge({
    name: 'woocaplus_sync_worker_ready',
    help: 'Sync worker readiness: 1 ready, 0 unavailable',
    registers: [this.registry],
  });

  readonly lastSuccessTimestamp = new Gauge({
    name: 'woocaplus_sync_last_success_unixtime',
    help: 'Unix timestamp of the most recent successful resource sync',
    labelNames: ['resource'] as const,
    registers: [this.registry],
  });

  constructor() {
    collectDefaultMetrics({ register: this.registry, prefix: 'woocaplus_' });
    this.workerReady.set(0);
    this.redisReady.set({ role: 'producer' }, 0);
    this.redisReady.set({ role: 'worker' }, 0);
  }

  recordError(error: AppErrorPayload): void {
    this.errors.inc({
      source: error.source,
      resource: error.resource ?? 'unknown',
      code: error.code,
      retryable: error.retryable ? 'true' : 'false',
    });
  }

  recordResource(result: SyncResourceResult): void {
    this.resources.inc({ resource: result.resource, status: result.status });

    if (result.status === 'success') {
      this.lastSuccessTimestamp.set(
        { resource: result.resource },
        Math.floor(Date.now() / 1000),
      );
    }

    for (const entry of result.errors ?? []) {
      this.recordError(entry.error);
    }
  }

  setRedisReady(role: 'producer' | 'worker', ready: boolean): void {
    this.redisReady.set({ role }, ready ? 1 : 0);
  }

  setWorkerReady(ready: boolean): void {
    this.workerReady.set(ready ? 1 : 0);
  }
}
