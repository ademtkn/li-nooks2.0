CREATE TYPE "public"."assignment_status" AS ENUM('assigned', 'in_progress', 'completed', 'overdue');--> statement-breakpoint
CREATE TABLE "assignment_kids" (
	"id" serial PRIMARY KEY NOT NULL,
	"assignment_id" integer NOT NULL,
	"kid_id" integer NOT NULL,
	"status" "assignment_status" DEFAULT 'assigned' NOT NULL,
	"finished_at" timestamp with time zone,
	"quiz_attempt_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_kids_finished_at_finite" CHECK ("assignment_kids"."finished_at" IS NULL OR isfinite("assignment_kids"."finished_at"))
);
--> statement-breakpoint
CREATE TABLE "assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"book_id" integer NOT NULL,
	"class_id" integer,
	"assigned_by" uuid NOT NULL,
	"quiz_required" boolean DEFAULT false NOT NULL,
	"due_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignments_due_date_finite" CHECK ("assignments"."due_date" IS NULL OR isfinite("assignments"."due_date"))
);
--> statement-breakpoint
ALTER TABLE "assignment_kids" ADD CONSTRAINT "assignment_kids_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignment_kids" ADD CONSTRAINT "assignment_kids_kid_id_kids_id_fk" FOREIGN KEY ("kid_id") REFERENCES "public"."kids"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignment_kids" ADD CONSTRAINT "assignment_kids_quiz_attempt_id_quiz_attempts_id_fk" FOREIGN KEY ("quiz_attempt_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "assignment_kids_assignment_kid_unique" ON "assignment_kids" USING btree ("assignment_id","kid_id");--> statement-breakpoint
CREATE INDEX "assignment_kids_kid_idx" ON "assignment_kids" USING btree ("kid_id");--> statement-breakpoint
CREATE INDEX "assignment_kids_quiz_attempt_idx" ON "assignment_kids" USING btree ("quiz_attempt_id");--> statement-breakpoint
CREATE INDEX "assignments_book_idx" ON "assignments" USING btree ("book_id");--> statement-breakpoint
CREATE INDEX "assignments_class_idx" ON "assignments" USING btree ("class_id");--> statement-breakpoint
CREATE INDEX "assignments_assigned_by_idx" ON "assignments" USING btree ("assigned_by");