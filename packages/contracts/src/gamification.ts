import { z } from "zod";
import { Id, IsoDate } from "./common";
import { CoinAction, StoreItemKind } from "./enums";
import { Badge } from "./quizzes";

export const CoinBalance = z.object({
  kidId: Id,
  balance: z.number().int().min(0),
});
export type CoinBalance = z.infer<typeof CoinBalance>;

export const CoinTransaction = z.object({
  id: Id,
  action: CoinAction,
  amount: z.number().int().min(1),
  reason: z.string(),
  refType: z.string().nullable(),
  refId: Id.nullable(),
  createdAt: IsoDate,
});
export type CoinTransaction = z.infer<typeof CoinTransaction>;

export const StoreItem = z.object({
  id: Id,
  kind: StoreItemKind,
  name: z.string(),
  imageUrl: z.string().url(),
  price: z.number().int().min(0),
  owned: z.boolean(),
  equipped: z.boolean(),
});
export type StoreItem = z.infer<typeof StoreItem>;

export const PurchaseRequest = z.object({ itemId: Id });
export type PurchaseRequest = z.infer<typeof PurchaseRequest>;

export const PurchaseResult = z.object({
  item: StoreItem,
  newBalance: z.number().int().min(0),
});
export type PurchaseResult = z.infer<typeof PurchaseResult>;

export const BadgeAward = z.object({
  badge: Badge,
  earnedAt: IsoDate,
});
export type BadgeAward = z.infer<typeof BadgeAward>;

export const LeaderboardEntry = z.object({
  kidId: Id,
  kidName: z.string(),
  avatarUrl: z.string().url().nullable(),
  points: z.number().int(),
  isMe: z.boolean(),
});
export type LeaderboardEntry = z.infer<typeof LeaderboardEntry>;

export const Leaderboard = z.object({
  scope: z.enum(["class", "school"]),
  period: z.enum(["week", "month"]),
  entries: z.array(LeaderboardEntry),
});
export type Leaderboard = z.infer<typeof Leaderboard>;

/** Admin: coin kazanım kuralı. */
export const CoinSetting = z.object({
  id: Id,
  action: z.string(),
  amount: z.number().int().min(0),
  description: z.string(),
});
export type CoinSetting = z.infer<typeof CoinSetting>;
