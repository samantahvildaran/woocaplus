import { MigrationInterface, QueryRunner } from 'typeorm';

export class SecureSitePairing1920000000000 implements MigrationInterface {
  name = 'SecureSitePairing1920000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "site_keys" ADD COLUMN IF NOT EXISTS "pairingCodeHash" character varying(64)',
    );
    await queryRunner.query(
      'ALTER TABLE "site_keys" ADD COLUMN IF NOT EXISTS "pairingCodeExpiresAt" TIMESTAMP',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "site_keys" DROP COLUMN IF EXISTS "pairingCodeExpiresAt"',
    );
    await queryRunner.query(
      'ALTER TABLE "site_keys" DROP COLUMN IF EXISTS "pairingCodeHash"',
    );
  }
}
