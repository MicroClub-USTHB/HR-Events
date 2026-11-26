-- The FK and its index live in custom SQL: table files cannot import another
-- table's symbol (drizzle-kit loads a table file alone), and the generator has
-- no way to emit a cross-file reference.
ALTER TABLE "events" ADD CONSTRAINT "events_phase_id_event_phases_id_fk" FOREIGN KEY ("phase_id") REFERENCES "event_phases"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;--> statement-breakpoint
CREATE INDEX "events_phase_id_index" ON "events" USING btree ("phase_id");
