CREATE TABLE `batchBrands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`brandId` int NOT NULL,
	`role` enum('PRODUCER','PROCESSOR','DISTRIBUTOR','RETAILER','IMPORTER','EXPORTER') NOT NULL,
	`associatedAt` timestamp NOT NULL DEFAULT (now()),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `batchBrands_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `brands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`code` varchar(50) NOT NULL,
	`logo` text,
	`parentBrandId` int,
	`country` varchar(100) NOT NULL,
	`registrationNumber` varchar(100),
	`vatNumber` varchar(50),
	`headquarters` text,
	`website` text,
	`contactEmail` varchar(320),
	`acquisitionDate` timestamp,
	`acquisitionNotes` text,
	`isActive` enum('active','inactive','merged') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `brands_id` PRIMARY KEY(`id`),
	CONSTRAINT `brands_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `crossBorderDocuments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`documentType` enum('CUSTOMS_DECLARATION','PHYTOSANITARY_CERTIFICATE','CERTIFICATE_OF_ORIGIN','HEALTH_CERTIFICATE','ORGANIC_CERTIFICATION','IMPORT_PERMIT','EXPORT_LICENSE','CITES_PERMIT','EU_ENTRY_DOCUMENT','QUALITY_CERTIFICATE') NOT NULL,
	`documentNumber` varchar(100) NOT NULL,
	`issuingAuthority` text NOT NULL,
	`issuingCountry` varchar(100) NOT NULL,
	`issueDate` timestamp NOT NULL,
	`expiryDate` timestamp,
	`originCountry` varchar(100) NOT NULL,
	`destinationCountry` varchar(100) NOT NULL,
	`portOfEntry` text,
	`portOfExit` text,
	`complianceStatus` enum('PENDING','APPROVED','REJECTED','EXPIRED') NOT NULL DEFAULT 'PENDING',
	`verificationNotes` text,
	`documentUrl` text,
	`hsCode` varchar(20),
	`declaredValue` decimal(12,2),
	`currency` varchar(3) DEFAULT 'EUR',
	`declaredWeight` decimal(10,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `crossBorderDocuments_id` PRIMARY KEY(`id`)
);
