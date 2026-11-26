-- FKs inside the form module live in custom SQL: a table file cannot import another
-- table's symbol across files (drizzle-kit loads a table file alone).
ALTER TABLE "form_fields" ADD CONSTRAINT "form_fields_form_id_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE NO ACTION;--> statement-breakpoint
CREATE INDEX "form_fields_form_id_index" ON "form_fields" USING btree ("form_id");
