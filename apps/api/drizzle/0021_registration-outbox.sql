CREATE TABLE "registration_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"payload" jsonb NOT NULL,
	"idempotency_key" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_until" timestamp with time zone,
	"last_error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "webhook_gone_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "registration_outbox_idempotency_key_unique" ON "registration_outbox" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "registration_outbox_form_id_idx" ON "registration_outbox" USING btree ("form_id");--> statement-breakpoint
CREATE INDEX "registration_outbox_worker_idx" ON "registration_outbox" USING btree ("status","next_attempt_at");