CREATE TABLE IF NOT EXISTS `auth_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text DEFAULT 'staff' NOT NULL,
	`staff_id` text,
	`org_id` text,
	`store_id` text,
	`name` text NOT NULL,
	`email` text,
	`phone` text,
	`role` text NOT NULL,
	`pin_hash` text,
	`is_active` integer DEFAULT true NOT NULL,
	`last_login_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`staff_id`) REFERENCES `staff`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`org_id`) REFERENCES `orgs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `auth_accounts_staff_idx` ON `auth_accounts` (`staff_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `auth_accounts_role_idx` ON `auth_accounts` (`role`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `auth_accounts_store_idx` ON `auth_accounts` (`store_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `auth_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`account_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`last_seen_at` integer NOT NULL,
	`ip` text,
	`user_agent` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `auth_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `auth_sessions_token_idx` ON `auth_sessions` (`token_hash`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `auth_sessions_account_idx` ON `auth_sessions` (`account_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `auth_sessions_expiry_idx` ON `auth_sessions` (`expires_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `auth_events` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text,
	`actor_name` text,
	`event` text NOT NULL,
	`detail` text,
	`ip` text,
	`user_agent` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `auth_accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `auth_events_account_idx` ON `auth_events` (`account_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `auth_events_created_idx` ON `auth_events` (`created_at`);
