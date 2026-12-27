import { Repository } from "typeorm";
import { OracleService } from "./oracle.service";
import {
  PayloadStatus,
  SignedPayload,
} from "../entities/signed-payload.entity";
import { PayloadSigningService } from "./payload-signing.service";
import { NonceManagementService } from "./nonce-management.service";
import { SubmitterService } from "./submitter.service";

describe("OracleService.cleanupExpiredPayloads", () => {
  const find = jest.fn();
  const save = jest.fn();
  const payloadRepository = {
    find,
    save,
  } as unknown as Repository<SignedPayload>;

  const service = new OracleService(
    payloadRepository,
    {} as PayloadSigningService,
    {} as NonceManagementService,
    {} as SubmitterService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("filters expired payloads in SQL with an explicit take bound and marks them failed", async () => {
    const expired = {
      id: "payload-1",
      status: PayloadStatus.PENDING,
      expiresAt: new Date(Date.now() - 60_000),
      errorMessage: null,
    } as SignedPayload;
    find.mockResolvedValue([expired]);
    save.mockResolvedValue([expired]);

    const updated = await service.cleanupExpiredPayloads(25);

    expect(updated).toBe(1);
    expect(find).toHaveBeenCalledTimes(1);
    const queryArg = find.mock.calls[0][0];
    expect(queryArg.where.status).toBe(PayloadStatus.PENDING);
    expect(queryArg.where.expiresAt._type).toBe("lessThan");
    expect(queryArg.order).toEqual({ expiresAt: "ASC" });
    expect(queryArg.take).toBe(25);
    expect(expired.status).toBe(PayloadStatus.FAILED);
    expect(expired.errorMessage).toBe("Payload expired");
    expect(save).toHaveBeenCalledWith([expired]);
  });
});
