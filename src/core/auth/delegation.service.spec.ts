import { Repository } from "typeorm";
import { DelegationService } from "./delegation.service";
import { Wallet, WalletStatus, WalletType } from "./entities/wallet.entity";
import { User } from "../user/entities/user.entity";

describe("DelegationService bounded repository queries", () => {
  const find = jest.fn();
  const findOne = jest.fn();
  const save = jest.fn();
  const walletRepository = {
    find,
    findOne,
    save,
  } as unknown as Repository<Wallet>;

  const service = new DelegationService(
    walletRepository,
    {} as Repository<User>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("caps getUserDelegations with order and take", async () => {
    find.mockResolvedValue([]);

    const result = await service.getUserDelegations("user-1");

    expect(result).toEqual({ granted: [], received: [] });
    expect(find).toHaveBeenCalledWith({
      where: { userId: "user-1", type: WalletType.DELEGATED },
      order: { createdAt: "DESC" },
      take: 100,
    });
  });

  it("caps getWalletDelegations with order and take", async () => {
    findOne.mockResolvedValue({ id: "wallet-1", userId: "user-1" });
    find.mockResolvedValue([]);

    const result = await service.getWalletDelegations("wallet-1", "user-1");

    expect(result).toEqual([]);
    expect(find).toHaveBeenCalledWith({
      where: { delegatedById: "wallet-1", type: WalletType.DELEGATED },
      order: { createdAt: "DESC" },
      take: 100,
    });
  });

  it("bounds cleanupExpiredDelegations by limit", async () => {
    const expired = {
      id: "wallet-exp",
      status: WalletStatus.ACTIVE,
      type: WalletType.DELEGATED,
    } as Wallet;
    find.mockResolvedValue([expired]);
    save.mockResolvedValue(expired);

    const count = await service.cleanupExpiredDelegations(50);

    expect(count).toBe(1);
    const queryArg = find.mock.calls[0][0];
    expect(queryArg.where.type).toBe(WalletType.DELEGATED);
    expect(queryArg.where.status).toBe(WalletStatus.ACTIVE);
    expect(queryArg.where.delegationExpiresAt._type).toBe("lessThan");
    expect(queryArg.order).toEqual({ delegationExpiresAt: "ASC" });
    expect(queryArg.take).toBe(50);
    expect(expired.status).toBe(WalletStatus.UNLINKED);
    expect(save).toHaveBeenCalledWith(expired);
  });
});
