import {
  ActiveStatus,
  AssignmentStatus,
  BookStatus,
  CoinAction,
  Currency,
  ExportJob,
  type HighlightMark,
  HomeSectionType,
  KidReadMode,
  Locale,
  OAuthProvider,
  PaymentProvider,
  QuestionType,
  ReadingSource,
  type ReportRequest,
  Role,
  StoreItemKind,
  type SubmitQuizAttemptRequest,
  SubscriptionStatus,
  SubscriptionTier,
} from "@linooks/contracts";
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  inet,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", Role.options);
export const userLocale = pgEnum("user_locale", Locale.options);
export const activeStatus = pgEnum("active_status", ActiveStatus.options);
export const coinAction = pgEnum("coin_action", CoinAction.options);
export const assignmentStatus = pgEnum("assignment_status", AssignmentStatus.options);
export const oauthProvider = pgEnum("oauth_provider", OAuthProvider.options);
export const paymentProvider = pgEnum("payment_provider", PaymentProvider.options);
export const subscriptionTier = pgEnum("subscription_tier", SubscriptionTier.options);
export const subscriptionStatus = pgEnum("subscription_status", SubscriptionStatus.options);
export const currency = pgEnum("currency", Currency.options);
export const asyncJobStatus = pgEnum("async_job_status", ExportJob.shape.status.options);

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    role: userRole("role").notNull(),
    username: text("username").notNull().unique(),
    email: text("email").unique(),
    passwordHash: text("password_hash").notNull(),
    locale: userLocale("locale").notNull().default("en"),
    status: activeStatus("status").notNull().default("active"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [check("users_password_hash_argon2id", sql`${table.passwordHash} LIKE '$argon2id$%'`)],
);

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [index("refresh_tokens_user_id_idx").on(table.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    before: jsonb("before").$type<Record<string, unknown>>(),
    after: jsonb("after").$type<Record<string, unknown>>(),
    ip: inet("ip"),
    ...timestamps(),
  },
  (table) => [index("audit_logs_actor_id_idx").on(table.actorId)],
);

export type UserRecord = typeof users.$inferSelect;
export type RefreshTokenRecord = typeof refreshTokens.$inferSelect;

export const bookStatus = pgEnum("book_status", BookStatus.options);
export const kidReadMode = pgEnum("kid_read_mode", KidReadMode.options);
export const readingSource = pgEnum("reading_source", ReadingSource.options);
export const storeItemKind = pgEnum("store_item_kind", StoreItemKind.options);
export const questionType = pgEnum("question_type", QuestionType.options);
export const homeSectionType = pgEnum("home_section_type", HomeSectionType.options);

type LocalizedText = Record<Locale, string>;
const localeArraySql = sql.raw(
  `ARRAY[${Locale.options.map((locale) => `'${locale}'`).join(",")}]::text[]`,
);

export const languages = pgTable("languages", {
  id: serial("id").primaryKey(),
  code: userLocale("code").notNull().unique(),
  name: text("name").notNull(),
  ...timestamps(),
});

export const levels = pgTable(
  "levels",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    title: text("title").notNull(),
    minAge: integer("min_age").notNull(),
    maxAge: integer("max_age").notNull(),
    ...timestamps(),
  },
  (table) => [
    check("levels_code_range", sql`${table.code} ~ '^L([1-9]|1[0-2])$'`),
    check(
      "levels_age_range",
      sql`${table.minAge} >= 2 AND ${table.maxAge} <= 16 AND ${table.minAge} <= ${table.maxAge}`,
    ),
  ],
);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  title: jsonb("title").$type<LocalizedText>().notNull(),
  iconUrl: text("icon_url"),
  order: integer("order").notNull().default(0),
  ...timestamps(),
});

export const topics = pgTable("topics", {
  id: serial("id").primaryKey(),
  title: jsonb("title").$type<LocalizedText>().notNull(),
  ...timestamps(),
});

export const authors = pgTable("authors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ...timestamps(),
});

export const publishers = pgTable("publishers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ...timestamps(),
});

export const series = pgTable(
  "series",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    languageId: integer("language_id")
      .notNull()
      .references(() => languages.id),
    ...timestamps(),
  },
  (table) => [index("series_language_id_idx").on(table.languageId)],
);

