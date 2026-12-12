ALTER TABLE "freshness_walks" ADD COLUMN "photo_status" text;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_captured_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_captured_by_staff_id" text;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_capture_session" text;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_capture_method" text;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_captured_in_session" boolean;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_verified_by" text;--> statement-breakpoint
ALTER TABLE "freshness_walks" ADD COLUMN "photo_rejection_reason" text;--> statement-breakpoint
UPDATE "freshness_walks" SET "photo_status" = 'verified' WHERE "photo_url" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "freshness_walks_photo_status_idx" ON "freshness_walks" USING btree ("photo_status");