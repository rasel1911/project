CREATE TABLE "site_activity_daily" (
	"user_id" uuid NOT NULL,
	"activity_date" date NOT NULL,
	"active_seconds" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "site_activity_daily_user_id_activity_date_pk" PRIMARY KEY("user_id","activity_date")
);
--> statement-breakpoint
ALTER TABLE "site_activity_daily" ADD CONSTRAINT "site_activity_daily_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;