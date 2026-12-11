import { Injectable } from "@nestjs/common";
import { and, eq, gt, isNull } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  type RefreshTokenRecord,
  type UserRecord,
  deputyProfiles,
  parentProfiles,
  refreshTokens,
  teacherProfiles,
  users,
} from "../../database/schema";
import { AuditService } from "../audit/audit.service";

export interface NewSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}
export type AuthAccount = UserRecord & { displayName?: string; schoolId?: number };

@Injectable()
export class AuthRepo {
  constructor(
    private readonly database: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  async findByUsername(username: string): Promise<AuthAccount | undefined> {
    const [user] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    return user ? this.profile(user) : undefined;
  }

  async findById(id: string): Promise<AuthAccount | undefined> {
    const [user] = await this.database.db.select().from(users).where(eq(users.id, id)).limit(1);
    return user ? this.profile(user) : undefined;
  }

  private async profile(user: UserRecord): Promise<AuthAccount> {
    if (user.role === "parent") {
      const [profile] = await this.database.db
        .select()
        .from(parentProfiles)
        .where(eq(parentProfiles.userId, user.id))
        .limit(1);
      return { ...user, ...(profile ? { displayName: profile.fullName } : {}) };
    }
    if (user.role === "teacher" || user.role === "deputy") {
      const table = user.role === "teacher" ? teacherProfiles : deputyProfiles;
      const [profile] = await this.database.db
        .select({ name: table.name, schoolId: table.schoolId })
        .from(table)
        .where(eq(table.userId, user.id))
        .limit(1);
      return {
        ...user,
        ...(profile ? { displayName: profile.name, schoolId: profile.schoolId } : {}),
      };
    }
    return user;
  }

  async findActiveSession(
    id: string,
    userId: string,
  ): Promise<{ user: AuthAccount; session: RefreshTokenRecord } | undefined> {
    const [record] = await this.database.db
      .select({ user: users, session: refreshTokens })
      .from(refreshTokens)
      .innerJoin(users, eq(users.id, refreshTokens.userId))
      .where(
        and(
          eq(refreshTokens.id, id),
          eq(users.id, userId),
          eq(users.status, "active"),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);
    return record ? { ...record, user: await this.profile(record.user) } : undefined;
  }

  async createSession(session: NewSession, ip?: string): Promise<boolean> {
    return this.database.db.transaction(async (tx) => {
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, session.userId))
        .for("update");
      if (!user || user.status !== "active") return false;
      const now = new Date();
      await tx.insert(refreshTokens).values(session);
      await tx.update(users).set({ lastLoginAt: now, updatedAt: now }).where(eq(users.id, user.id));
      await this.audit.record(
        { actorId: user.id, action: "auth.login", entity: "session", entityId: session.id, ip },
        tx,
      );
      return true;
    });
  }

  async rotateSession(session: NewSession, previousHash: string, ip?: string): Promise<boolean> {
    return this.database.db.transaction(async (tx) => {
      // Serializes refreshes of the same session: exactly one old token can win.
      // All session mutations lock the user first, then the session.
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, session.userId))
        .for("update");
      const [current] = await tx
        .select()
        .from(refreshTokens)
        .where(and(eq(refreshTokens.id, session.id), eq(refreshTokens.userId, session.userId)))
        .for("update");
      const now = new Date();
      if (
        !user ||
        user.status !== "active" ||
        !current ||
        current.revokedAt ||
        current.expiresAt <= now ||
        current.tokenHash !== previousHash
      )
        return false;
      await tx
        .update(refreshTokens)
        .set({ tokenHash: session.tokenHash, expiresAt: session.expiresAt, updatedAt: now })
        .where(eq(refreshTokens.id, session.id));
      await this.audit.record(
        {
          actorId: session.userId,
          action: "auth.refresh",
          entity: "session",
          entityId: session.id,
          ip,
        },
        tx,
      );
      return true;
    });
  }

  async revokeSession(id: string, userId: string, ip?: string): Promise<void> {
    await this.database.db.transaction(async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
      const now = new Date();
      const changed = await tx
        .update(refreshTokens)
        .set({ revokedAt: now, updatedAt: now })
        .where(
          and(
            eq(refreshTokens.id, id),
            eq(refreshTokens.userId, userId),
            isNull(refreshTokens.revokedAt),
          ),
        )
        .returning({ id: refreshTokens.id });
      if (changed.length)
        await this.audit.record(
          { actorId: userId, action: "auth.logout", entity: "session", entityId: id, ip },
          tx,
        );
    });
  }
}
