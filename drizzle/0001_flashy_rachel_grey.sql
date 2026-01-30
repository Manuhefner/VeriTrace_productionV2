CREATE TABLE `batches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchNumber` varchar(64) NOT NULL,
	`producerId` int NOT NULL,
	`floralType` varchar(100) NOT NULL,
	`harvestDate` timestamp NOT NULL,
	`quantity` decimal(10,2),
	`location` json NOT NULL,
	`beekeeperId` varchar(64) NOT NULL,
	`beekeeperName` text,
	`beekeeperStory` text,
	`beekeeperPhoto` text,
	`verificationStatus` enum('PENDING','VERIFIED','FLAGGED') NOT NULL DEFAULT 'PENDING',
	`blockchainHash` varchar(256),
	`qrCodeUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `batches_id` PRIMARY KEY(`id`),
	CONSTRAINT `batches_batchNumber_unique` UNIQUE(`batchNumber`)
);
--> statement-breakpoint
CREATE TABLE `labReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`labName` text NOT NULL,
	`testDate` timestamp NOT NULL,
	`reportUrl` text,
	`pollenCount` int,
	`moistureContent` decimal(5,2),
	`hmfLevel` decimal(5,2),
	`sugarProfile` json,
	`verificationStatus` enum('VERIFIED','FLAGGED') NOT NULL,
	`flaggedReasons` json,
	`purityScore` int,
	`authenticityScore` int,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `labReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supplyChainEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`eventType` enum('HARVEST','PROCESSING','PACKAGING','DISTRIBUTION','RETAIL') NOT NULL,
	`eventDate` timestamp NOT NULL,
	`location` json NOT NULL,
	`description` text,
	`performedBy` text,
	`temperature` decimal(5,2),
	`humidity` decimal(5,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `supplyChainEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','admin','producer') NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `users` ADD `companyName` text;--> statement-breakpoint
ALTER TABLE `users` ADD `location` text;--> statement-breakpoint
ALTER TABLE `users` ADD `bio` text;--> statement-breakpoint
ALTER TABLE `users` ADD `photoUrl` text;