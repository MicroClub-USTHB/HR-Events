CREATE INDEX "submissions_form_id_idx" ON "submissions" USING btree ("form_id");--> statement-breakpoint
CREATE INDEX "submissions_form_id_is_current_idx" ON "submissions" USING btree ("form_id","is_current");--> statement-breakpoint
CREATE INDEX "submissions_event_person_id_idx" ON "submissions" USING btree ("event_person_id");--> statement-breakpoint
CREATE INDEX "submissions_submitter_email_idx" ON "submissions" USING btree ("submitter_email");--> statement-breakpoint
CREATE INDEX "submissions_submitter_discord_id_idx" ON "submissions" USING btree ("submitter_discord_id");--> statement-breakpoint
CREATE INDEX "submissions_received_at_idx" ON "submissions" USING btree ("received_at");