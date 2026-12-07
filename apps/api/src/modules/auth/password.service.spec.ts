import { argon2i, hash } from "argon2";
import { PasswordService } from "./password.service";

jest.setTimeout(30_000);

describe("PasswordService", () => {
  let service: PasswordService;

  beforeAll(() => {
    service = new PasswordService();
  });

  it("creates salted argon2id hashes and verifies the original synthetic password", async () => {
    const password = "synthetic-parent-password";
    const [first, second] = await Promise.all([service.hash(password), service.hash(password)]);
    expect(first).toMatch(/^\$argon2id\$/);
    expect(second).toMatch(/^\$argon2id\$/);
    expect(first).not.toBe(second);
    expect(first).not.toContain(password);
    await expect(service.verify(password, first)).resolves.toBe(true);
    await expect(service.verify("different-synthetic-password", first)).resolves.toBe(false);
  });

  it("performs a safe negative verification for missing, plaintext and malformed hashes", async () => {
    for (const stored of [undefined, "synthetic-plaintext", "$argon2id$malformed"]) {
      await expect(service.verify("synthetic-password", stored)).resolves.toBe(false);
    }
  });

  it("rejects older argon2 variants even when their password matches", async () => {
    const password = "synthetic-password";
    const oldHash = await hash(password, { type: argon2i, memoryCost: 4096, timeCost: 2 });
    await expect(service.verify(password, oldHash)).resolves.toBe(false);
  });
});
