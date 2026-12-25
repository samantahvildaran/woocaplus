import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds durable, sanitized per-resource sync status/error metadata.
 *
 * The full error payload is produced by app-error-catalog.ts and must not
 * contain tokens, stack traces, SQL, request bodies or environment values.
 */
export class AddSyncStateErrorMetadata1960000000000
  implements MigrationInterface
{
  name = 'AddSyncStateErrorMetadata1960000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sync_states"
      ADD COLUMN IF NOT EXISTS "status" varchar(24) NOT NULL DEFAULT 'idle',
      ADD COLUMN IF NOT EXISTS "lastAttemptAt" timestamptz NULL,
      ADD COLUMN IF NOT EXISTS "lastFailedSyncAt" timestamptz NULL,
      ADD COLUMN IF NOT EXISTS "lastErrorCode" varchar(80) NULL,
      ADD COLUMN IF NOT EXISTS "lastError" jsonb NULL,
      ADD COLUMN IF NOT EXISTS "consecutiveFailures" integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "lastProcessedCount" integer NOT NULL DEFAULT 0
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_sync_states_status_updated"
      ON "sync_states" ("status", "updatedAt")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_sync_states_error_code"
      ON "sync_states" ("lastErrorCode")
      WHERE "lastErrorCode" IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "idx_sync_states_error_code"',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS "idx_sync_states_status_updated"',
    );
    await queryRunner.query(`
      ALTER TABLE "sync_states"
      DROP COLUMN IF EXISTS "lastProcessedCount",
      DROP COLUMN IF EXISTS "consecutiveFailures",
      DROP COLUMN IF EXISTS "lastError",
      DROP COLUMN IF EXISTS "lastErrorCode",
      DROP COLUMN IF EXISTS "lastFailedSyncAt",
      DROP COLUMN IF EXISTS "lastAttemptAt",
      DROP COLUMN IF EXISTS "status"
    `);
  }
}
