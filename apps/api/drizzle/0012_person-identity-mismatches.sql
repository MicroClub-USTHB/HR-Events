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
CREATE UNIQUE INDEX "person_identity_mismatches_unresolved_pair_unique" ON "person_identity_mismatches" USING btree ("kept_person_id","other_person_id") WHERE "person_identity_mismatches"."resolved_at" is null;--> statement-breakpoint
-- FKs to persons live in custom SQL: a table file cannot import another table's symbol (see 0011).
ALTER TABLE "person_identity_mismatches" ADD CONSTRAINT "person_identity_mismatches_kept_person_id_persons_id_fk" FOREIGN KEY ("kept_person_id") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
ALTER TABLE "person_identity_mismatches" ADD CONSTRAINT "person_identity_mismatches_other_person_id_persons_id_fk" FOREIGN KEY ("other_person_id") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
CREATE INDEX "person_identity_mismatches_event_id_index" ON "person_identity_mismatches" USING btree ("event_id");
