import type { Pagination, SubmitQuizAttemptRequest } from "@linooks/contracts";
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  type KidRecord,
  badges,
  books,
  jobOutbox,
  kids,
  quizAttempts,
  quizChoices,
  quizQuestions,
  quizzes,
} from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import { type RewardBadge, RewardsService } from "../rewards/rewards.service";
import { canonicalSubmission, gradeQuiz, quizAttemptIdentity } from "./quizzes.rules";

export type QuizSubmissionResult = {
  attemptId: number;
  scorePercent: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  pointsEarned: number;
  coinsEarned: number;
  newBadges: RewardBadge[];
};

@Injectable()
export class QuizzesRepo {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(RewardsService) private readonly rewards: RewardsService,
  ) {}

  async submit(
    input: SubmitQuizAttemptRequest,
    context: KidRecord,
    actorId: string,
    key?: string,
    ip?: string,
  ): Promise<QuizSubmissionResult> {
    const identity = quizAttemptIdentity(input, key);
    return this.database.db.transaction(async (tx) => {
      const [kid] = await tx
        .select({ pinHash: kids.pinHash })
        .from(kids)
        .where(
          and(
            eq(kids.id, context.id),
            eq(kids.parentId, context.parentId),
            eq(kids.status, "active"),
          ),
        )
        .for("update");
      if (!kid || kid.pinHash !== context.pinHash) throw new ForbiddenException();
      const [previous] = await tx
        .select()
        .from(quizAttempts)
        .where(
          and(
            eq(quizAttempts.kidId, context.id),
            eq(quizAttempts.idempotencyKey, identity.idempotencyKey),
          ),
        )
        .limit(1);
      if (previous) {
        if (previous.requestHash !== identity.requestHash)
          throw new ConflictException("Idempotency key already used");
        const newBadges = previous.newBadgeIds.length
          ? await tx
              .select()
              .from(badges)
              .where(inArray(badges.id, previous.newBadgeIds))
              .orderBy(asc(badges.id))
          : [];
        return {
          attemptId: previous.id,
          scorePercent: previous.scorePercent,
          passed: previous.passed,
          correctCount: previous.correctCount,
          totalQuestions: previous.totalQuestions,
          pointsEarned: previous.pointsEarned,
          coinsEarned: previous.coinsEarned,
          newBadges,
        };
      }
      const [found] = await tx
        .select({ quiz: quizzes })
        .from(quizzes)
        .innerJoin(books, eq(books.id, quizzes.bookId))
        .where(and(eq(quizzes.id, input.quizId), eq(books.status, "published")))
        .for("share");
      if (!found) throw new NotFoundException();
      const questions = await tx
        .select()
        .from(quizQuestions)
        .where(eq(quizQuestions.quizId, found.quiz.id))
        .orderBy(asc(quizQuestions.position));
      const choices = questions.length
        ? await tx
            .select()
            .from(quizChoices)
            .where(
              inArray(
                quizChoices.questionId,
                questions.map((question) => question.id),
              ),
            )
            .orderBy(asc(quizChoices.position))
        : [];
      const result = gradeQuiz({ quiz: found.quiz, questions, choices }, input);
      const [attempt] = await tx
        .insert(quizAttempts)
        .values({
          quizId: found.quiz.id,
          kidId: context.id,
          answers: canonicalSubmission(input).answers,
          ...result,
          durationSec: input.durationSec,
          ...identity,
        })
        .returning({ id: quizAttempts.id });
      const reward = result.passed
        ? await this.rewards.grant(tx, context.id, {
            action: "quiz_pass",
            reason: "quiz_passed",
            refType: "quiz",
            refId: found.quiz.id,
          })
        : { coinsEarned: 0, newBadges: [], granted: false };
      const pointsEarned = reward.granted ? found.quiz.points : 0;
      await tx
        .update(quizAttempts)
        .set({
          coinsEarned: reward.coinsEarned,
          pointsEarned,
          newBadgeIds: reward.newBadges.map((badge) => badge.id),
          updatedAt: new Date(),
        })
        .where(eq(quizAttempts.id, attempt.id));
      // Existing outbox dispatcher delivers notifications only; rewards are already committed here.
      await tx.insert(jobOutbox).values({
        topic: "quiz.completed",
        payload: { attemptId: attempt.id, kidId: context.id, rewardCredited: true },
      });
      await this.audit.record(
        {
          actorId,
          action: "quiz.submit",
          entity: "quiz_attempt",
          entityId: String(attempt.id),
          ip,
        },
        tx,
      );
      return {
        attemptId: attempt.id,
        ...result,
        pointsEarned,
        coinsEarned: reward.coinsEarned,
        newBadges: reward.newBadges,
      };
    });
  }

  async list(kidId: number, page: Pagination) {
    return this.database.db.transaction(
      async (tx) => {
        const [total] = await tx
          .select({ value: count() })
          .from(quizAttempts)
          .where(eq(quizAttempts.kidId, kidId));
        const data = await tx
          .select({
            id: quizAttempts.id,
            quizTitle: quizzes.title,
            bookTitle: sql<string>`case when ${books.status}='published' then ${books.title} else coalesce((select r.snapshot->'book'->>'title' from book_revisions r where r.book_id=${books.id} and r.snapshot->'book'->>'status'='published' order by r.version desc limit 1), 'Book unavailable') end`,
            scorePercent: quizAttempts.scorePercent,
            passed: quizAttempts.passed,
            createdAt: quizAttempts.createdAt,
          })
          .from(quizAttempts)
          .innerJoin(quizzes, eq(quizzes.id, quizAttempts.quizId))
          .innerJoin(books, eq(books.id, quizzes.bookId))
          .where(eq(quizAttempts.kidId, kidId))
          .orderBy(desc(quizAttempts.createdAt), desc(quizAttempts.id))
          .limit(page.perPage)
          .offset((page.page - 1) * page.perPage);
        return { data, total: total.value };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }
}
