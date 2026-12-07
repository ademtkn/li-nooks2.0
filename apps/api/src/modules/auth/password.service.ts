import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { argon2id, hash, verify } from "argon2";

@Injectable()
export class PasswordService {
  private readonly dummyHash = this.hash(randomBytes(32).toString("hex"));

  hash(password: string): Promise<string> {
    return hash(password, { type: argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
  }

  async verify(password: string, passwordHash?: string): Promise<boolean> {
    const validHash = passwordHash?.startsWith("$argon2id$") ?? false;
    try {
      const matched = await verify(
        validHash ? (passwordHash as string) : await this.dummyHash,
        password,
      );
      return validHash && matched;
    } catch {
      return false;
    }
  }
}
