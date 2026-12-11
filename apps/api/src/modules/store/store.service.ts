import { Pagination, StoreItem, listResponse } from "@linooks/contracts";
import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, count, eq, inArray } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { type KidRecord, storeItems } from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { avatarAsset, avatarCatalog, avatarLogicalKey } from "./avatar-catalog";
import { AdminStoreItem, type StoreUpsertRequest } from "./store.dto";

@Injectable()
export class StoreService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  private present(row: typeof storeItems.$inferSelect) {
    return AdminStoreItem.parse({
      item: {
        id: row.id,
        kind: row.kind,
        name: row.name,
        imageUrl: this.media.sign(row.imageKey),
        price: row.price,
        owned: false,
        equipped: false,
      },
      status: row.status,
      imageKey: avatarLogicalKey(row.imageKey),
    });
  }

  async list(page: Pagination, activeOnly = false, kid?: Pick<KidRecord, "avatarId">) {
    const offset = (page.page - 1) * page.perPage;
    if (!Number.isSafeInteger(offset) || offset > 2_147_483_647) throw new BadRequestException();
    const where = and(
      inArray(
        storeItems.imageKey,
        avatarCatalog.map((asset) => asset.privateKey),
      ),
      activeOnly ? eq(storeItems.status, "active") : undefined,
    );
    return this.database.db.transaction(
      async (tx) => {
        const [total] = await tx.select({ value: count() }).from(storeItems).where(where);
        const rows = await tx
          .select()
          .from(storeItems)
          .where(where)
          .orderBy(asc(storeItems.id))
          .limit(page.perPage)
          .offset(offset);
        const meta = {
          ...page,
          total: total.value,
          totalPages: Math.ceil(total.value / page.perPage),
        };
        if (activeOnly)
          return listResponse(StoreItem).parse({
            data: rows.map((row) => ({
              ...this.present(row).item,
              owned: row.price === 0,
              equipped: row.kind === "avatar" && row.id === kid?.avatarId,
            })),
            meta,
          });
        return listResponse(AdminStoreItem).parse({
          data: rows.map((row) => this.present(row)),
          meta,
        });
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  private async values(input: StoreUpsertRequest) {
    const asset = avatarAsset(input.imageKey);
    if (input.kind !== "avatar" || !asset)
      throw new BadRequestException("Choose a registered avatar");
    if (!(await this.media.exists(asset.privateKey)))
      throw new NotFoundException("Avatar media unavailable");
    return {
      name: input.name,
      kind: input.kind,
      price: input.price,
      status: input.status,
      imageKey: asset.privateKey,
    };
  }

  async save(input: StoreUpsertRequest, actorId: string, ip?: string, id?: number) {
    const values = await this.values(input);
    return this.database.db.transaction(async (tx) => {
      if (id !== undefined) {
        const [current] = await tx
          .select()
          .from(storeItems)
          .where(eq(storeItems.id, id))
          .for("update");
        if (!current) throw new NotFoundException();
      }
      const [row] =
        id === undefined
          ? await tx.insert(storeItems).values(values).returning()
          : await tx
              .update(storeItems)
              .set({ ...values, updatedAt: new Date() })
              .where(eq(storeItems.id, id))
              .returning();
      await this.audit.record(
        {
          actorId,
          action: id === undefined ? "store.create" : "store.update",
          entity: "store_item",
          entityId: String(row.id),
          ip,
        },
        tx,
      );
      return this.present(row);
    });
  }

  async archive(id: number, actorId: string, ip?: string) {
    await this.database.db.transaction(async (tx) => {
      const [row] = await tx.select().from(storeItems).where(eq(storeItems.id, id)).for("update");
      if (!row) throw new NotFoundException();
      if (row.status === "inactive") return;
      await tx
        .update(storeItems)
        .set({ status: "inactive", updatedAt: new Date() })
        .where(eq(storeItems.id, id));
      await this.audit.record(
        { actorId, action: "store.archive", entity: "store_item", entityId: String(id), ip },
        tx,
      );
    });
  }
}
