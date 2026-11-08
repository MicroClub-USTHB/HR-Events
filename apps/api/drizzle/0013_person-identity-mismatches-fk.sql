-- FKs to persons live in custom SQL: a table file cannot import another table's symbol (see 0011).
-- event_id references another module and stays a plain uuid, no database FK.
ALTER TABLE "person_identity_mismatches" ADD CONSTRAINT "person_identity_mismatches_kept_person_id_persons_id_fk" FOREIGN KEY ("kept_person_id") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
ALTER TABLE "person_identity_mismatches" ADD CONSTRAINT "person_identity_mismatches_other_person_id_persons_id_fk" FOREIGN KEY ("other_person_id") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
CREATE INDEX "person_identity_mismatches_event_id_index" ON "person_identity_mismatches" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "person_identity_mismatches_other_person_id_index" ON "person_identity_mismatches" USING btree ("other_person_id");
