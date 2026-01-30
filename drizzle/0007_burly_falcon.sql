CREATE TABLE `expirationAlerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertNumber` varchar(32) NOT NULL,
	`batchId` int NOT NULL,
	`inventoryId` int,
	`expiryDate` timestamp NOT NULL,
	`daysUntilExpiry` int NOT NULL,
	`alertThreshold` int NOT NULL,
	`status` enum('PENDING','ACKNOWLEDGED','QUARANTINED','DISPOSED','EXTENDED','DISMISSED') NOT NULL DEFAULT 'PENDING',
	`priority` enum('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL DEFAULT 'MEDIUM',
	`actionTaken` text,
	`actionTakenBy` int,
	`actionTakenByName` text,
	`actionTakenAt` timestamp,
	`emailSent` boolean DEFAULT false,
	`pushSent` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `expirationAlerts_id` PRIMARY KEY(`id`),
	CONSTRAINT `expirationAlerts_alertNumber_unique` UNIQUE(`alertNumber`)
);
--> statement-breakpoint
CREATE TABLE `expirationConfigs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`alertAt30Days` boolean DEFAULT true,
	`alertAt14Days` boolean DEFAULT true,
	`alertAt7Days` boolean DEFAULT true,
	`alertAt3Days` boolean DEFAULT true,
	`alertAt1Day` boolean DEFAULT true,
	`customThresholdDays` int,
	`emailNotification` boolean DEFAULT true,
	`pushNotification` boolean DEFAULT true,
	`inAppNotification` boolean DEFAULT true,
	`autoQuarantineOnExpiry` boolean DEFAULT false,
	`isActive` boolean DEFAULT true,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `expirationConfigs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `pushSubscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`deviceName` varchar(200),
	`userAgent` text,
	`reorderAlerts` boolean DEFAULT true,
	`expirationAlerts` boolean DEFAULT true,
	`pickListAlerts` boolean DEFAULT true,
	`systemAlerts` boolean DEFAULT true,
	`isActive` boolean DEFAULT true,
	`lastUsedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pushSubscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salesOrderItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`batchId` int,
	`floralType` varchar(100) NOT NULL,
	`quantity` decimal(12,2) NOT NULL,
	`unitType` enum('JARS','KG','LITERS','UNITS') DEFAULT 'JARS',
	`unitPrice` decimal(10,2),
	`totalPrice` decimal(12,2),
	`allocatedQuantity` decimal(12,2) DEFAULT '0',
	`pickedQuantity` decimal(12,2) DEFAULT '0',
	`status` enum('PENDING','ALLOCATED','PICKING','PICKED','PARTIAL','BACKORDERED','CANCELLED') NOT NULL DEFAULT 'PENDING',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `salesOrderItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salesOrders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderNumber` varchar(32) NOT NULL,
	`customerId` int,
	`customerName` varchar(200) NOT NULL,
	`customerEmail` varchar(320),
	`customerPhone` varchar(50),
	`shippingAddress` json,
	`status` enum('DRAFT','PENDING','CONFIRMED','PICKING','PACKED','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
	`priority` enum('LOW','NORMAL','HIGH','URGENT') NOT NULL DEFAULT 'NORMAL',
	`orderDate` timestamp NOT NULL DEFAULT (now()),
	`requiredDate` timestamp,
	`shippedDate` timestamp,
	`deliveredDate` timestamp,
	`totalItems` int DEFAULT 0,
	`totalQuantity` decimal(12,2) DEFAULT '0',
	`totalValue` decimal(12,2) DEFAULT '0',
	`pickListId` int,
	`notes` text,
	`specialInstructions` text,
	`trackingNumber` varchar(100),
	`carrierName` varchar(100),
	`createdBy` int,
	`createdByName` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `salesOrders_id` PRIMARY KEY(`id`),
	CONSTRAINT `salesOrders_orderNumber_unique` UNIQUE(`orderNumber`)
);
--> statement-breakpoint
ALTER TABLE `batches` ADD `expiryDate` timestamp;--> statement-breakpoint
ALTER TABLE `batches` ADD `shelfLifeDays` int DEFAULT 730;