import { createHash, timingSafeEqual } from "node:crypto";
import type { KidPinRequest } from "@linooks/contracts";
import { ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { KidRecord } from "../../database/schema";
import { RedisService } from "../../infrastructure/redis.service";
import { AuditService } from "../audit/audit.service";
import type { AuthPrincipal } from "../auth/auth.service";
import { PasswordService } from "../auth/password.service";
import { KidsService } from "./kids.service";

const proofDigest = (pinHash: string): string => createHash("sha256").update(pinHash).digest("hex");

@Injectable()
export class KidPinService {
  constructor(
    @Inject(KidsService) private readonly kids: KidsService,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private key(principal: AuthPrincipal, kidId: number): string {
    return `linooks:kid-pin:${principal.user.id}:${principal.sessionId}:${kidId}`;
  }

  async unlock(input: KidPinRequest, principal: AuthPrincipal, ip?: string): Promise<void> {
    const kid = await this.kids.assertOwned(input.kidId, principal);
    if (!(await this.passwords.verify(input.pin, kid.pinHash))) {
      await this.audit.record({
        actorId: principal.user.id,
        action: "auth.kid_pin_failed",
        entity: "kid",
        entityId: String(kid.id),
        ip,
      });
      throw new ForbiddenException();
    }
    const ttl = Math.min(
      900,
      Math.floor((new Date(principal.expiresAt).getTime() - Date.now()) / 1000),
    );
    if (!Number.isFinite(ttl) || ttl <= 0) throw new UnauthorizedException();
    await this.audit.record({
      actorId: principal.user.id,
      action: "auth.kid_pin",
      entity: "kid",
      entityId: String(kid.id),
      ip,
    });
    await this.redis.client.set(this.key(principal, kid.id), proofDigest(kid.pinHash), "EX", ttl);
  }

  async assertVerified(kid: KidRecord, principal: AuthPrincipal): Promise<void> {
    const proof = await this.redis.client.get(this.key(principal, kid.id));
    const expected = proofDigest(kid.pinHash);
    if (
      !proof ||
      !/^[a-f0-9]{64}$/.test(proof) ||
      !timingSafeEqual(Buffer.from(proof), Buffer.from(expected))
    ) {
      throw new ForbiddenException();
    }
  }
}
