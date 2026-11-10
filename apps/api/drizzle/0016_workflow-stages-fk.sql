-- FKs inside the workflow module live in custom SQL: a table file cannot import another
-- table's symbol across files (drizzle-kit loads a table file alone).
ALTER TABLE "workflow_stages" ADD CONSTRAINT "workflow_stages_workflow_id_workflows_id_fk" FOREIGN KEY ("workflow_id") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE NO ACTION;--> statement-breakpoint
CREATE INDEX "workflow_stages_workflow_id_index" ON "workflow_stages" USING btree ("workflow_id");