export const books = pgTable(
  "books",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    languageId: integer("language_id")
      .notNull()
      .references(() => languages.id),
    levelId: integer("level_id")
      .notNull()
      .references(() => levels.id),
    ageRating: text("age_rating").notNull(),
    authorId: integer("author_id").references(() => authors.id),
    publisherId: integer("publisher_id").references(() => publishers.id),
    year: integer("year"),
    description: jsonb("description").$type<Partial<LocalizedText>>(),
    coverKey: text("cover_key"),
    readMinutes: integer("read_minutes").notNull().default(0),
    pageCount: integer("page_count").notNull().default(0),
    rating: doublePrecision("rating").notNull().default(0),
    status: bookStatus("status").notNull().default("draft"),
    seriesId: integer("series_id").references(() => series.id),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    index("books_language_id_idx").on(table.languageId),
    index("books_level_id_idx").on(table.levelId),
    index("books_author_id_idx").on(table.authorId),
    index("books_publisher_id_idx").on(table.publisherId),
    index("books_series_id_idx").on(table.seriesId),
    index("books_status_published_at_idx").on(table.status, table.publishedAt),
    check("books_read_minutes_nonnegative", sql`${table.readMinutes} >= 0`),
    check("books_page_count_nonnegative", sql`${table.pageCount} >= 0`),
    check(
      "books_published_content_present",
      sql`${table.status} <> 'published' OR (${table.pageCount} > 0 AND ${table.coverKey} IS NOT NULL)`,
    ),
    check("books_rating_range", sql`${table.rating} >= 0 AND ${table.rating} <= 5`),
  ],
);

export const bookCategories = pgTable(
  "book_categories",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("book_categories_book_category_unique").on(table.bookId, table.categoryId),
    index("book_categories_category_id_idx").on(table.categoryId),
  ],
);

export const bookTopics = pgTable(
  "book_topics",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("book_topics_book_topic_unique").on(table.bookId, table.topicId),
    index("book_topics_topic_id_idx").on(table.topicId),
  ],
);

export const bookRevisions = pgTable(
  "book_revisions",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    note: text("note"),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("book_revisions_book_version_unique").on(table.bookId, table.version),
    check("book_revisions_version_positive", sql`${table.version} > 0`),
  ],
);

export const bookPages = pgTable(
  "book_pages",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    imageKey: text("image_key").notNull(),
    text: text("text"),
    audioKey: text("audio_key"),
    audioDurationMs: integer("audio_duration_ms"),
    highlightMarks: jsonb("highlight_marks").$type<HighlightMark[]>(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("book_pages_book_position_unique").on(table.bookId, table.position),
    check("book_pages_position_positive", sql`${table.position} > 0`),
    check("book_pages_audio_duration_nonnegative", sql`${table.audioDurationMs} >= 0`),
  ],
);

export const words = pgTable(
  "words",
  {
    id: serial("id").primaryKey(),
    word: text("word").notNull(),
    definition: jsonb("definition").$type<LocalizedText>().notNull(),
    imageUrl: text("image_url"),
    pronunciationUrl: text("pronunciation_url"),
    levelId: integer("level_id").references(() => levels.id),
    ...timestamps(),
  },
  (table) => [
    index("words_word_idx").on(table.word),
    index("words_level_id_idx").on(table.levelId),
  ],
);

export const videos = pgTable(
  "videos",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    thumbnailKey: text("thumbnail_key").notNull(),
    streamUrl: text("stream_url").notNull(),
    durationSec: integer("duration_sec").notNull(),
    ageRating: text("age_rating").notNull(),
    status: activeStatus("status").notNull().default("active"),
    ...timestamps(),
  },
  (table) => [check("videos_duration_nonnegative", sql`${table.durationSec} >= 0`)],
);

export const homeSections = pgTable("home_sections", {
  id: serial("id").primaryKey(),
  type: homeSectionType("type").notNull(),
  title: text("title").notNull(),
  order: integer("order").notNull().default(0),
  status: activeStatus("status").notNull().default("active"),
  ...timestamps(),
});

