CREATE TABLE "review_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"event_person_id" uuid NOT NULL,
	"submission_id" uuid,
	"outcome" text NOT NULL,
	"reason" text,
	"source" text NOT NULL,
	"decided_by" text NOT NULL,
	"decided_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "review_decisions_event_id_idx" ON "review_decisions" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "review_decisions_event_person_id_idx" ON "review_decisions" USING btree ("event_person_id");