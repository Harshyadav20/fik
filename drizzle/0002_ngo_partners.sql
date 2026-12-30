CREATE TYPE "public"."ngo_programme_kind" AS ENUM('competition', 'donation_drive');--> statement-breakpoint
CREATE TYPE "public"."ngo_programme_status" AS ENUM('draft', 'published', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."ngo_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TABLE "ngo_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"programme_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"recipient_name" text NOT NULL,
	"event_title" text NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"status" "certificate_status" DEFAULT 'pending' NOT NULL,
	"requested_by_id" uuid,
	"approved_by_id" uuid,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ngo_certificates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ngo_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ngo_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ngo_memberships" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ngo_programme_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"programme_id" uuid NOT NULL,
	"text" text NOT NULL,
	"photo_url" text,
	"storage_key" text,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ngo_programme_updates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ngo_programmes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ngo_id" uuid NOT NULL,
	"kind" "ngo_programme_kind" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"venue" text NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"map_url" text,
	"accepts" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" "ngo_programme_status" DEFAULT 'draft' NOT NULL,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ngo_programmes_date_order" CHECK ("ngo_programmes"."ends_at" > "ngo_programmes"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "ngo_programmes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ngos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"summary" text NOT NULL,
	"city" text NOT NULL,
	"website" text,
	"status" "ngo_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ngos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ngo_certificates" ADD CONSTRAINT "ngo_certificates_programme_id_ngo_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."ngo_programmes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_certificates" ADD CONSTRAINT "ngo_certificates_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_certificates" ADD CONSTRAINT "ngo_certificates_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_certificates" ADD CONSTRAINT "ngo_certificates_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_memberships" ADD CONSTRAINT "ngo_memberships_ngo_id_ngos_id_fk" FOREIGN KEY ("ngo_id") REFERENCES "public"."ngos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_memberships" ADD CONSTRAINT "ngo_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_programme_updates" ADD CONSTRAINT "ngo_programme_updates_programme_id_ngo_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."ngo_programmes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_programme_updates" ADD CONSTRAINT "ngo_programme_updates_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_programmes" ADD CONSTRAINT "ngo_programmes_ngo_id_ngos_id_fk" FOREIGN KEY ("ngo_id") REFERENCES "public"."ngos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ngo_programmes" ADD CONSTRAINT "ngo_programmes_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ngo_certificates_number_key" ON "ngo_certificates" USING btree ("number");--> statement-breakpoint
CREATE UNIQUE INDEX "ngo_certificates_programme_user_key" ON "ngo_certificates" USING btree ("programme_id","user_id");--> statement-breakpoint
CREATE INDEX "ngo_certificates_user_idx" ON "ngo_certificates" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ngo_memberships_ngo_user_key" ON "ngo_memberships" USING btree ("ngo_id","user_id");--> statement-breakpoint
CREATE INDEX "ngo_memberships_user_idx" ON "ngo_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ngo_updates_programme_time_idx" ON "ngo_programme_updates" USING btree ("programme_id","created_at");--> statement-breakpoint
CREATE INDEX "ngo_programmes_ngo_idx" ON "ngo_programmes" USING btree ("ngo_id");--> statement-breakpoint
CREATE INDEX "ngo_programmes_public_idx" ON "ngo_programmes" USING btree ("kind","status","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "ngos_slug_key" ON "ngos" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "ngos_status_idx" ON "ngos" USING btree ("status");