export const homeSectionBooks = pgTable(
  "home_section_books",
  {
    id: serial("id").primaryKey(),
    sectionId: integer("section_id")
      .notNull()
      .references(() => homeSections.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("home_section_books_section_book_unique").on(table.sectionId, table.bookId),
    index("home_section_books_book_id_idx").on(table.bookId),
  ],
);

export const storeItems = pgTable(
  "store_items",
  {
    id: serial("id").primaryKey(),
    kind: storeItemKind("kind").notNull(),
    name: text("name").notNull(),
    imageKey: text("image_key").notNull(),
    price: integer("price").notNull(),
    status: activeStatus("status").notNull().default("active"),
    ...timestamps(),
  },
  (table) => [check("store_items_price_nonnegative", sql`${table.price} >= 0`)],
);

export const schools = pgTable(
  "schools",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    country: text("country").notNull(),
    logoUrl: text("logo_url"),
    locales: text("locales").array().$type<Locale[]>().notNull(),
    status: activeStatus("status").notNull().default("active"),
    subscriptionExpiresAt: timestamp("subscription_expires_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [check("schools_locales_valid", sql`${table.locales} <@ ${localeArraySql}`)],
);

export const teacherProfiles = pgTable(
  "teacher_profiles",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    schoolId: integer("school_id")
      .notNull()
      .references(() => schools.id),
    name: text("name").notNull(),
    phone: text("phone"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("teacher_profiles_user_id_unique").on(table.userId),
    index("teacher_profiles_school_id_idx").on(table.schoolId),
  ],
);

export const classes = pgTable(
  "classes",
  {
    id: serial("id").primaryKey(),
    schoolId: integer("school_id")
      .notNull()
      .references(() => schools.id),
    teacherId: integer("teacher_id").references(() => teacherProfiles.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    grade: text("grade"),
    classCode: text("class_code").notNull().unique(),
    languageId: integer("language_id")
      .notNull()
      .references(() => languages.id),
    status: activeStatus("status").notNull().default("active"),
    ...timestamps(),
  },
  (table) => [
    index("classes_school_id_idx").on(table.schoolId),
    index("classes_teacher_id_idx").on(table.teacherId),
    index("classes_language_id_idx").on(table.languageId),
  ],
);

export const kids = pgTable(
  "kids",
  {
    id: serial("id").primaryKey(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => users.id),
    name: text("name").notNull(),
    avatarId: integer("avatar_id").references(() => storeItems.id, { onDelete: "set null" }),
    wallpaperId: integer("wallpaper_id").references(() => storeItems.id, { onDelete: "set null" }),
    birthYear: integer("birth_year").notNull(),
    levelId: integer("level_id")
      .notNull()
      .references(() => levels.id),
    classCode: text("class_code"),
    pinHash: text("pin_hash").notNull(),
    coinsBalance: integer("coins_balance").notNull().default(0),
    status: activeStatus("status").notNull().default("active"),
    ...timestamps(),
  },
  (table) => [
    index("kids_parent_id_idx").on(table.parentId),
    index("kids_avatar_id_idx").on(table.avatarId),
    index("kids_wallpaper_id_idx").on(table.wallpaperId),
    index("kids_level_id_idx").on(table.levelId),
    check("kids_pin_hash_argon2id", sql`${table.pinHash} LIKE '$argon2id$%'`),
    check("kids_coins_balance_nonnegative", sql`${table.coinsBalance} >= 0`),
  ],
);

export const classKids = pgTable(
  "class_kids",
  {
    id: serial("id").primaryKey(),
    classId: integer("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    status: activeStatus("status").notNull().default("active"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("class_kids_class_kid_unique").on(table.classId, table.kidId),
    index("class_kids_kid_id_idx").on(table.kidId),
  ],
);

export const quizzes = pgTable(
  "quizzes",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    points: integer("points").notNull().default(10),
    passingScore: integer("passing_score").notNull().default(60),
    ...timestamps(),
  },
  (table) => [
    index("quizzes_book_id_idx").on(table.bookId),
    index("quizzes_creator_id_idx").on(table.creatorId),
    check("quizzes_points_nonnegative", sql`${table.points} >= 0`),
    check("quizzes_passing_score_range", sql`${table.passingScore} BETWEEN 0 AND 100`),
  ],
);

export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: serial("id").primaryKey(),
    quizId: integer("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    type: questionType("type").notNull(),
    text: text("text").notNull(),
    imageUrl: text("image_url"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("quiz_questions_quiz_position_unique").on(table.quizId, table.position),
    check("quiz_questions_position_positive", sql`${table.position} > 0`),
  ],
);

export const quizChoices = pgTable(
  "quiz_choices",
  {
    id: serial("id").primaryKey(),
    questionId: integer("question_id")
      .notNull()
      .references(() => quizQuestions.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    position: integer("position").notNull(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("quiz_choices_question_position_unique").on(table.questionId, table.position),
    check("quiz_choices_position_positive", sql`${table.position} > 0`),
  ],
);

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: serial("id").primaryKey(),
    quizId: integer("quiz_id")
      .notNull()
      .references(() => quizzes.id),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    answers: jsonb("answers").$type<SubmitQuizAttemptRequest["answers"]>().notNull(),
    scorePercent: doublePrecision("score_percent").notNull(),
    passed: boolean("passed").notNull(),
    coinsEarned: integer("coins_earned").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    totalQuestions: integer("total_questions").notNull().default(0),
    pointsEarned: integer("points_earned").notNull().default(0),
    newBadgeIds: jsonb("new_badge_ids").$type<number[]>().notNull().default([]),
    idempotencyKey: text("idempotency_key"),
    requestHash: text("request_hash"),
    durationSec: integer("duration_sec").notNull(),
    ...timestamps(),
  },
  (table) => [
    index("quiz_attempts_quiz_id_idx").on(table.quizId),
    index("quiz_attempts_kid_id_idx").on(table.kidId),
    uniqueIndex("quiz_attempts_kid_key_unique").on(table.kidId, table.idempotencyKey),
    check("quiz_attempts_score_range", sql`${table.scorePercent} BETWEEN 0 AND 100`),
    check("quiz_attempts_coins_nonnegative", sql`${table.coinsEarned} >= 0`),
    check("quiz_attempts_duration_nonnegative", sql`${table.durationSec} >= 0`),
  ],
);

export const coinSettings = pgTable(
  "coin_settings",
  {
    id: serial("id").primaryKey(),
    action: text("action").notNull().unique(),
    amount: integer("amount").notNull(),
    description: text("description").notNull(),
    ...timestamps(),
  },
  (table) => [check("coin_settings_amount_nonnegative", sql`${table.amount} >= 0`)],
);

export const coinTransactions = pgTable(
  "coin_transactions",
  {
    id: serial("id").primaryKey(),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    action: coinAction("action").notNull(),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    refType: text("ref_type"),
    refId: integer("ref_id"),
    ...timestamps(),
  },
  (table) => [
    index("coin_transactions_kid_created_idx").on(table.kidId, table.createdAt),
    uniqueIndex("coin_transactions_reward_unique").on(
      table.kidId,
      table.reason,
      table.refType,
      table.refId,
    ),
    check("coin_transactions_amount_positive", sql`${table.amount} > 0`),
  ],
);

/** Durable idempotency even for zero-coin rewards and retries after settings change. */
export const rewardGrants = pgTable(
  "reward_grants",
  {
    id: serial("id").primaryKey(),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    refType: text("ref_type").notNull(),
    refId: integer("ref_id").notNull(),
    coinsEarned: integer("coins_earned").notNull(),
    newBadgeIds: jsonb("new_badge_ids").$type<number[]>().notNull().default([]),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("reward_grants_ref_unique").on(
      table.kidId,
      table.reason,
      table.refType,
      table.refId,
    ),
    check("reward_grants_coins_nonnegative", sql`${table.coinsEarned} >= 0`),
  ],
);

export const badges = pgTable(
  "badges",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    iconKey: text("icon_key").notNull(),
    metric: text("metric").notNull(),
    targetValue: integer("target_value").notNull(),
    ...timestamps(),
  },
  (table) => [check("badges_target_positive", sql`${table.targetValue} > 0`)],
);

export const badgeAwards = pgTable(
  "badge_awards",
  {
    id: serial("id").primaryKey(),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    badgeId: integer("badge_id")
      .notNull()
      .references(() => badges.id, { onDelete: "cascade" }),
    earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("badge_awards_kid_badge_unique").on(table.kidId, table.badgeId),
    index("badge_awards_badge_id_idx").on(table.badgeId),
  ],
);

export const streaks = pgTable(
  "streaks",
  {
    id: serial("id").primaryKey(),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    currentDays: integer("current_days").notNull().default(0),
    lastReadDate: date("last_read_date", { mode: "string" }),
    bestDays: integer("best_days").notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("streaks_kid_id_unique").on(table.kidId),
    check(
      "streaks_days_valid",
      sql`${table.currentDays} >= 0 AND ${table.bestDays} >= ${table.currentDays}`,
    ),
  ],
);

export const readingLogs = pgTable(
  "reading_logs",
  {
    id: serial("id").primaryKey(),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id),
    mode: kidReadMode("mode").notNull(),
    source: readingSource("source").notNull(),
    pagesRead: integer("pages_read").notNull().default(0),
    secondsSpent: integer("seconds_spent").notNull().default(0),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    completed: boolean("completed").notNull().default(false),
    classId: integer("class_id").references(() => classes.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [
    index("reading_logs_kid_started_at_idx").on(table.kidId, table.startedAt),
    index("reading_logs_book_id_idx").on(table.bookId),
    index("reading_logs_class_id_idx").on(table.classId),
    check("reading_logs_pages_nonnegative", sql`${table.pagesRead} >= 0`),
    check("reading_logs_seconds_nonnegative", sql`${table.secondsSpent} >= 0`),
    check(
      "reading_logs_completed_finished_at",
      sql`NOT ${table.completed} OR ${table.finishedAt} IS NOT NULL`,
    ),
  ],
);

/** Internal delivery ledger: business transactions commit queue intent before BullMQ delivery. */
export const jobOutbox = pgTable(
  "job_outbox",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    topic: text("topic").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    ...timestamps(),
  },
  (table) => [
    index("job_outbox_delivery_idx").on(table.deliveredAt, table.createdAt),
    check("job_outbox_attempts_nonnegative", sql`${table.attempts} >= 0`),
  ],
);

export type BookRecord = typeof books.$inferSelect;
export type KidRecord = typeof kids.$inferSelect;
export type ReadingLogRecord = typeof readingLogs.$inferSelect;

export const oauthIdentities = pgTable(
  "oauth_identities",
  {
    id: serial("id").primaryKey(),
    provider: oauthProvider("provider").notNull(),
    subject: text("subject").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("oauth_identities_provider_subject_unique").on(t.provider, t.subject),
    index("oauth_identities_user_idx").on(t.userId),
  ],
);

export const parentProfiles = pgTable("parent_profiles", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  ...timestamps(),
});

export const deputyProfiles = pgTable(
  "deputy_profiles",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    schoolId: integer("school_id")
      .notNull()
      .references(() => schools.id),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [index("deputy_profiles_school_idx").on(t.schoolId)],
);

export const reportExports = pgTable(
  "report_exports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    request: jsonb("request").$type<ReportRequest>().notNull(),
    scopeClassIds: jsonb("scope_class_ids").$type<number[]>().notNull().default([]),
    status: asyncJobStatus("status").notNull().default("queued"),
    resultKey: text("result_key"),
    errorCode: text("error_code"),
    ...timestamps(),
  },
  (t) => [
    index("report_exports_owner_idx").on(t.ownerId),
    index("report_exports_status_idx").on(t.status),
  ],
);

