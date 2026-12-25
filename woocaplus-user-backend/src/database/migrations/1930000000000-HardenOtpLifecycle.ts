import { MigrationInterface, QueryRunner } from 'typeorm';

export class HardenOtpLifecycle1930000000000 implements MigrationInterface {
  name = 'HardenOtpLifecycle1930000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "codeHash" character varying(64)',
    );
    await queryRunner.query(
      'ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "attemptCount" integer NOT NULL DEFAULT 0',
    );
    await queryRunner.query(
      'ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "lastSentAt" TIMESTAMP',
    );
    await queryRunner.query(
      'ALTER TABLE "otp_codes" ALTER COLUMN "code" DROP NOT NULL',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "uq_otp_codes_mobile_purpose" ON "otp_codes" ("mobile", "purpose")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "uq_otp_codes_mobile_purpose"',
    );
    await queryRunner.query(
      'ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "lastSentAt"',
    );
    await queryRunner.query(
      'ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "attemptCount"',
    );
    await queryRunner.query(
      'ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "codeHash"',
    );
  }
}
