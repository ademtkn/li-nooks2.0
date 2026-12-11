import { type ExportJob, ReportRequest } from "@linooks/contracts";
import { ForbiddenException, NotFoundException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { DatabaseService } from "../../database/database.service";
import type { RedisService } from "../../infrastructure/redis.service";
import type { AuditService } from "../audit/audit.service";
import type { AuthPrincipal } from "../auth/auth.service";
import type { MediaService } from "../media/media.service";
import { ReportsExportsService } from "./reports-exports.service";
import type { ReportsRepo } from "./reports.repo";

const mockQueue = {
  on: jest.fn(),
  getJob: jest.fn().mockResolvedValue(null),
  add: jest.fn().mockResolvedValue(undefined),
};
jest.mock("bullmq", () => ({ Queue: jest.fn().mockImplementation(() => mockQueue) }));
const principal: AuthPrincipal = {
  user: {
    id: "00000000-0000-4000-8000-000000000001",
    role: "teacher",
    name: "Synthetic",
    email: null,
    locale: "en",
  },
  sessionId: "synthetic",
  expiresAt: "2026-12-11T00:00:00Z",
};
const request = ReportRequest.parse({
  period: { preset: "custom", from: "2026-12-01T00:00:00Z", to: "2026-12-11T00:00:00Z" },
  metrics: ["books_read"],
});
function fixture(status: ExportJob["status"] = "ready") {
  const row = {
    id: "00000000-0000-4000-8000-000000000002",
    ownerId: principal.user.id,
    request,
    scopeClassIds: [3, 4],
    status,
    resultKey: status === "ready" ? "reports-synthetic.csv" : null,
    errorCode: null,
    createdAt: new Date("2026-12-11T00:00:00Z"),
    updatedAt: new Date("2026-12-11T00:00:00Z"),
  };
  const where = jest.fn(async () => [row]);
  const values = jest.fn(() => ({ returning: async () => [row] }));
  const tx = { insert: jest.fn(() => ({ values })) };
  const database = {
    db: {
      select: () => ({ from: () => ({ where }) }),
      transaction: jest.fn(async (callback: (executor: typeof tx) => Promise<unknown>) =>
        callback(tx),
      ),
    },
  };
  const reports = { scope: jest.fn(async () => [3, 4]) };
  const media = {
    sign: jest.fn(
      () => "https://api.example.test/media/reports-synthetic.csv?expires=1&signature=synthetic",
    ),
  };
  const audit = { record: jest.fn() };
  const service = new ReportsExportsService(
    database as unknown as DatabaseService,
    reports as unknown as ReportsRepo,
    media as unknown as MediaService,
    audit as unknown as AuditService,
    { client: { duplicate: () => ({ on: jest.fn() }) } } as unknown as RedisService,
    { get: () => "synthetic-queue" } as unknown as ConfigService,
  );
  return { service, row, where, values, reports, media, audit };
}
describe("durable report exports retain owner and class scope", () => {
  it("rejects another owner before signing or resolving its class scope", async () => {
    const { service, reports, media } = fixture();
    await expect(
      service.status(
        { ...principal, user: { ...principal.user, id: "00000000-0000-4000-8000-000000000003" } },
        "id",
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(reports.scope).not.toHaveBeenCalled();
    expect(media.sign).not.toHaveBeenCalled();
  });
  it("rejects a missing export", async () => {
    const { service, where } = fixture();
    where.mockResolvedValueOnce([]);
    await expect(service.status(principal, "id")).rejects.toThrow(NotFoundException);
  });
  it("blocks the old all-classes CSV after one class is transferred away", async () => {
    const { service, reports, media } = fixture();
    reports.scope.mockResolvedValueOnce([3]);
    await expect(service.status(principal, "id")).rejects.toThrow(ForbiddenException);
    expect(media.sign).not.toHaveBeenCalled();
  });
  it("only signs ready private keys and issues a fresh capability on every status request", async () => {
    const { service, row, media } = fixture("processing");
    expect((await service.status(principal, "id")).downloadUrl).toBeNull();
    expect(media.sign).not.toHaveBeenCalled();
    row.status = "ready";
    row.resultKey = "reports-synthetic.csv";
    await service.status(principal, "id");
    await service.status(principal, "id");
    expect(media.sign).toHaveBeenCalledTimes(2);
    expect(media.sign).toHaveBeenCalledWith("reports-synthetic.csv");
  });
  it("commits the exact authorized scope and normalized period with the queued intent", async () => {
    const { service, values, audit } = fixture("queued");
    expect((await service.create(principal, request)).status).toBe("queued");
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        ownerId: principal.user.id,
        scopeClassIds: [3, 4],
        status: "queued",
        request: expect.objectContaining({
          period: {
            preset: "custom",
            from: "2026-12-01T00:00:00.000Z",
            to: "2026-12-11T00:00:00.000Z",
          },
        }),
      }),
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "reports.export_queued" }),
      expect.anything(),
    );
  });
});
