CREATE TABLE `public_link` (
	`token` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE `collaborators` ADD `off_days` text DEFAULT '[]' NOT NULL;
