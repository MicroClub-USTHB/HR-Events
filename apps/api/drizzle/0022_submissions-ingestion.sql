DROP TABLE "submissions" CASCADE;
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"mcid_submission_id" text NOT NULL,
	"client_ref" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"ingested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitter_email" text,
	"submitter_discord_id" text,
	"event_person_id" uuid,
	"is_current" boolean DEFAULT true NOT NULL,
	"unlinked_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submissions_mcid_submission_id_unique" UNIQUE("mcid_submission_id"),
	CONSTRAINT "submissions_client_ref_unique" UNIQUE("client_ref")
);
--> statement-breakpoint
CREATE TABLE "answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"field_key" text NOT NULL,
	"value" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "answers_submission_id_idx" ON "answers" USING btree ("submission_id");
--> statement-breakpoint
CREATE TABLE "ingest_cursors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"cursor" text NOT NULL,
	"last_pulled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ingest_cursors_form_id_unique" UNIQUE("form_id")
);
