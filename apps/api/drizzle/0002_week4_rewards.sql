CREATE TYPE "public"."coin_action" AS ENUM('earn', 'spend');--> statement-breakpoint
CREATE TABLE "coin_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"amount" integer NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "coin_settings_action_unique" UNIQUE("action"),
	CONSTRAINT "coin_settings_amount_nonnegative" CHECK ("coin_settings"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "coin_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"kid_id" integer NOT NULL,
	"action" "coin_action" NOT NULL,
	"amount" integer NOT NULL,
	"reason" text NOT NULL,
	"ref_type" text,
	"ref_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "coin_transactions_amount_positive" CHECK ("coin_transactions"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "reward_grants" (
	"id" serial PRIMARY KEY NOT NULL,
	"kid_id" integer NOT NULL,
	"reason" text NOT NULL,
	"ref_type" text NOT NULL,
	"ref_id" integer NOT NULL,
	"coins_earned" integer NOT NULL,
	"new_badge_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_grants_coins_nonnegative" CHECK ("reward_grants"."coins_earned" >= 0)
);
--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "correct_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "total_questions" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "points_earned" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "new_badge_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "request_hash" text;--> statement-breakpoint
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_kid_id_kids_id_fk" FOREIGN KEY ("kid_id") REFERENCES "public"."kids"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_grants" ADD CONSTRAINT "reward_grants_kid_id_kids_id_fk" FOREIGN KEY ("kid_id") REFERENCES "public"."kids"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "coin_transactions_kid_created_idx" ON "coin_transactions" USING btree ("kid_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "coin_transactions_reward_unique" ON "coin_transactions" USING btree ("kid_id","reason","ref_type","ref_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reward_grants_ref_unique" ON "reward_grants" USING btree ("kid_id","reason","ref_type","ref_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_attempts_kid_key_unique" ON "quiz_attempts" USING btree ("kid_id","idempotency_key");