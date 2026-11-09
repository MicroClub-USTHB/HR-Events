CREATE TABLE "workflow_stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workflow_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stage_transitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_person_id" uuid NOT NULL,
	"from_stage_id" uuid,
	"to_stage_id" uuid NOT NULL,
	"actor" text NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workflows" ADD COLUMN "event_id" uuid;--> statement-breakpoint
ALTER TABLE "workflows" ADD COLUMN "person_type_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "workflows" ADD COLUMN "is_default" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "workflow_stages_workflow_id_position_unique" ON "workflow_stages" USING btree ("workflow_id","position");--> statement-breakpoint
CREATE INDEX "stage_transitions_event_person_id_idx" ON "stage_transitions" USING btree ("event_person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workflows_event_id_name_unique" ON "workflows" USING btree ("event_id","name") WHERE event_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "workflows_default_name_unique" ON "workflows" USING btree ("name") WHERE event_id IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "workflows_default_person_type_unique" ON "workflows" USING btree ("person_type_id") WHERE event_id IS NULL AND is_default = true;