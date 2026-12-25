import {
  Controller,
  Get,
  Header,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AppService } from './app.service';
import { DataSource } from 'typeorm';
import IORedis from 'ioredis';
import { SyncMetricsService } from './sync/sync-metrics.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly db: DataSource,
    private readonly metrics: SyncMetricsService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // ========== Health Check ==========
  @Get('health/live')
  liveness() {
    return {
      success: true,
      message: 'WoocaPlus API is running',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }

  @Get('health/ready')
  async readiness() {
    try {
      await this.db.query('SELECT 1');
      if (process.env.SYNC_QUEUE_ENABLED === 'true') {
        const redis = new IORedis(
          process.env.REDIS_URL || 'redis://127.0.0.1:6379',
          { lazyConnect: true, connectTimeout: 1500, maxRetriesPerRequest: 0 },
        );
        try {
          await redis.connect();
          await redis.ping();
        } finally {
          redis.disconnect();
        }
      }
      return {
        status: 'ready',
        postgres: 'up',
        redis: process.env.SYNC_QUEUE_ENABLED === 'true' ? 'up' : 'disabled',
      };
    } catch {
      throw new ServiceUnavailableException({ status: 'not_ready' });
    }
  }

  @Get('metrics')
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  metricsEndpoint() {
    return this.metrics.registry.metrics();
  }
}
