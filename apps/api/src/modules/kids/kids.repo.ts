import type { Pagination } from "@linooks/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, count, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { DatabaseService } from "../../database/database.service";
import { classes, kids, levels, storeItems, streaks } from "../../database/schema";
import { AuditService } from "../audit/audit.service";

const avatars = alias(storeItems, "kid_avatars");
const wallpapers = alias(storeItems, "kid_wallpapers");
export type NewKid = typeof kids.$inferInsert;
export type KidChanges = Partial<
  Pick<NewKid, "name" | "birthYear" | "avatarId" | "levelId" | "classCode" | "pinHash">
>;
type Transaction = Parameters<Parameters<DatabaseService["db"]["transaction"]>[0]>[0];

@Injectable()
export class KidsRepo {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private async lockFreeAvatar(tx: Transaction, id: number | null | undefined) {
    if (id == null) return;
    const [avatar] = await tx.select().from(storeItems).where(eq(storeItems.id, id)).for("share");
    if (!avatar || avatar.kind !== "avatar" || avatar.status !== "active")
      throw new BadRequestException();
    if (avatar.price !== 0) throw new ForbiddenException();
  }

  async findOwned(id: number, parentId: string) {
    const [kid] = await this.database.db
      .select()
      .from(kids)
      .where(and(eq(kids.id, id), eq(kids.parentId, parentId), eq(kids.status, "active")))
      .limit(1);
    return kid as typeof kid | undefined;
  }

  async findLevel(code: string) {
    const [level] = await this.database.db
      .select()
      .from(levels)
      .where(eq(levels.code, code))
      .limit(1);
    return level as typeof level | undefined;
  }

  async findAvatar(id: number) {
    const [avatar] = await this.database.db
      .select()
      .from(storeItems)
      .where(
        and(eq(storeItems.id, id), eq(storeItems.kind, "avatar"), eq(storeItems.status, "active")),
      )
      .limit(1);
    return avatar as typeof avatar | undefined;
  }

  async findClass(code: string) {
    const [room] = await this.database.db
      .select({ id: classes.id })
      .from(classes)
      .where(and(eq(classes.classCode, code), eq(classes.status, "active")))
      .limit(1);
    return room as typeof room | undefined;
  }

  private profileQuery() {
    return this.database.db
      .select({
        kid: kids,
        levelCode: levels.code,
        avatarKey: avatars.imageKey,
        wallpaperKey: wallpapers.imageKey,
        streakDays: streaks.currentDays,
      })
      .from(kids)
      .innerJoin(levels, eq(levels.id, kids.levelId))
      .leftJoin(avatars, eq(avatars.id, kids.avatarId))
      .leftJoin(wallpapers, eq(wallpapers.id, kids.wallpaperId))
      .leftJoin(streaks, eq(streaks.kidId, kids.id));
  }

  async profile(id: number, parentId: string) {
    const [row] = await this.profileQuery()
      .where(and(eq(kids.id, id), eq(kids.parentId, parentId), eq(kids.status, "active")))
      .limit(1);
    if (!row) throw new NotFoundException();
    return row;
  }

  async list(parentId: string, page: Pagination) {
    const where = and(eq(kids.parentId, parentId), eq(kids.status, "active"));
    return this.database.db.transaction(
      async (tx) => {
        const [total] = await tx.select({ value: count() }).from(kids).where(where);
        // The same snapshot keeps list metadata consistent with its rows.
        const data = await tx
          .select({
            kid: kids,
            levelCode: levels.code,
            avatarKey: avatars.imageKey,
            wallpaperKey: wallpapers.imageKey,
            streakDays: streaks.currentDays,
          })
          .from(kids)
          .innerJoin(levels, eq(levels.id, kids.levelId))
          .leftJoin(avatars, eq(avatars.id, kids.avatarId))
          .leftJoin(wallpapers, eq(wallpapers.id, kids.wallpaperId))
          .leftJoin(streaks, eq(streaks.kidId, kids.id))
          .where(where)
          .orderBy(asc(kids.id))
          .limit(page.perPage)
          .offset((page.page - 1) * page.perPage);
        return { data, total: total.value };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  async create(input: NewKid, ip?: string): Promise<number> {
    return this.database.db.transaction(async (tx) => {
      await this.lockFreeAvatar(tx, input.avatarId);
      const [created] = await tx.insert(kids).values(input).returning({ id: kids.id });
      await tx.insert(streaks).values({ kidId: created.id });
      await this.audit.record(
        {
          actorId: input.parentId,
          action: "kid.create",
          entity: "kid",
          entityId: String(created.id),
          ip,
        },
        tx,
      );
      return created.id;
    });
  }

  async update(id: number, parentId: string, changes: KidChanges, ip?: string): Promise<void> {
    await this.database.db.transaction(async (tx) => {
      const [kid] = await tx
        .select({ id: kids.id })
        .from(kids)
        .where(and(eq(kids.id, id), eq(kids.parentId, parentId), eq(kids.status, "active")))
        .for("update");
      if (!kid) throw new NotFoundException();
      await this.lockFreeAvatar(tx, changes.avatarId);
      await tx
        .update(kids)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(kids.id, id));
      await this.audit.record(
        {
          actorId: parentId,
          action: changes.pinHash ? "kid.pin_update" : "kid.update",
          entity: "kid",
          entityId: String(id),
          ip,
        },
        tx,
      );
    });
  }
}
