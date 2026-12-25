import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuthPhoneRateLimits1950000000000 implements MigrationInterface {
  name = 'AuthPhoneRateLimits1950000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "sendCount" integer NOT NULL DEFAULT 0');
    await queryRunner.query('ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "sendWindowStartedAt" TIMESTAMPTZ NULL');
    await queryRunner.query('ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "sendLockedUntil" TIMESTAMPTZ NULL');
    await queryRunner.query('ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "verifyLockedUntil" TIMESTAMPTZ NULL');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "failedLoginAttempts" integer NOT NULL DEFAULT 0');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "loginLockedUntil" TIMESTAMPTZ NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "loginLockedUntil"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "failedLoginAttempts"');
    await queryRunner.query('ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "verifyLockedUntil"');
    await queryRunner.query('ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "sendLockedUntil"');
    await queryRunner.query('ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "sendWindowStartedAt"');
    await queryRunner.query('ALTER TABLE "otp_codes" DROP COLUMN IF EXISTS "sendCount"');
  }
}