export const ttsJobs = pgTable(
  "tts_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id),
    language: userLocale("language").notNull(),
    status: asyncJobStatus("status").notNull().default("queued"),
    inputHash: text("input_hash").notNull(),
    resultKeys: jsonb("result_keys").$type<string[]>().notNull().default([]),
    error: text("error"),
    ...timestamps(),
  },
  (t) => [
    index("tts_jobs_book_idx").on(t.bookId),
    index("tts_jobs_actor_idx").on(t.actorId),
    index("tts_jobs_status_idx").on(t.status),
  ],
);

export const plans = pgTable(
  "plans",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    tier: subscriptionTier("tier").notNull(),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    currency: currency("currency").notNull(),
    durationDays: integer("duration_days").notNull(),
    features: jsonb("features").$type<string[]>().notNull(),
    status: activeStatus("status").notNull().default("active"),
    ...timestamps(),
  },
  (t) => [
    check("plans_price_positive", sql`${t.price} > 0`),
    check("plans_duration_positive", sql`${t.durationDays} > 0`),
    check("plans_paid_tier", sql`${t.tier} <> 'free'`),
  ],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: serial("id").primaryKey(),
    subscriberType: text("subscriber_type").$type<"parent" | "school">().notNull(),
    subscriberId: text("subscriber_id").notNull(),
    planId: integer("plan_id")
      .notNull()
      .references(() => plans.id),
    status: subscriptionStatus("status").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    autoRenew: boolean("auto_renew").notNull().default(false),
    source: paymentProvider("source").notNull(),
    seatsUsed: integer("seats_used"),
    seatsMax: integer("seats_max"),
    ...timestamps(),
  },
  (t) => [
    index("subscriptions_subscriber_idx").on(t.subscriberType, t.subscriberId),
    index("subscriptions_plan_idx").on(t.planId),
    check("subscriptions_subscriber_type", sql`${t.subscriberType} IN ('parent','school')`),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    subscriptionId: integer("subscription_id")
      .notNull()
      .references(() => subscriptions.id),
    provider: paymentProvider("provider").notNull(),
    providerRef: text("provider_ref").notNull().unique(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    currency: currency("currency").notNull(),
    status: text("status").notNull(),
    raw: jsonb("raw").$type<Record<string, unknown>>().notNull(),
    ...timestamps(),
  },
  (t) => [
    index("payments_subscription_idx").on(t.subscriptionId),
    check("payments_amount_nonnegative", sql`${t.amount} >= 0`),
  ],
);

