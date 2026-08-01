CREATE TABLE `item_tag` (
	`item_id` integer NOT NULL,
	`tag` text NOT NULL,
	PRIMARY KEY(`item_id`, `tag`),
	FOREIGN KEY (`item_id`) REFERENCES `item`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `item` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tmdb_key` text,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`year` integer,
	`status` text DEFAULT 'watched' NOT NULL,
	`liked` integer,
	`score` integer,
	`note` text,
	`added_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `item_tmdb_key_unique` ON `item` (`tmdb_key`);--> statement-breakpoint
CREATE TABLE `meta` (
	`tmdb_key` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`original_title` text,
	`release_date` text,
	`poster_path` text,
	`runtime` integer,
	`seasons` integer,
	`episodes` integer,
	`language` text,
	`vote_average` real,
	`director` text,
	`imdb_id` text,
	`tmdb_status` text,
	`refreshed_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `meta_genre` (
	`tmdb_key` text NOT NULL,
	`genre` text NOT NULL,
	PRIMARY KEY(`tmdb_key`, `genre`),
	FOREIGN KEY (`tmdb_key`) REFERENCES `meta`(`tmdb_key`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `meta_keyword` (
	`tmdb_key` text NOT NULL,
	`keyword` text NOT NULL,
	PRIMARY KEY(`tmdb_key`, `keyword`),
	FOREIGN KEY (`tmdb_key`) REFERENCES `meta`(`tmdb_key`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `meta_season` (
	`tmdb_key` text NOT NULL,
	`season` integer NOT NULL,
	`episodes` integer NOT NULL,
	`minutes` integer,
	PRIMARY KEY(`tmdb_key`, `season`),
	FOREIGN KEY (`tmdb_key`) REFERENCES `meta`(`tmdb_key`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `watch` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL,
	`season` integer,
	`episode` integer,
	`watched_on` text,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `item`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `watch_item_season_episode_idx` ON `watch` (`item_id`,`season`,`episode`);