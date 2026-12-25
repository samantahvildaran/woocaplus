import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DataSource } from 'typeorm';

@Injectable()
export class RetentionService {
  constructor(private readonly db: DataSource) {}

  @Cron('17 3 * * *')
  async pruneOperationalData() {
    if (process.env.RETENTION_JOBS_ENABLED !== 'true') return;
    await this.db.transaction(async (manager) => {
      await manager.query(
        `DELETE FROM sync_runs WHERE "createdAt" < now() - ($1::int * interval '1 day')`,
        [Number(process.env.SYNC_RUN_RETENTION_DAYS || 30)],
      );
      await manager.query(
        `DELETE FROM security_nonces WHERE "expiresAt" < now() - interval '1 day'`,
      );
      await manager.query(
        `DELETE FROM otp_codes WHERE ("expiresAt" < now() - interval '1 day') OR ("used" = true AND "createdAt" < now() - interval '7 days')`,
      );
      await manager.query(
        `WITH expired AS (
           SELECT ctid FROM site_sessions
           WHERE "lastSeenAt" < now() - ($1::int * interval '1 day')
           LIMIT 10000
         )
         DELETE FROM site_sessions WHERE ctid IN (SELECT ctid FROM expired)`,
        [Number(process.env.SITE_SESSION_RETENTION_DAYS || 90)],
      );
      await manager.query(
        `WITH expired AS (
           SELECT ctid FROM abandoned_carts
           WHERE "updatedAt" < now() - ($1::int * interval '1 day')
           LIMIT 10000
         )
         DELETE FROM abandoned_carts WHERE ctid IN (SELECT ctid FROM expired)`,
        [Number(process.env.ABANDONED_CART_RETENTION_DAYS || 180)],
      );
    });
  }
}
