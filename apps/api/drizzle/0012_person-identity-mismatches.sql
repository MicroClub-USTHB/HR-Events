CREATE TABLE "person_identity_mismatches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kept_person_id" uuid NOT NULL,
	"other_person_id" uuid NOT NULL,
	"event_id" uuid,
	"source" text,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolved_by" text
);
--> statement-breakpoint
CREATE UNIQUE INDEX "person_identity_mismatches_unresolved_pair_unique" ON "person_identity_mismatches" USING btree ("kept_person_id","other_person_id") WHERE "person_identity_mismatches"."resolved_at" is null;