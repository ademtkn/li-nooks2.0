import {
  Pagination,
  QuizAttemptResult,
  QuizAttemptSummary,
  SubmitQuizAttemptRequest,
  listResponse,
} from "@linooks/contracts";
import { BadRequestException, ForbiddenException, Inject, Injectable } from "@nestjs/common";
import type { KidRecord } from "../../database/schema";
import type { AuthPrincipal } from "../auth/auth.service";
import { KidsService } from "../kids/kids.service";
import { MediaService } from "../media/media.service";
import { QuizzesRepo } from "./quizzes.repo";
import { quizAttemptIdentity } from "./quizzes.rules";

@Injectable()
export class QuizzesService {
  constructor(
    @Inject(QuizzesRepo) private readonly repo: QuizzesRepo,
    @Inject(KidsService) private readonly kids: KidsService,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  async submit(
    input: SubmitQuizAttemptRequest,
    kid: KidRecord,
    principal: AuthPrincipal,
    key?: string,
    ip?: string,
  ): Promise<QuizAttemptResult> {
    if (principal.user.role !== "parent" || principal.user.id !== kid.parentId)
      throw new ForbiddenException();
    const parsed = SubmitQuizAttemptRequest.safeParse(input);
    if (
      !parsed.success ||
      [
        input.quizId,
        ...input.answers.flatMap((answer) => [answer.questionId, ...answer.choiceIds]),
      ].some((id) => !Number.isSafeInteger(id) || id > 2_147_483_647)
    )
      throw new BadRequestException();
    quizAttemptIdentity(parsed.data, key);
    const result = await this.repo.submit(parsed.data, kid, principal.user.id, key, ip);
    return QuizAttemptResult.parse({
      ...result,
      newBadges: result.newBadges.map((badge) => ({
        id: badge.id,
        title: badge.title,
        description: badge.description,
        iconUrl: this.media.sign(badge.iconKey),
      })),
    });
  }

  async list(kidId: number, page: Pagination, principal: AuthPrincipal) {
    await this.kids.assertOwned(kidId, principal);
    const parsed = Pagination.parse(page);
    const offset = (parsed.page - 1) * parsed.perPage;
    if (!Number.isSafeInteger(offset) || offset > 2_147_483_647) throw new BadRequestException();
    const result = await this.repo.list(kidId, parsed);
    return listResponse(QuizAttemptSummary).parse({
      data: result.data.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
      meta: {
        ...parsed,
        total: result.total,
        totalPages: Math.ceil(result.total / parsed.perPage),
      },
    });
  }
}