export const coupons = pgTable(
  "coupons",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    planId: integer("plan_id")
      .notNull()
      .references(() => plans.id),
    discountPercent: integer("discount_percent").notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    maxRedemptions: integer("max_redemptions").notNull(),
    redemptions: integer("redemptions").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    index("coupons_plan_idx").on(t.planId),
    check("coupons_discount_valid", sql`${t.discountPercent} BETWEEN 0 AND 100`),
    check(
      "coupons_redemptions_valid",
      sql`${t.redemptions} >= 0 AND ${t.maxRedemptions} > 0 AND ${t.redemptions} <= ${t.maxRedemptions}`,
    ),
  ],
);

export const checkoutIntents = pgTable(
  "checkout_intents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    subscriberType: text("subscriber_type").$type<"parent" | "school">().notNull(),
    subscriberId: text("subscriber_id").notNull(),
    planId: integer("plan_id")
      .notNull()
      .references(() => plans.id),
    successUrl: text("success_url").notNull(),
    cancelUrl: text("cancel_url").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    status: text("status").$type<"pending" | "completed">().notNull().default("pending"),
    subscriptionId: integer("subscription_id").references(() => subscriptions.id),
    ...timestamps(),
  },
  (t) => [
    index("checkout_intents_user_idx").on(t.userId),
    index("checkout_intents_plan_idx").on(t.planId),
    index("checkout_intents_subscription_idx").on(t.subscriptionId),
  ],
);

