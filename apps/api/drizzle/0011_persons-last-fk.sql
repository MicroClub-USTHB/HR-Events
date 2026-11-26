-- FKs inside the person module live in custom SQL: table files cannot import
-- another table's symbol (drizzle-kit loads a table file alone), and the
-- generator has no way to emit a cross-file reference. Columns referencing
-- other modules (event_id, workflow_id, stage_id, team_id,
-- source_submission_id) stay plain uuid, no database FK.
ALTER TABLE "event_persons" ADD CONSTRAINT "event_persons_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
ALTER TABLE "event_persons" ADD CONSTRAINT "event_persons_type_id_person_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "person_types"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
CREATE INDEX "event_persons_event_id_index" ON "event_persons" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_persons_type_id_index" ON "event_persons" USING btree ("type_id");--> statement-breakpoint
CREATE INDEX "event_persons_team_id_index" ON "event_persons" USING btree ("team_id");
