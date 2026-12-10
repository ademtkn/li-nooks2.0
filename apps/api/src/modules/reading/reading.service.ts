import {
  type CompleteLogRequest,
  KidReadingStats,
  type OpenLogRequest,
  type Pagination,
  type ProgressRequest,
  QuizAttemptResult,
  ReadingLog,
  listResponse,
} from "@linooks/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { KidRecord } from "../../database/schema";
import type { AuthPrincipal } from "../auth/auth.service";
import { KidsService } from "../kids/kids.service";
import { MediaService } from "../media/media.service";
import { ReadingRepo } from "./reading.repo";

export const ReadingCompletionReward = QuizAttemptResult.pick({
  pointsEarned: true,
  coinsEarned: true,
  newBadges: true,
});
export type ReadingCompletionReward = ReturnType<typeof ReadingCompletionReward.parse>;

@Injectable()
export class ReadingService {
  constructor(
    @Inject(ReadingRepo) private readonly repo: ReadingRepo,
    @Inject(KidsService) private readonly kids: KidsService,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  private assertContext(kid: KidRecord, principal: AuthPrincipal): void {
    if (principal.user.role !== "parent" || kid.parentId !== principal.user.id)
      throw new ForbiddenException();
  }

  async open(
    input: OpenLogRequest,
    kid: KidRecord,
    principal: AuthPrincipal,
    ip?: string,
  ): Promise<number> {
    this.assertContext(kid, principal);
    if (input.kidId !== kid.id) throw new ForbiddenException();
    if (!Number.isSafeInteger(input.bookId) || input.bookId > 2_147_483_647)
      throw new BadRequestException();
    return this.repo.open(input, kid, principal.user.id, ip);
  }

  async progress(
    id: number,
    input: ProgressRequest,
    kid: KidRecord,
    principal: AuthPrincipal,
    ip?: string,
  ): Promise<void> {
    this.assertContext(kid, principal);
    await this.repo.progress(id, input, kid, principal.user.id, ip);
  }

  async complete(
    id: number,
    input: CompleteLogRequest,
    kid: KidRecord,
    principal: AuthPrincipal,
    ip?: string,
  ): Promise<ReadingCompletionReward> {
    this.assertContext(kid, principal);
    const reward = await this.repo.complete(id, input, kid, principal.user.id, ip);
    return ReadingCompletionReward.parse({
      pointsEarned: 0,
      coinsEarned: reward.coinsEarned,
      newBadges: reward.newBadges.map((badge) => ({
        id: badge.id,
        title: badge.title,
        description: badge.description,
        iconUrl: this.media.sign(badge.iconKey),
      })),
    });
  }

  async list(kidId: number, page: Pagination, principal: AuthPrincipal) {
    await this.kids.assertOwned(kidId, principal);
    const offset = (page.page - 1) * page.perPage;
    if (!Number.isSafeInteger(offset) || offset > 2_147_483_647) throw new BadRequestException();
    const result = await this.repo.list(kidId, page);
    return listResponse(ReadingLog).parse({
      data: result.data.map(({ log, title, coverKey }) => {
        if (!coverKey || title === null)
          throw new NotFoundException("Published historical media unavailable");
        return {
          id: log.id,
          bookId: log.bookId,
          title,
          coverUrl: this.media.sign(coverKey),
          mode: log.mode,
          pagesRead: log.pagesRead,
          secondsSpent: log.secondsSpent,
          startedAt: log.startedAt.toISOString(),
          finishedAt: log.finishedAt?.toISOString() ?? null,
          completed: log.completed,
        };
      }),
      meta: { ...page, total: result.total, totalPages: Math.ceil(result.total / page.perPage) },
    });
  }

  async stats(kidId: number, principal: AuthPrincipal) {
    await this.kids.assertOwned(kidId, principal);
    return KidReadingStats.parse(await this.repo.stats(kidId));
  }
}
