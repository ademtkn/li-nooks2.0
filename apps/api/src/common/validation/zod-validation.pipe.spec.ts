import { LoginRequest, RefreshRequest, Role } from "@linooks/contracts";
import { BadRequestException } from "@nestjs/common";
import { ContractValidationException, ZodValidationPipe } from "./zod-validation.pipe";

describe("ZodValidationPipe", () => {
  it("parses the shared contract and discards unspecified fields", () => {
    const pipe = new ZodValidationPipe(LoginRequest);
    expect(
      pipe.transform({
        username: "synthetic-parent",
        password: "synthetic-password",
        role: "admin",
      }),
    ).toEqual({ username: "synthetic-parent", password: "synthetic-password" });
  });

  it("rejects invalid credentials with field details and no submitted values", () => {
    const pipe = new ZodValidationPipe(LoginRequest);
    let exception: unknown;
    try {
      pipe.transform({ username: "s", password: "secret" });
    } catch (error) {
      exception = error;
    }
    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception).toBeInstanceOf(ContractValidationException);
    expect((exception as ContractValidationException).details).toEqual([
      { field: "username", message: "Value is too short or too small" },
      { field: "password", message: "Value is too short or too small" },
    ]);
    expect(JSON.stringify(exception)).not.toContain("secret");
  });

  it("does not echo values included in Zod's default enum error messages", () => {
    const pipe = new ZodValidationPipe(Role);
    let exception: unknown;
    try {
      pipe.transform("sensitive-input-value");
    } catch (error) {
      exception = error;
    }
    expect((exception as ContractValidationException).details).toEqual([
      { message: "Unsupported value" },
    ]);
    expect(JSON.stringify(exception)).not.toContain("sensitive-input-value");
  });

  it("uses the frozen refresh contract without imposing a copied minimum length", () => {
    expect(new ZodValidationPipe(RefreshRequest).transform({ refreshToken: "" })).toEqual({
      refreshToken: "",
    });
  });
});
