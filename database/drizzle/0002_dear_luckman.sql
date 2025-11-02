CREATE TABLE "email_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"email_address" text NOT NULL,
	"display_name" text,
	"provider" text DEFAULT 'gmail',
	"access_token_encrypted" text,
	"refresh_token_encrypted" text,
	"token_expires_at" timestamp,
	"last_history_id" text,
	"last_full_sync_at" timestamp,
	"last_incremental_sync_at" timestamp,
	"sync_status" text DEFAULT 'pending',
	"sync_error_message" text,
	"total_threads" integer DEFAULT 0,
	"total_messages" integer DEFAULT 0,
	"storage_used_mb" real DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_active_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_content" (
	"id" serial PRIMARY KEY NOT NULL,
	"message_id" integer NOT NULL,
	"html_content" text,
	"text_content" text,
	"raw_headers" jsonb,
	"content_size" integer,
	"content_hash" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"thread_id" integer NOT NULL,
	"gmail_message_id" text NOT NULL,
	"gmail_thread_id" text NOT NULL,
	"subject" text,
	"snippet" text,
	"sender_email" text,
	"sender_name" text,
	"to_recipients" jsonb,
	"cc_recipients" jsonb,
	"bcc_recipients" jsonb,
	"all_recipients" jsonb,
	"date_sent" timestamp,
	"date_received" timestamp DEFAULT now(),
	"internal_date" text,
	"body_preview" text,
	"body_word_count" integer,
	"has_attachments" boolean DEFAULT false,
	"attachment_count" integer DEFAULT 0,
	"attachment_info" jsonb,
	"total_attachment_size" integer DEFAULT 0,
	"gmail_labels" jsonb,
	"is_unread" boolean DEFAULT false,
	"is_important" boolean DEFAULT false,
	"is_starred" boolean DEFAULT false,
	"extracted_entities" jsonb,
	"extracted_topics" jsonb,
	"sentiment_score" real,
	"language_detected" varchar(10),
	"message_size" integer,
	"processing_status" text DEFAULT 'pending',
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_threads" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"gmail_thread_id" text NOT NULL,
	"subject" text,
	"clean_subject" text,
	"snippet" text,
	"message_count" integer DEFAULT 1,
	"unread_count" integer DEFAULT 0,
	"has_attachments" boolean DEFAULT false,
	"is_important" boolean DEFAULT false,
	"first_message_date" timestamp,
	"last_message_date" timestamp,
	"last_message_internal_date" text,
	"participant_emails" jsonb,
	"participant_names" jsonb,
	"participant_count" integer DEFAULT 1,
	"latest_sender_email" text,
	"latest_sender_name" text,
	"gmail_labels" jsonb,
	"custom_labels" jsonb,
	"extracted_topics" jsonb,
	"extracted_entities" jsonb,
	"sentiment_score" real,
	"priority_score" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_jobs" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"job_type" text,
	"status" text DEFAULT 'pending',
	"priority" integer DEFAULT 5,
	"total_items" integer DEFAULT 0,
	"processed_items" integer DEFAULT 0,
	"failed_items" integer DEFAULT 0,
	"started_at" timestamp,
	"completed_at" timestamp,
	"estimated_completion_at" timestamp,
	"error_message" text,
	"retry_count" integer DEFAULT 0,
	"max_retries" integer DEFAULT 3,
	"job_data" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_content" ADD CONSTRAINT "email_content_message_id_email_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."email_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_messages" ADD CONSTRAINT "email_messages_account_id_email_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."email_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_messages" ADD CONSTRAINT "email_messages_thread_id_email_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."email_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_threads" ADD CONSTRAINT "email_threads_account_id_email_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."email_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sync_jobs" ADD CONSTRAINT "sync_jobs_account_id_email_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."email_accounts"("id") ON DELETE cascade ON UPDATE no action;