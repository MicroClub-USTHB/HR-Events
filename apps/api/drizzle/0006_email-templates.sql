CREATE TABLE "email_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid,
	"person_type_id" uuid,
	"kind" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"updated_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_templates_scope_kind_unique" UNIQUE NULLS NOT DISTINCT("event_id","person_type_id","kind"),
	CONSTRAINT "email_templates_kind_check" CHECK ("email_templates"."kind" in ('accepted', 'waitlisted', 'rejected'))
);
--> statement-breakpoint
DROP TABLE "emails" CASCADE;