export const paymentWebhookEvents = pgTable(
  "payment_webhook_events",
  {
    id: serial("id").primaryKey(),
    provider: paymentProvider("provider").notNull(),
    eventId: text("event_id").notNull(),
    requestHash: text("request_hash").notNull(),
    intentId: uuid("intent_id")
      .notNull()
      .references(() => checkoutIntents.id),
    subscriptionId: integer("subscription_id").references(() => subscriptions.id),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("payment_webhooks_provider_event_unique").on(t.provider, t.eventId),
    index("payment_webhooks_intent_idx").on(t.intentId),
    index("payment_webhooks_subscription_idx").on(t.subscriptionId),
  ],
);

export const couponRedemptions = pgTable(
  "coupon_redemptions",
  {
    id: serial("id").primaryKey(),
    couponId: integer("coupon_id")
      .notNull()
      .references(() => coupons.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    subscriberType: text("subscriber_type").$type<"parent" | "school">().notNull(),
    subscriberId: text("subscriber_id").notNull(),
    subscriptionId: integer("subscription_id")
      .notNull()
      .references(() => subscriptions.id),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("coupon_redemptions_scope_unique").on(t.couponId, t.subscriberType, t.subscriberId),
    index("coupon_redemptions_user_idx").on(t.userId),
    index("coupon_redemptions_subscription_idx").on(t.subscriptionId),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id),
    classId: integer("class_id").references(() => classes.id, { onDelete: "set null" }),
    assignedBy: uuid("assigned_by")
      .notNull()
      .references(() => users.id),
    quizRequired: boolean("quiz_required").notNull().default(false),
    dueDate: timestamp("due_date", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    index("assignments_book_idx").on(t.bookId),
    index("assignments_class_idx").on(t.classId),
    index("assignments_assigned_by_idx").on(t.assignedBy),
    check("assignments_due_date_finite", sql`${t.dueDate} IS NULL OR isfinite(${t.dueDate})`),
  ],
);

export const assignmentKids = pgTable(
  "assignment_kids",
  {
    id: serial("id").primaryKey(),
    assignmentId: integer("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    kidId: integer("kid_id")
      .notNull()
      .references(() => kids.id, { onDelete: "cascade" }),
    status: assignmentStatus("status").notNull().default("assigned"),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    quizAttemptId: integer("quiz_attempt_id").references(() => quizAttempts.id, {
      onDelete: "set null",
    }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("assignment_kids_assignment_kid_unique").on(t.assignmentId, t.kidId),
    index("assignment_kids_kid_idx").on(t.kidId),
    index("assignment_kids_quiz_attempt_idx").on(t.quizAttemptId),
    check(
      "assignment_kids_finished_at_finite",
      sql`${t.finishedAt} IS NULL OR isfinite(${t.finishedAt})`,
    ),
  ],
);
