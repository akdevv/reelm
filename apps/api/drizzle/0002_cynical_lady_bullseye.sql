CREATE TABLE `user` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`github_id` text NOT NULL,
	`handle` text NOT NULL,
	`name` text,
	`email` text,
	`avatar_url` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_github_id_unique` ON `user` (`github_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_handle_unique` ON `user` (`handle`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `session_user_idx` ON `session` (`user_id`);--> statement-breakpoint
/*
 `user_id` is NOT NULL with no default, so SQLite rejects the ALTER TABLE ADD COLUMN
 drizzle generates for it. The table is recreated instead, which also drops the global
 unique on `tmdb_key` and picks up the ON DELETE cascade the ALTER would have missed.

 Every item, tag and watch row is deleted with it. That is the agreed cost of going
 multi-user: there is no user to attribute the old rows to, and the archive comes back
 through POST /api/import from the JSON export. `meta*` is untouched, so posters,
 runtimes and season counts stay warm.
*/
DELETE FROM `watch`;--> statement-breakpoint
DELETE FROM `item_tag`;--> statement-breakpoint
DROP TABLE `item`;--> statement-breakpoint
CREATE TABLE `item` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`tmdb_key` text,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`year` integer,
	`status` text DEFAULT 'watched' NOT NULL,
	`liked` integer,
	`score` integer,
	`note` text,
	`added_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `item_user_added_idx` ON `item` (`user_id`,`added_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `item_user_tmdb_key_unq` ON `item` (`user_id`,`tmdb_key`);
