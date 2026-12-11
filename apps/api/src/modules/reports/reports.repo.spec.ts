import { ReportRequest } from "@linooks/contracts";
import { ForbiddenException } from "@nestjs/common";
import type { DatabaseService } from "../../database/database.service";
import type { AuditService } from "../audit/audit.service";
import type { AuthPrincipal } from "../auth/auth.service";
import { ReportsRepo } from "./reports.repo";

const input = ReportRequest.parse({ period: { preset: "month" }, metrics: ["books_read"] });
const principal = (role: AuthPrincipal["user"]["role"]): AuthPrincipal => ({
  user: {
    id: "00000000-0000-4000-8000-000000000001",
    role,
    name: "Synthetic",
    email: null,
    locale: "en",
  },
  sessionId: "synthetic",
  expiresAt: "2026-12-11T00:00:00Z",
});
function fixture(answers: unknown[][]) {
  const select = jest.fn(() => {
    const rows = answers.shift();
    const chain = { from: () => chain, innerJoin: () => chain, where: async () => rows };
    return chain;
  });
  const audit = { record: jest.fn() };
  const repo = new ReportsRepo(
    { db: { select } } as unknown as DatabaseService,
    audit as unknown as AuditService,
  );
  return { repo, select };
}
describe("reports authorization uses DB profiles and class ownership", () => {
  it("rejects a parent before reading profiles", async () => {
    const { repo, select } = fixture([]);
    await expect(repo.scope(principal("parent"), input)).rejects.toThrow(ForbiddenException);
    expect(select).not.toHaveBeenCalled();
  });
  it.each(["teacher", "deputy"] as const)("rejects a %s without its role profile", async (role) => {
    await expect(fixture([[]]).repo.scope(principal(role), input)).rejects.toThrow(
      ForbiddenException,
    );
  });
  it("rejects a forged school ID before querying its classes", async () => {
    const { repo, select } = fixture([[{ id: 3, schoolId: 1 }]]);
    await expect(repo.scope(principal("teacher"), { ...input, schoolId: 2 })).rejects.toThrow(
      ForbiddenException,
    );
    expect(select).toHaveBeenCalledTimes(1);
  });
  it("rejects a class outside the teacher's own class scope", async () => {
    const { repo } = fixture([[{ id: 3, schoolId: 1 }], [{ id: 1 }], []]);
    await expect(repo.scope(principal("teacher"), { ...input, classId: 7 })).rejects.toThrow(
      ForbiddenException,
    );
  });
  it("returns only DB-authorized class IDs", async () => {
    const { repo } = fixture([[{ id: 3, schoolId: 1 }], [{ id: 1 }], [{ id: 8 }]]);
    await expect(repo.scope(principal("teacher"), input)).resolves.toEqual([8]);
  });
  it("allows an empty authorized school without fabricating rows", async () => {
    const { repo } = fixture([[{ id: 3, schoolId: 1 }], [{ id: 1 }], []]);
    await expect(repo.scope(principal("deputy"), input)).resolves.toEqual([]);
  });
});
