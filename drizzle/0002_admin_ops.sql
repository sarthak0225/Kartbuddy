ALTER TABLE `orgs` ADD `plan` text DEFAULT 'pilot' NOT NULL;
--> statement-breakpoint
ALTER TABLE `orgs` ADD `subscription_status` text DEFAULT 'trial' NOT NULL;
--> statement-breakpoint
ALTER TABLE `orgs` ADD `contact_name` text;
--> statement-breakpoint
ALTER TABLE `orgs` ADD `contact_email` text;
--> statement-breakpoint
ALTER TABLE `orgs` ADD `contact_phone` text;
--> statement-breakpoint
ALTER TABLE `orgs` ADD `seats_limit` integer DEFAULT 10 NOT NULL;
--> statement-breakpoint
ALTER TABLE `orgs` ADD `notes` text;
--> statement-breakpoint
ALTER TABLE `stores` ADD `pickup_slot_capacity` integer DEFAULT 6 NOT NULL;
--> statement-breakpoint
ALTER TABLE `stores` ADD `suspended_reason` text;
--> statement-breakpoint
ALTER TABLE `products` ADD `barcode` text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `products_barcode_idx` ON `products` (`barcode`);
--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_status` text DEFAULT 'pending' NOT NULL;
--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_confirmed_at` integer;
--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_confirmed_by` text;
--> statement-breakpoint
ALTER TABLE `orders` ADD `picked_up_at` integer;
--> statement-breakpoint
ALTER TABLE `orders` ADD `picked_up_by` text;
--> statement-breakpoint
ALTER TABLE `orders` ADD `cancel_reason` text;
--> statement-breakpoint
ALTER TABLE `store_products` ADD `is_archived` integer DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `stock_audits` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`sample_size` integer DEFAULT 0 NOT NULL,
	`checked_count` integer DEFAULT 0 NOT NULL,
	`correct_count` integer DEFAULT 0 NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`completed_at` integer,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `stock_audits_store_idx` ON `stock_audits` (`store_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `stock_audit_items` (
	`id` text PRIMARY KEY NOT NULL,
	`audit_id` text NOT NULL,
	`store_product_id` text NOT NULL,
	`expected_state` text NOT NULL,
	`observed_state` text,
	`is_correct` integer,
	`note` text,
	`checked_by` text,
	`checked_at` integer,
	FOREIGN KEY (`audit_id`) REFERENCES `stock_audits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_product_id`) REFERENCES `store_products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `stock_audit_items_audit_idx` ON `stock_audit_items` (`audit_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `support_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`org_id` text NOT NULL,
	`store_id` text,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`priority` text DEFAULT 'normal' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`org_id`) REFERENCES `orgs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `support_requests_org_idx` ON `support_requests` (`org_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `support_requests_status_idx` ON `support_requests` (`status`);
