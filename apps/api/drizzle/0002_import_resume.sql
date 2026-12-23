CREATE TABLE `tmdb_budget` (
	`id` integer PRIMARY KEY NOT NULL,
	`second` integer NOT NULL,
	`used` integer NOT NULL,
	`paused_until` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE `import_job` ADD `expires_at` integer;