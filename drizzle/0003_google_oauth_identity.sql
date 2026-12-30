CREATE TABLE "google_oauth_identities" (
	"subject" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "google_oauth_identities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "google_oauth_identities" ADD CONSTRAINT "google_oauth_identities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "google_oauth_identities_user_key" ON "google_oauth_identities" USING btree ("user_id");