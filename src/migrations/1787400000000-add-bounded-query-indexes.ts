import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBoundedQueryIndexes1787400000000 implements MigrationInterface {
  name = "AddBoundedQueryIndexes1787400000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_signed_payloads_status_expires_at"
      ON "signed_payloads" ("status", "expiresAt")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_signed_payloads_status_updated_at"
      ON "signed_payloads" ("status", "updatedAt")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_wallets_delegated_by_type"
      ON "wallets" ("delegatedById", "type")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_wallets_type_status_delegation_expires_at"
      ON "wallets" ("type", "status", "delegationExpiresAt")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_grantfox_tokens_user_revoked"
      ON "grantfox_tokens" ("userId", "revoked")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_grantfox_tokens_user_revoked"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_wallets_type_status_delegation_expires_at"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_wallets_delegated_by_type"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_signed_payloads_status_updated_at"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_signed_payloads_status_expires_at"`,
    );
  }
}
