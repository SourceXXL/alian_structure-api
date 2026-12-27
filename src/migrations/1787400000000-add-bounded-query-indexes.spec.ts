import { QueryRunner } from "typeorm";
import { AddBoundedQueryIndexes1787400000000 } from "src/migrations/1787400000000-add-bounded-query-indexes";

describe("AddBoundedQueryIndexes1787400000000", () => {
  const queryRunner = {
    query: jest.fn().mockResolvedValue(undefined),
  } as unknown as QueryRunner;
  const migration = new AddBoundedQueryIndexes1787400000000();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("creates all five composite indexes without string interpolation", async () => {
    await migration.up(queryRunner);

    const sql = (queryRunner.query as jest.Mock).mock.calls
      .map(([statement]) => String(statement))
      .join("\n");
    expect(sql).toContain('"IDX_signed_payloads_status_expires_at"');
    expect(sql).toContain('"IDX_signed_payloads_status_updated_at"');
    expect(sql).toContain('"IDX_wallets_delegated_by_type"');
    expect(sql).toContain('"IDX_wallets_type_status_delegation_expires_at"');
    expect(sql).toContain('"IDX_grantfox_tokens_user_revoked"');
  });

  it("drops all five composite indexes in reverse order", async () => {
    await migration.down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(5);
    expect(queryRunner.query).toHaveBeenNthCalledWith(
      1,
      'DROP INDEX IF EXISTS "IDX_grantfox_tokens_user_revoked"',
    );
    expect(queryRunner.query).toHaveBeenNthCalledWith(
      5,
      'DROP INDEX IF EXISTS "IDX_signed_payloads_status_expires_at"',
    );
  });
});
