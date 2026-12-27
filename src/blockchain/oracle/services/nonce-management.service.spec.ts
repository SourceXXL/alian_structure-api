import { In, Repository } from "typeorm";
import { NonceManagementService } from "./nonce-management.service";
import { SubmissionNonce } from "../entities/submission-nonce.entity";

describe("NonceManagementService.getNoncesForAddresses", () => {
  const find = jest.fn();
  const nonceRepository = {
    find,
  } as unknown as Repository<SubmissionNonce>;

  const service = new NonceManagementService(nonceRepository);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns an empty map without querying when addresses is empty", async () => {
    const result = await service.getNoncesForAddresses([]);

    expect(result.size).toBe(0);
    expect(find).not.toHaveBeenCalled();
  });

  it("deduplicates addresses and queries via indexed In()", async () => {
    const addr1 = "0x000000000000000000000000000000000000dEaD";
    const addr2 = "0x0000000000000000000000000000000000000001";
    find.mockResolvedValue([{ address: addr1.toLowerCase(), nonce: "7" }]);

    const result = await service.getNoncesForAddresses([
      addr1,
      addr1.toLowerCase(),
      addr2,
    ]);

    expect(find).toHaveBeenCalledWith({
      where: { address: In([addr1.toLowerCase(), addr2.toLowerCase()]) },
    });
    expect(result.get(addr1)).toBe("7");
    expect(result.get(addr2)).toBe("0");
  });
});
