import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, countDistinct, eq, inArray, sql } from "drizzle-orm";
import type { DatabaseService } from "../../database/database.service";
import {
  badgeAwards,
  badges,
  coinSettings,
  coinTransactions,
  kids,
  quizAttempts,
  readingLogs,
  rewardGrants,
} from "../../database/schema";

export type RewardTransaction = Parameters<Parameters<DatabaseService["db"]["transaction"]>[0]>[0];
export type RewardReference = { reason: string; refType: string; refId: number };
export type RewardBadge = typeof badges.$inferSelect;
export type GrantedReward = {
  coinsEarned: number;
  newBadges: RewardBadge[];
  granted: boolean;
};

/** One child lock serializes both reading and quiz rewards, including zero-coin events. */
@Injectable()
export class RewardsService {
  async readByRef(
    tx: RewardTransaction,
    kidId: number,
    reference: RewardReference,
  ): Promise<GrantedReward | undefined> {
    const [grant] = await tx
      .select()
      .from(rewardGrants)
      .where(
        and(
          eq(rewardGrants.kidId, kidId),
          eq(rewardGrants.reason, reference.reason),
          eq(rewardGrants.refType, reference.refType),
          eq(rewardGrants.refId, reference.refId),
        ),
      )
      .limit(1);
    if (!grant) return undefined;
    const awarded = grant.newBadgeIds.length
      ? await tx
          .select()
          .from(badges)
          .where(inArray(badges.id, grant.newBadgeIds))
          .orderBy(asc(badges.id))
      : [];
    return { coinsEarned: grant.coinsEarned, newBadges: awarded, granted: true };
  }

  async grant(
    tx: RewardTransaction,
    kidId: number,
    input: RewardReference & { action: string; metrics?: Record<string, number> },
  ): Promise<GrantedReward> {
    // Callers already hold this lock for proof validation; re-locking also protects future callers.
    const [kid] = await tx
      .select({ balance: kids.coinsBalance })
      .from(kids)
      .where(and(eq(kids.id, kidId), eq(kids.status, "active")))
      .for("update");
    if (!kid) throw new NotFoundException();
    const previous = await this.readByRef(tx, kidId, input);
    const [setting] = previous
      ? []
      : await tx
          .select({ amount: coinSettings.amount })
          .from(coinSettings)
          .where(eq(coinSettings.action, input.action))
          .for("share");
    const amount = previous ? 0 : (setting?.amount ?? 0);
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > 2_147_483_647 - kid.balance)
      throw new ConflictException("Reward balance limit reached");
    if (amount > 0) {
      await tx.insert(coinTransactions).values({
        kidId,
        action: "earn",
        amount,
        reason: input.reason,
        refType: input.refType,
        refId: input.refId,
      });
      await tx
        .update(kids)
        .set({ coinsBalance: sql`${kids.coinsBalance} + ${amount}`, updatedAt: new Date() })
        .where(eq(kids.id, kidId));
    }
    const values = input.metrics ?? (await this.metrics(tx, kidId));
    const candidates = await tx.select().from(badges).orderBy(asc(badges.id));
    const newBadges: RewardBadge[] = [];
    for (const badge of candidates) {
      const current = values[badge.metric];
      if (!Number.isFinite(current) || current < badge.targetValue) continue;
      const [award] = await tx
        .insert(badgeAwards)
        .values({ kidId, badgeId: badge.id })
        .onConflictDoNothing({ target: [badgeAwards.kidId, badgeAwards.badgeId] })
        .returning({ id: badgeAwards.id });
      if (award) newBadges.push(badge);
    }
    if (!previous)
      await tx.insert(rewardGrants).values({
        kidId,
        reason: input.reason,
        refType: input.refType,
        refId: input.refId,
        coinsEarned: amount,
        newBadgeIds: newBadges.map((badge) => badge.id),
      });
    // A later, genuinely new perfect attempt may earn a badge after the quiz's coin grant.
    // The first grant remains immutable for completion retries; each attempt stores its own badges.
    return { coinsEarned: amount, newBadges, granted: !previous };
  }

  private async metrics(tx: RewardTransaction, kidId: number): Promise<Record<string, number>> {
    const [reading] = await tx
      .select({ value: countDistinct(readingLogs.bookId) })
      .from(readingLogs)
      .where(and(eq(readingLogs.kidId, kidId), eq(readingLogs.completed, true)));
    const [passed] = await tx
      .select({ value: countDistinct(quizAttempts.quizId) })
      .from(quizAttempts)
      .where(and(eq(quizAttempts.kidId, kidId), eq(quizAttempts.passed, true)));
    const [perfect] = await tx
      .select({ value: countDistinct(quizAttempts.quizId) })
      .from(quizAttempts)
      .where(
        and(
          eq(quizAttempts.kidId, kidId),
          eq(quizAttempts.passed, true),
          eq(quizAttempts.scorePercent, 100),
        ),
      );
    return {
      books_read: reading.value,
      quizzes_passed: passed.value,
      perfect_quizzes: perfect.value,
    };
  }
}
