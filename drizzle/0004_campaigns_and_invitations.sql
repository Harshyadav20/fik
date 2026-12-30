CREATE TYPE "public"."invitation_purpose" AS ENUM('owner', 'ngo_manager');--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'blood_donation';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'community_cleanup';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'plastic_recycling';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'clothing_food_aid';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'plantation';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'water_harvesting';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'education_training';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'health_wellness';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'awareness';--> statement-breakpoint
ALTER TYPE "public"."ngo_programme_kind" ADD VALUE 'other';--> statement-breakpoint
ALTER TYPE "public"."ngo_status" ADD VALUE 'pending';--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"purpose" "invitation_purpose" NOT NULL,
	"email" text NOT NULL,
	"ngo_id" uuid,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by_id" uuid,
	"revoked_at" timestamp with time zone,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_email_lowercase" CHECK ("invitations"."email" = lower("invitations"."email")),
	CONSTRAINT "invitations_ngo_matches_purpose" CHECK (("invitations"."purpose" = 'ngo_manager') = ("invitations"."ngo_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "invitations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ngos" ADD COLUMN "approved_by_id" uuid;--> statement-breakpoint
ALTER TABLE "ngos" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_ngo_id_ngos_id_fk" FOREIGN KEY ("ngo_id") REFERENCES "public"."ngos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_accepted_by_id_users_id_fk" FOREIGN KEY ("accepted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_token_key" ON "invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_open_ngo_key" ON "invitations" USING btree ("ngo_id","email") WHERE "invitations"."accepted_at" is null and "invitations"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "invitations_email_idx" ON "invitations" USING btree ("email");--> statement-breakpoint
ALTER TABLE "ngos" ADD CONSTRAINT "ngos_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;