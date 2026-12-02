CREATE TYPE "public"."garment_category" AS ENUM('top', 'bottom', 'dress', 'shoes');--> statement-breakpoint
CREATE TYPE "public"."garment_status" AS ENUM('processing', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."looked_real" AS ENUM('yes', 'somewhat', 'no');--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"garment_id" uuid,
	"rating" integer NOT NULL,
	"looked_real" "looked_real" NOT NULL,
	"comment" text,
	"device_type" text NOT NULL,
	"avg_fps" integer
);
--> statement-breakpoint
ALTER TABLE "feedback" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "garments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" "garment_category" NOT NULL,
	"layer" integer NOT NULL,
	"original_url" text,
	"image_url" text,
	"parts_url" text,
	"width" integer,
	"height" integer,
	"points" jsonb,
	"status" "garment_status" DEFAULT 'processing' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "garments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_garment_id_garments_id_fk" FOREIGN KEY ("garment_id") REFERENCES "public"."garments"("id") ON DELETE set null ON UPDATE no action;