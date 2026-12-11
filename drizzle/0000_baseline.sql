CREATE TABLE IF NOT EXISTS `batches` (
	`id` text PRIMARY KEY NOT NULL,
	`store_product_id` text NOT NULL,
	`qty` integer DEFAULT 0 NOT NULL,
	`received_at` integer NOT NULL,
	`expiry_at` integer,
	`condition` text DEFAULT 'fresh' NOT NULL,
	`ripeness` text,
	`photo_url` text,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`store_product_id`) REFERENCES `store_products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `batches_item_idx` ON `batches` (`store_product_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`emoji` text NOT NULL,
	`tint` text DEFAULT 'green' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_fresh` integer DEFAULT false NOT NULL,
	`ttl_hours` integer DEFAULT 48 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `categories_slug_idx` ON `categories` (`slug`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `freshness_walks` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`category_id` text NOT NULL,
	`photo_url` text,
	`note` text,
	`checked_by` text DEFAULT 'Store team' NOT NULL,
	`checked_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `freshness_walks_category_idx` ON `freshness_walks` (`category_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `freshness_walks_store_idx` ON `freshness_walks` (`store_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `inventory_events` (
	`id` text PRIMARY KEY NOT NULL,
	`store_product_id` text NOT NULL,
	`old_state` text,
	`new_state` text NOT NULL,
	`old_qty` integer,
	`new_qty` integer,
	`source` text DEFAULT 'staff' NOT NULL,
	`note` text,
	`actor` text DEFAULT 'Staff' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`store_product_id`) REFERENCES `store_products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `inventory_events_item_idx` ON `inventory_events` (`store_product_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `order_events` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`status` text NOT NULL,
	`note` text,
	`actor` text DEFAULT 'Store team' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `order_events_order_idx` ON `order_events` (`order_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`store_product_id` text NOT NULL,
	`name` text NOT NULL,
	`unit_label` text NOT NULL,
	`emoji` text DEFAULT '🛒' NOT NULL,
	`quantity` integer NOT NULL,
	`unit_price_paise` integer NOT NULL,
	`line_total_paise` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_product_id`) REFERENCES `store_products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `order_items_order_idx` ON `order_items` (`order_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`public_id` text NOT NULL,
	`store_id` text NOT NULL,
	`customer_name` text NOT NULL,
	`customer_phone` text NOT NULL,
	`mode` text DEFAULT 'pickup' NOT NULL,
	`status` text DEFAULT 'placed' NOT NULL,
	`pickup_slot` text,
	`note` text,
	`subtotal_paise` integer DEFAULT 0 NOT NULL,
	`fee_paise` integer DEFAULT 0 NOT NULL,
	`total_paise` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `orders_public_id_idx` ON `orders` (`public_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `orders_store_idx` ON `orders` (`store_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `orgs` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `products` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`unit_label` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`emoji` text DEFAULT '🛒' NOT NULL,
	`image_url` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `products_slug_idx` ON `products` (`slug`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `products_category_idx` ON `products` (`category_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `staff` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text DEFAULT 'stock_associate' NOT NULL,
	`phone` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `staff_store_idx` ON `staff` (`store_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `store_products` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`product_id` text NOT NULL,
	`price_paise` integer NOT NULL,
	`mrp_paise` integer,
	`stock_state` text DEFAULT 'in' NOT NULL,
	`qty_estimate` integer DEFAULT 0 NOT NULL,
	`low_threshold` integer DEFAULT 3 NOT NULL,
	`aisle` text DEFAULT 'A1' NOT NULL,
	`shelf` text DEFAULT '1' NOT NULL,
	`last_verified_at` integer,
	`last_verified_by` text,
	`inventory_source` text DEFAULT 'manual' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `store_products_store_product_idx` ON `store_products` (`store_id`,`product_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `store_products_store_idx` ON `store_products` (`store_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `stores` (
	`id` text PRIMARY KEY NOT NULL,
	`org_id` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`address_line` text NOT NULL,
	`locality` text NOT NULL,
	`city` text NOT NULL,
	`pincode` text NOT NULL,
	`lat` real DEFAULT 12.9352 NOT NULL,
	`lng` real DEFAULT 77.6245 NOT NULL,
	`phone` text NOT NULL,
	`opens_at` text DEFAULT '08:00' NOT NULL,
	`closes_at` text DEFAULT '22:00' NOT NULL,
	`delivery_radius_km` real DEFAULT 4 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`org_id`) REFERENCES `orgs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `stores_slug_idx` ON `stores` (`slug`);
