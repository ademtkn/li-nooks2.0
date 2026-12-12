import { BadgeAward, type Pagination, listResponse } from "@linooks/contracts";
import { BadRequestException, ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { count, desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { type KidRecord, badgeAwards, badges } from "../../database/schema";
import { MediaService } from "../media/media.service";

@Injectable()
export class KidBadgesService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}
  async list(kidId: number, page: Pagination, kid: KidRecord) {
    if (kidId !== kid.id) throw new ForbiddenException();
    const offset = (page.page - 1) * page.perPage;
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 2_147_483_647)
      throw new BadRequestException();
    return this.database.db.transaction(
      async (tx) => {
        const [total] = await tx
          .select({ value: count() })
          .from(badgeAwards)
          .where(eq(badgeAwards.kidId, kid.id));
        const rows = await tx
          .select({ badge: badges, earnedAt: badgeAwards.earnedAt })
          .from(badgeAwards)
          .innerJoin(badges, eq(badges.id, badgeAwards.badgeId))
          .where(eq(badgeAwards.kidId, kid.id))
          .orderBy(desc(badgeAwards.earnedAt), desc(badgeAwards.badgeId))
          .limit(page.perPage)
          .offset(offset);
        return listResponse(BadgeAward).parse({
          data: rows.map(({ badge, earnedAt }) => ({
            badge: {
              id: badge.id,
              title: badge.title,
              description: badge.description,
              iconUrl: this.media.sign(badge.iconKey),
            },
            earnedAt: earnedAt.toISOString(),
          })),
          meta: { ...page, total: total.value, totalPages: Math.ceil(total.value / page.perPage) },
        });
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }
}
