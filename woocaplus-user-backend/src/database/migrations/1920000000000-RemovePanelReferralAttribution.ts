import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemovePanelReferralAttribution1920000000000
  implements MigrationInterface
{
  name = 'RemovePanelReferralAttribution1920000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS "idx_users_referred_by"');
    await queryRunner.query(
      'ALTER TABLE "users" DROP COLUMN IF EXISTS "referredByUserId"',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "referredByUserId" uuid NULL',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "idx_users_referred_by" ON "users" ("referredByUserId")',
    );
  }
}
