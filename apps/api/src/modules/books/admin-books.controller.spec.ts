import { Role } from "@linooks/contracts";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RESPONSE_CONTRACT } from "../../common/validation/zod-response.interceptor";
import { RolesGuard } from "../auth/roles.guard";
import { AdminBooksController } from "./admin-books.controller";
import { AdminBookResult, PublishBookRequest } from "./admin-books.dto";

jest.mock(
  "@aws-sdk/client-s3",
  () => ({
    S3Client: jest.fn(),
    PutObjectCommand: jest.fn(),
    GetObjectCommand: jest.fn(),
    DeleteObjectCommand: jest.fn(),
  }),
  { virtual: true },
);

describe("AdminBooksController access contracts", () => {
  const guard = new RolesGuard(new Reflector());
  it.each(["create", "update", "upload", "tts", "publish", "revisions"] as const)(
    "requires the admin role for %s",
    (method) => {
      for (const role of Role.options) {
        const context = {
          getClass: () => AdminBooksController,
          getHandler: () => AdminBooksController.prototype[method],
          switchToHttp: () => ({ getRequest: () => ({ auth: { user: { role } } }) }),
        } as unknown as ExecutionContext;
        if (role === "admin") expect(guard.canActivate(context)).toBe(true);
        else expect(() => guard.canActivate(context)).toThrow();
      }
    },
  );

  it("uses the derived id response for drafts instead of fabricating a BookDetail page count", () => {
    for (const method of ["create", "update", "publish"] as const) {
      expect(Reflect.getMetadata(RESPONSE_CONTRACT, AdminBooksController.prototype[method])).toBe(
        AdminBookResult,
      );
    }
    expect(AdminBookResult.parse(1)).toEqual({ id: 1 });
    expect(() => AdminBookResult.parse(0)).toThrow();
  });

  it("requires an explicit publication status instead of silently switching to draft", () => {
    expect(() => PublishBookRequest.parse({})).toThrow();
    expect(PublishBookRequest.parse({ status: "published" })).toEqual({ status: "published" });
  });
});
