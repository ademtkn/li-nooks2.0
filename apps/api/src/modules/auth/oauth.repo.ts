import { createHash, randomUUID } from "node:crypto";
import { EmailRegisterRequest } from "@linooks/contracts";
import type { Locale } from "@linooks/contracts";
import { ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { and, eq, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { oauthIdentities, parentProfiles, users } from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import { AuthRepo } from "./auth.repo";
import type { VerifiedIdentity } from "./oauth-verifier.service";
import { PasswordService } from "./password.service";

@Injectable()
export class OAuthRepo {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuthRepo) private readonly auth: AuthRepo,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}
  async account(identity: VerifiedIdentity, locale: Locale, ip?: string) {
    const hash = createHash("sha256")
      .update(`${identity.provider}:${identity.subject}`)
      .digest("hex");
    // No password can authenticate an OAuth-only account: store a discarded random argon2id hash.
    const passwordHash = await this.passwords.hash(
      createHash("sha256").update(randomUUID()).digest("hex"),
    );
    const id = await this.database.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`oauth:${hash}`}))`);
      const [linked] = await tx
        .select({ user: users })
        .from(oauthIdentities)
        .innerJoin(users, eq(users.id, oauthIdentities.userId))
        .where(
          and(
            eq(oauthIdentities.provider, identity.provider),
            eq(oauthIdentities.subject, identity.subject),
          ),
        )
        .for("update");
      if (linked) {
        if (linked.user.status !== "active") throw new ForbiddenException();
        return linked.user.id;
      }
      const email = EmailRegisterRequest.shape.email.safeParse(identity.email);
      if (!email.success) throw new UnauthorizedException();
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`oauth-email:${email.data}`}))`);
      // Matching email alone never links an external identity to an existing privileged account.
      const [existing] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.data))
        .limit(1);
      if (existing)
        throw new ForbiddenException("Account linking requires an authenticated account");
      const [user] = await tx
        .insert(users)
        .values({
          role: "parent",
          username: `oauth_${identity.provider}_${hash.slice(0, 32)}`,
          email: email.data,
          passwordHash,
          locale,
        })
        .returning();
      await tx
        .insert(parentProfiles)
        .values({ userId: user.id, fullName: identity.name?.trim() || "Li-Nooks family" });
      await tx
        .insert(oauthIdentities)
        .values({ provider: identity.provider, subject: identity.subject, userId: user.id });
      await this.audit.record(
        {
          actorId: user.id,
          action: "auth.oauth_account_created",
          entity: "user",
          entityId: user.id,
          ip,
        },
        tx,
      );
      // No subscription row means Free; the shared paid Plan schema requires a positive price.
      return user.id;
    });
    const account = await this.auth.findById(id);
    if (!account || account.status !== "active") throw new UnauthorizedException();
    return account;
  }
}
