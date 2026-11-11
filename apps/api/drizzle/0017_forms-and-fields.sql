-- The skeleton "forms" table held placeholder rows (name only) with no event, which
-- cannot satisfy the NOT NULL columns below; no real form exists before this migration.
DELETE FROM "forms";--> statement-breakpoint
CREATE TABLE "form_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"key" text NOT NULL,
	"type" text NOT NULL,
	"label" text NOT NULL,
	"help_text" text,
	"required" boolean DEFAULT false NOT NULL,
	"options" jsonb,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "event_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "workflow_id" uuid;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "purpose" text NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "slug" text NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "status" text DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "webhook_id" text;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "webhook_secret_enc" text;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "form_fields_form_id_key_unique" ON "form_fields" USING btree ("form_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "form_fields_form_id_position_unique" ON "form_fields" USING btree ("form_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "forms_slug_unique" ON "forms" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "forms_event_id_idx" ON "forms" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "forms_workflow_id_idx" ON "forms" USING btree ("workflow_id");