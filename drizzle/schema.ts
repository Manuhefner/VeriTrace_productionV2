import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, json, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended for honey producers and administrators.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "producer"]).default("user").notNull(),
  
  // Producer-specific fields
  companyName: text("companyName"),
  location: text("location"),
  bio: text("bio"),
  photoUrl: text("photoUrl"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Honey batches created by producers
 */
export const batches = mysqlTable("batches", {
  id: int("id").autoincrement().primaryKey(),
  batchNumber: varchar("batchNumber", { length: 64 }).notNull().unique(),
  producerId: int("producerId").notNull(),
  
  // Batch details
  floralType: varchar("floralType", { length: 100 }).notNull(), // Acacia, Manuka, Wildflower, etc.
  harvestDate: timestamp("harvestDate").notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 2 }), // in kg
  location: json("location").$type<{ lat: number; lng: number; address: string }>().notNull(),
  
  // Beekeeper information
  beekeeperId: varchar("beekeeperId", { length: 64 }).notNull(),
  beekeeperName: text("beekeeperName"),
  beekeeperStory: text("beekeeperStory"),
  beekeeperPhoto: text("beekeeperPhoto"),
  
  // Verification status
  verificationStatus: mysqlEnum("verificationStatus", ["PENDING", "VERIFIED", "FLAGGED"]).default("PENDING").notNull(),
  blockchainHash: varchar("blockchainHash", { length: 256 }), // Simulated blockchain verification
  
  // QR Code
  qrCodeUrl: text("qrCodeUrl"),
  
  // Expiration tracking
  expiryDate: timestamp("expiryDate"), // Shelf life expiration date
  shelfLifeDays: int("shelfLifeDays").default(730), // Default 2 years for honey
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Batch = typeof batches.$inferSelect;
export type InsertBatch = typeof batches.$inferInsert;

/**
 * Supply chain events tracking honey journey from hive to distribution
 */
export const supplyChainEvents = mysqlTable("supplyChainEvents", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  
  eventType: mysqlEnum("eventType", ["HARVEST", "PROCESSING", "PACKAGING", "DISTRIBUTION", "RETAIL"]).notNull(),
  eventDate: timestamp("eventDate").notNull(),
  location: json("location").$type<{ lat: number; lng: number; address: string }>().notNull(),
  
  description: text("description"),
  performedBy: text("performedBy"), // Company or person name
  
  // Additional metadata
  temperature: decimal("temperature", { precision: 5, scale: 2 }), // Storage temperature
  humidity: decimal("humidity", { precision: 5, scale: 2 }), // Storage humidity
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SupplyChainEvent = typeof supplyChainEvents.$inferSelect;
export type InsertSupplyChainEvent = typeof supplyChainEvents.$inferInsert;

/**
 * Lab test results for honey purity verification
 */
export const labReports = mysqlTable("labReports", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  
  // Lab information
  labName: text("labName").notNull(),
  testDate: timestamp("testDate").notNull(),
  reportUrl: text("reportUrl"), // PDF stored in S3
  
  // Test results
  pollenCount: int("pollenCount"),
  moistureContent: decimal("moistureContent", { precision: 5, scale: 2 }), // percentage
  hmfLevel: decimal("hmfLevel", { precision: 5, scale: 2 }), // Hydroxymethylfurfural in mg/kg
  sugarProfile: json("sugarProfile").$type<{ fructose: number; glucose: number; sucrose: number }>(),
  
  // Verification
  verificationStatus: mysqlEnum("verificationStatus", ["VERIFIED", "FLAGGED"]).notNull(),
  flaggedReasons: json("flaggedReasons").$type<string[]>(),
  
  // Purity metrics
  purityScore: int("purityScore"), // 0-100
  authenticityScore: int("authenticityScore"), // 0-100
  
  notes: text("notes"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LabReport = typeof labReports.$inferSelect;
export type InsertLabReport = typeof labReports.$inferInsert;


/**
 * Brands and subsidiaries for multi-brand batch management
 * Supports consolidated operations like the De Traay acquisition
 */
export const brands = mysqlTable("brands", {
  id: int("id").autoincrement().primaryKey(),
  
  // Brand identity
  name: varchar("name", { length: 200 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(), // e.g., "DETRAAY", "MELI"
  logo: text("logo"), // URL to brand logo
  
  // Parent company relationship (for acquisitions)
  parentBrandId: int("parentBrandId"), // Self-referencing for subsidiary structure
  
  // Company details
  country: varchar("country", { length: 100 }).notNull(), // Country of registration
  registrationNumber: varchar("registrationNumber", { length: 100 }), // Business registration
  vatNumber: varchar("vatNumber", { length: 50 }), // VAT/Tax ID
  
  // Contact information
  headquarters: text("headquarters"), // Full address
  website: text("website"),
  contactEmail: varchar("contactEmail", { length: 320 }),
  
  // Acquisition history
  acquisitionDate: timestamp("acquisitionDate"), // When acquired (if subsidiary)
  acquisitionNotes: text("acquisitionNotes"), // Details about the acquisition
  
  // Status
  isActive: mysqlEnum("isActive", ["active", "inactive", "merged"]).default("active").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Brand = typeof brands.$inferSelect;
export type InsertBrand = typeof brands.$inferInsert;

/**
 * Cross-border documentation for international honey trade
 * Tracks customs, phytosanitary certificates, and compliance documents
 */
export const crossBorderDocuments = mysqlTable("crossBorderDocuments", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  
  // Document type
  documentType: mysqlEnum("documentType", [
    "CUSTOMS_DECLARATION",
    "PHYTOSANITARY_CERTIFICATE",
    "CERTIFICATE_OF_ORIGIN",
    "HEALTH_CERTIFICATE",
    "ORGANIC_CERTIFICATION",
    "IMPORT_PERMIT",
    "EXPORT_LICENSE",
    "CITES_PERMIT",
    "EU_ENTRY_DOCUMENT",
    "QUALITY_CERTIFICATE"
  ]).notNull(),
  
  // Document details
  documentNumber: varchar("documentNumber", { length: 100 }).notNull(),
  issuingAuthority: text("issuingAuthority").notNull(), // e.g., "Belgian Federal Agency for Food Chain Safety"
  issuingCountry: varchar("issuingCountry", { length: 100 }).notNull(),
  
  // Validity
  issueDate: timestamp("issueDate").notNull(),
  expiryDate: timestamp("expiryDate"),
  
  // Border crossing details
  originCountry: varchar("originCountry", { length: 100 }).notNull(),
  destinationCountry: varchar("destinationCountry", { length: 100 }).notNull(),
  portOfEntry: text("portOfEntry"),
  portOfExit: text("portOfExit"),
  
  // Compliance status
  complianceStatus: mysqlEnum("complianceStatus", ["PENDING", "APPROVED", "REJECTED", "EXPIRED"]).default("PENDING").notNull(),
  verificationNotes: text("verificationNotes"),
  
  // File storage
  documentUrl: text("documentUrl"), // PDF stored in S3
  
  // Customs-specific fields
  hsCode: varchar("hsCode", { length: 20 }), // Harmonized System code for honey
  declaredValue: decimal("declaredValue", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 3 }).default("EUR"),
  declaredWeight: decimal("declaredWeight", { precision: 10, scale: 2 }), // in kg
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CrossBorderDocument = typeof crossBorderDocuments.$inferSelect;
export type InsertCrossBorderDocument = typeof crossBorderDocuments.$inferInsert;

/**
 * Brand-Batch association for multi-brand management
 * Allows batches to be associated with specific brands/subsidiaries
 */
export const batchBrands = mysqlTable("batchBrands", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  brandId: int("brandId").notNull(),
  
  // Role of this brand in the batch
  role: mysqlEnum("role", ["PRODUCER", "PROCESSOR", "DISTRIBUTOR", "RETAILER", "IMPORTER", "EXPORTER"]).notNull(),
  
  // Association dates
  associatedAt: timestamp("associatedAt").defaultNow().notNull(),
  notes: text("notes"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BatchBrand = typeof batchBrands.$inferSelect;
export type InsertBatchBrand = typeof batchBrands.$inferInsert;

/**
 * Beekeepers - Individual beekeepers who manage apiaries
 */
export const beekeepers = mysqlTable("beekeepers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"), // Optional link to user account
  
  // Personal information
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 50 }),
  
  // Profile
  photoUrl: text("photoUrl"),
  bio: text("bio"),
  story: text("story"), // Personal story for consumer connection
  yearsExperience: int("yearsExperience"),
  
  // Location
  address: text("address"),
  city: varchar("city", { length: 100 }),
  region: varchar("region", { length: 100 }),
  country: varchar("country", { length: 100 }).default("Belgium"),
  coordinates: json("coordinates").$type<{ lat: number; lng: number }>(),
  
  // Certifications
  certifications: json("certifications").$type<Array<{
    name: string;
    issuedBy: string;
    issueDate: string;
    expiryDate?: string;
    documentUrl?: string;
  }>>(),
  
  // Brand associations
  primaryBrandId: int("primaryBrandId"),
  
  // Status
  status: mysqlEnum("status", ["PENDING", "APPROVED", "SUSPENDED"]).default("PENDING").notNull(),
  onboardingCompleted: boolean("onboardingCompleted").default(false).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Beekeeper = typeof beekeepers.$inferSelect;
export type InsertBeekeeper = typeof beekeepers.$inferInsert;

/**
 * Apiaries - Bee yard locations managed by beekeepers
 */
export const apiaries = mysqlTable("apiaries", {
  id: int("id").autoincrement().primaryKey(),
  beekeeperId: int("beekeeperId").notNull(),
  
  // Apiary details
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  
  // Location
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }),
  region: varchar("region", { length: 100 }),
  country: varchar("country", { length: 100 }).default("Belgium"),
  coordinates: json("coordinates").$type<{ lat: number; lng: number }>().notNull(),
  
  // Apiary specifications
  numberOfHives: int("numberOfHives"),
  floralSources: json("floralSources").$type<string[]>(), // e.g., ["Acacia", "Wildflower", "Clover"]
  terrain: varchar("terrain", { length: 100 }), // e.g., "Forest edge", "Meadow", "Orchard"
  altitude: int("altitude"), // meters above sea level
  
  // Environmental data
  organicCertified: boolean("organicCertified").default(false),
  pesticideFree: boolean("pesticideFree").default(false),
  
  // Photos
  photos: json("photos").$type<string[]>(),
  
  // Status
  status: mysqlEnum("status", ["ACTIVE", "INACTIVE", "SEASONAL"]).default("ACTIVE").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Apiary = typeof apiaries.$inferSelect;
export type InsertApiary = typeof apiaries.$inferInsert;

/**
 * Beekeeper Certifications - Uploaded certification documents
 */
export const beekeeperCertifications = mysqlTable("beekeeperCertifications", {
  id: int("id").autoincrement().primaryKey(),
  beekeeperId: int("beekeeperId").notNull(),
  
  // Certification details
  certificationType: mysqlEnum("certificationType", [
    "ORGANIC",
    "BEEKEEPING_LICENSE",
    "FOOD_SAFETY",
    "QUALITY_ASSURANCE",
    "TRAINING_CERTIFICATE",
    "ASSOCIATION_MEMBERSHIP",
    "OTHER"
  ]).notNull(),
  
  name: varchar("name", { length: 200 }).notNull(),
  issuingAuthority: text("issuingAuthority").notNull(),
  certificateNumber: varchar("certificateNumber", { length: 100 }),
  
  // Validity
  issueDate: timestamp("issueDate").notNull(),
  expiryDate: timestamp("expiryDate"),
  
  // Document
  documentUrl: text("documentUrl"),
  
  // Verification
  verificationStatus: mysqlEnum("verificationStatus", ["PENDING", "VERIFIED", "REJECTED"]).default("PENDING").notNull(),
  verificationNotes: text("verificationNotes"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BeekeeperCertification = typeof beekeeperCertifications.$inferSelect;
export type InsertBeekeeperCertification = typeof beekeeperCertifications.$inferInsert;


/**
 * Inventory - Real-time stock levels for honey batches
 * Tracks current stock, thresholds, and warehouse locations
 */
export const inventory = mysqlTable("inventory", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  
  // Stock levels
  currentStock: decimal("currentStock", { precision: 12, scale: 2 }).notNull(), // in units (jars/kg)
  reservedStock: decimal("reservedStock", { precision: 12, scale: 2 }).default("0"), // reserved for orders
  availableStock: decimal("availableStock", { precision: 12, scale: 2 }).notNull(), // currentStock - reservedStock
  
  // Unit configuration
  unitType: mysqlEnum("unitType", ["JARS", "KG", "LB", "CASES"]).default("JARS").notNull(),
  unitSize: decimal("unitSize", { precision: 8, scale: 2 }), // Size per unit (e.g., 500g per jar)
  
  // Thresholds for alerts
  minimumStock: decimal("minimumStock", { precision: 12, scale: 2 }).default("0"), // Low stock alert threshold
  reorderPoint: decimal("reorderPoint", { precision: 12, scale: 2 }).default("0"), // When to reorder
  maximumStock: decimal("maximumStock", { precision: 12, scale: 2 }), // Maximum capacity
  
  // Warehouse/Location
  warehouseLocation: text("warehouseLocation"),
  storageZone: varchar("storageZone", { length: 50 }), // e.g., "A1", "B2"
  
  // Batch info
  expiryDate: timestamp("expiryDate"),
  lotNumber: varchar("lotNumber", { length: 100 }),
  
  // Cost tracking
  unitCost: decimal("unitCost", { precision: 10, scale: 2 }), // Cost per unit
  currency: varchar("currency", { length: 3 }).default("EUR"),
  
  // Status
  status: mysqlEnum("status", ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "DISCONTINUED"]).default("IN_STOCK").notNull(),
  
  // Last activity
  lastStockCheck: timestamp("lastStockCheck"),
  lastMovementAt: timestamp("lastMovementAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = typeof inventory.$inferInsert;

/**
 * Inventory Movements - Track all stock changes (in/out)
 * Provides complete audit trail for inventory changes
 */
export const inventoryMovements = mysqlTable("inventoryMovements", {
  id: int("id").autoincrement().primaryKey(),
  inventoryId: int("inventoryId").notNull(),
  batchId: int("batchId").notNull(),
  
  // Movement type
  movementType: mysqlEnum("movementType", [
    "STOCK_IN",        // Initial stock or restock
    "STOCK_OUT",       // Sales or distribution
    "ADJUSTMENT",      // Manual adjustment (correction)
    "TRANSFER",        // Transfer between locations
    "RETURN",          // Customer returns
    "DAMAGE",          // Damaged goods write-off
    "EXPIRED",         // Expired goods write-off
    "SAMPLE",          // Sample distribution
    "RESERVED",        // Reserved for order
    "UNRESERVED"       // Released reservation
  ]).notNull(),
  
  // Quantity
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  previousStock: decimal("previousStock", { precision: 12, scale: 2 }).notNull(),
  newStock: decimal("newStock", { precision: 12, scale: 2 }).notNull(),
  
  // Reference
  referenceType: mysqlEnum("referenceType", ["ORDER", "PURCHASE", "TRANSFER", "ADJUSTMENT", "OTHER"]),
  referenceId: varchar("referenceId", { length: 100 }), // Order ID, PO number, etc.
  
  // Details
  reason: text("reason"),
  notes: text("notes"),
  
  // Location (for transfers)
  fromLocation: text("fromLocation"),
  toLocation: text("toLocation"),
  
  // Performed by
  performedBy: int("performedBy"), // User ID
  performedByName: text("performedByName"),
  
  // Timestamps
  movementDate: timestamp("movementDate").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InventoryMovement = typeof inventoryMovements.$inferSelect;
export type InsertInventoryMovement = typeof inventoryMovements.$inferInsert;

/**
 * Inventory Alerts - Track low stock and other inventory alerts
 */
export const inventoryAlerts = mysqlTable("inventoryAlerts", {
  id: int("id").autoincrement().primaryKey(),
  inventoryId: int("inventoryId").notNull(),
  batchId: int("batchId").notNull(),
  
  // Alert type
  alertType: mysqlEnum("alertType", [
    "LOW_STOCK",
    "OUT_OF_STOCK",
    "REORDER_POINT",
    "EXPIRING_SOON",
    "EXPIRED",
    "OVERSTOCK"
  ]).notNull(),
  
  // Alert details
  message: text("message").notNull(),
  severity: mysqlEnum("severity", ["INFO", "WARNING", "CRITICAL"]).default("WARNING").notNull(),
  
  // Threshold values at time of alert
  thresholdValue: decimal("thresholdValue", { precision: 12, scale: 2 }),
  currentValue: decimal("currentValue", { precision: 12, scale: 2 }),
  
  // Status
  status: mysqlEnum("status", ["ACTIVE", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"]).default("ACTIVE").notNull(),
  acknowledgedBy: int("acknowledgedBy"),
  acknowledgedAt: timestamp("acknowledgedAt"),
  resolvedAt: timestamp("resolvedAt"),
  
  // Notification tracking
  notificationSent: boolean("notificationSent").default(false),
  notificationSentAt: timestamp("notificationSentAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InventoryAlert = typeof inventoryAlerts.$inferSelect;
export type InsertInventoryAlert = typeof inventoryAlerts.$inferInsert;


/**
 * Warehouses - Storage facilities for inventory management
 * Supports multi-facility operations with capacity tracking
 */
export const warehouses = mysqlTable("warehouses", {
  id: int("id").autoincrement().primaryKey(),
  
  // Warehouse identity
  name: varchar("name", { length: 200 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(), // e.g., "WH-001", "MAIN"
  
  // Location
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  region: varchar("region", { length: 100 }),
  country: varchar("country", { length: 100 }).default("Belgium").notNull(),
  postalCode: varchar("postalCode", { length: 20 }),
  coordinates: json("coordinates").$type<{ lat: number; lng: number }>(),
  
  // Capacity
  totalCapacity: decimal("totalCapacity", { precision: 12, scale: 2 }), // Total storage capacity in units
  usedCapacity: decimal("usedCapacity", { precision: 12, scale: 2 }).default("0"), // Currently used capacity
  capacityUnit: mysqlEnum("capacityUnit", ["JARS", "KG", "PALLETS", "CUBIC_METERS"]).default("PALLETS"),
  
  // Contact
  managerName: text("managerName"),
  contactEmail: varchar("contactEmail", { length: 320 }),
  contactPhone: varchar("contactPhone", { length: 50 }),
  
  // Operational details
  operatingHours: text("operatingHours"), // e.g., "Mon-Fri 8AM-6PM"
  temperatureControlled: boolean("temperatureControlled").default(false),
  minTemperature: decimal("minTemperature", { precision: 5, scale: 2 }), // °C
  maxTemperature: decimal("maxTemperature", { precision: 5, scale: 2 }), // °C
  
  // Status
  status: mysqlEnum("status", ["ACTIVE", "INACTIVE", "MAINTENANCE", "CLOSED"]).default("ACTIVE").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Warehouse = typeof warehouses.$inferSelect;
export type InsertWarehouse = typeof warehouses.$inferInsert;

/**
 * Storage Zones - Sections within warehouses for organization
 * Allows hierarchical organization: Warehouse > Zone > Bin
 */
export const storageZones = mysqlTable("storageZones", {
  id: int("id").autoincrement().primaryKey(),
  warehouseId: int("warehouseId").notNull(),
  
  // Zone identity
  name: varchar("name", { length: 100 }).notNull(), // e.g., "Zone A", "Cold Storage"
  code: varchar("code", { length: 50 }).notNull(), // e.g., "A", "COLD"
  
  // Zone type
  zoneType: mysqlEnum("zoneType", [
    "RECEIVING",      // Incoming goods
    "STORAGE",        // Main storage
    "PICKING",        // Order picking area
    "PACKING",        // Packing/shipping prep
    "COLD_STORAGE",   // Temperature controlled
    "QUARANTINE",     // Quality hold area
    "RETURNS",        // Return processing
    "SHIPPING"        // Outbound staging
  ]).default("STORAGE").notNull(),
  
  // Capacity
  capacity: decimal("capacity", { precision: 12, scale: 2 }), // Zone capacity
  usedCapacity: decimal("usedCapacity", { precision: 12, scale: 2 }).default("0"),
  
  // Environmental controls
  temperatureMin: decimal("temperatureMin", { precision: 5, scale: 2 }),
  temperatureMax: decimal("temperatureMax", { precision: 5, scale: 2 }),
  humidityMin: decimal("humidityMin", { precision: 5, scale: 2 }),
  humidityMax: decimal("humidityMax", { precision: 5, scale: 2 }),
  
  // Status
  status: mysqlEnum("status", ["ACTIVE", "INACTIVE", "FULL"]).default("ACTIVE").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StorageZone = typeof storageZones.$inferSelect;
export type InsertStorageZone = typeof storageZones.$inferInsert;

/**
 * Storage Bins - Specific locations within zones for precise inventory placement
 * The most granular level of location tracking
 */
export const storageBins = mysqlTable("storageBins", {
  id: int("id").autoincrement().primaryKey(),
  zoneId: int("zoneId").notNull(),
  warehouseId: int("warehouseId").notNull(),
  
  // Bin identity
  binCode: varchar("binCode", { length: 50 }).notNull(), // e.g., "A-01-01" (Zone-Row-Position)
  
  // Physical location
  aisle: varchar("aisle", { length: 20 }),
  rack: varchar("rack", { length: 20 }),
  shelf: varchar("shelf", { length: 20 }),
  position: varchar("position", { length: 20 }),
  
  // Capacity
  maxCapacity: decimal("maxCapacity", { precision: 12, scale: 2 }), // Max items/weight
  currentOccupancy: decimal("currentOccupancy", { precision: 12, scale: 2 }).default("0"),
  capacityUnit: mysqlEnum("capacityUnit", ["JARS", "KG", "CASES", "PALLETS"]).default("JARS"),
  
  // Bin type
  binType: mysqlEnum("binType", [
    "STANDARD",       // Regular storage
    "BULK",           // Large quantity storage
    "PICK",           // Picking bin
    "OVERFLOW",       // Overflow storage
    "RESERVE"         // Reserve/backup storage
  ]).default("STANDARD").notNull(),
  
  // Status
  status: mysqlEnum("status", ["AVAILABLE", "OCCUPIED", "RESERVED", "BLOCKED"]).default("AVAILABLE").notNull(),
  
  // Current contents (optional quick reference)
  currentBatchId: int("currentBatchId"),
  currentInventoryId: int("currentInventoryId"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StorageBin = typeof storageBins.$inferSelect;
export type InsertStorageBin = typeof storageBins.$inferInsert;

/**
 * Warehouse Transfers - Track inventory movements between warehouses/locations
 * Supports transfer request workflow with approval
 */
export const warehouseTransfers = mysqlTable("warehouseTransfers", {
  id: int("id").autoincrement().primaryKey(),
  
  // Transfer reference
  transferNumber: varchar("transferNumber", { length: 64 }).notNull().unique(),
  
  // Source and destination
  fromWarehouseId: int("fromWarehouseId").notNull(),
  toWarehouseId: int("toWarehouseId").notNull(),
  fromZoneId: int("fromZoneId"),
  toZoneId: int("toZoneId"),
  fromBinId: int("fromBinId"),
  toBinId: int("toBinId"),
  
  // Items being transferred
  batchId: int("batchId").notNull(),
  inventoryId: int("inventoryId").notNull(),
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  
  // Transfer status workflow
  status: mysqlEnum("status", [
    "DRAFT",          // Created but not submitted
    "PENDING",        // Awaiting approval
    "APPROVED",       // Approved, ready for execution
    "IN_TRANSIT",     // Being moved
    "COMPLETED",      // Successfully transferred
    "CANCELLED",      // Cancelled before completion
    "REJECTED"        // Rejected by approver
  ]).default("DRAFT").notNull(),
  
  // Priority
  priority: mysqlEnum("priority", ["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL").notNull(),
  
  // Reason and notes
  reason: text("reason"),
  notes: text("notes"),
  
  // Workflow tracking
  requestedBy: int("requestedBy"),
  requestedByName: text("requestedByName"),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  
  approvedBy: int("approvedBy"),
  approvedByName: text("approvedByName"),
  approvedAt: timestamp("approvedAt"),
  
  completedBy: int("completedBy"),
  completedByName: text("completedByName"),
  completedAt: timestamp("completedAt"),
  
  // Scheduling
  scheduledDate: timestamp("scheduledDate"),
  actualShipDate: timestamp("actualShipDate"),
  actualReceiveDate: timestamp("actualReceiveDate"),
  
  // Carrier/logistics
  carrierName: text("carrierName"),
  trackingNumber: varchar("trackingNumber", { length: 100 }),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WarehouseTransfer = typeof warehouseTransfers.$inferSelect;
export type InsertWarehouseTransfer = typeof warehouseTransfers.$inferInsert;

/**
 * Inventory Locations - Links inventory items to specific warehouse locations
 * Allows tracking same batch across multiple locations
 */
export const inventoryLocations = mysqlTable("inventoryLocations", {
  id: int("id").autoincrement().primaryKey(),
  inventoryId: int("inventoryId").notNull(),
  batchId: int("batchId").notNull(),
  
  // Location hierarchy
  warehouseId: int("warehouseId").notNull(),
  zoneId: int("zoneId"),
  binId: int("binId"),
  
  // Quantity at this location
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  
  // Status
  status: mysqlEnum("status", ["ACTIVE", "RESERVED", "PICKING", "TRANSFERRING"]).default("ACTIVE").notNull(),
  
  // Timestamps
  placedAt: timestamp("placedAt").defaultNow().notNull(),
  lastCountedAt: timestamp("lastCountedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InventoryLocation = typeof inventoryLocations.$inferSelect;
export type InsertInventoryLocation = typeof inventoryLocations.$inferInsert;


/**
 * Reorder Alert Configurations - Define when to trigger reorder alerts
 * Allows per-item customization of reorder thresholds and notifications
 */
export const reorderConfigs = mysqlTable("reorderConfigs", {
  id: int("id").autoincrement().primaryKey(),
  inventoryId: int("inventoryId").notNull(),
  batchId: int("batchId").notNull(),
  
  // Reorder thresholds
  reorderPoint: decimal("reorderPoint", { precision: 12, scale: 2 }).notNull(), // Trigger alert when stock falls below
  reorderQuantity: decimal("reorderQuantity", { precision: 12, scale: 2 }).notNull(), // Suggested quantity to reorder
  safetyStock: decimal("safetyStock", { precision: 12, scale: 2 }).default("0"), // Minimum safety buffer
  
  // Lead time
  leadTimeDays: int("leadTimeDays").default(7), // Expected days to receive new stock
  
  // Auto-calculation settings
  autoCalculate: boolean("autoCalculate").default(true), // Auto-update based on consumption
  calculationPeriodDays: int("calculationPeriodDays").default(30), // Days to analyze for auto-calc
  
  // Notification settings
  emailNotification: boolean("emailNotification").default(true),
  inAppNotification: boolean("inAppNotification").default(true),
  notifyEmails: json("notifyEmails").$type<string[]>(), // Additional emails to notify
  
  // Alert frequency
  alertFrequency: mysqlEnum("alertFrequency", ["ONCE", "DAILY", "WEEKLY"]).default("ONCE"),
  lastAlertSentAt: timestamp("lastAlertSentAt"),
  snoozeUntil: timestamp("snoozeUntil"),
  
  // Status
  isActive: boolean("isActive").default(true),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReorderConfig = typeof reorderConfigs.$inferSelect;
export type InsertReorderConfig = typeof reorderConfigs.$inferInsert;

/**
 * Reorder Alerts - Triggered alerts when stock reaches reorder point
 * Tracks alert lifecycle from trigger to resolution
 */
export const reorderAlerts = mysqlTable("reorderAlerts", {
  id: int("id").autoincrement().primaryKey(),
  configId: int("configId").notNull(), // Reference to reorderConfigs
  inventoryId: int("inventoryId").notNull(),
  batchId: int("batchId").notNull(),
  
  // Alert details
  alertNumber: varchar("alertNumber", { length: 50 }).notNull().unique(), // e.g., "RA-2025-ABC123"
  currentStock: decimal("currentStock", { precision: 12, scale: 2 }).notNull(),
  reorderPoint: decimal("reorderPoint", { precision: 12, scale: 2 }).notNull(),
  suggestedQuantity: decimal("suggestedQuantity", { precision: 12, scale: 2 }).notNull(),
  
  // Forecasted depletion
  estimatedDepletionDate: timestamp("estimatedDepletionDate"),
  daysUntilDepletion: int("daysUntilDepletion"),
  
  // Priority based on urgency
  priority: mysqlEnum("priority", ["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM").notNull(),
  
  // Status
  status: mysqlEnum("status", [
    "PENDING",      // Alert triggered, awaiting action
    "ACKNOWLEDGED", // User has seen the alert
    "ORDERED",      // Reorder has been placed
    "RECEIVED",     // Stock has been received
    "SNOOZED",      // Temporarily dismissed
    "DISMISSED"     // Permanently dismissed
  ]).default("PENDING").notNull(),
  
  // Notification tracking
  emailSent: boolean("emailSent").default(false),
  emailSentAt: timestamp("emailSentAt"),
  inAppSent: boolean("inAppSent").default(false),
  
  // Actions
  acknowledgedBy: int("acknowledgedBy"),
  acknowledgedByName: text("acknowledgedByName"),
  acknowledgedAt: timestamp("acknowledgedAt"),
  
  orderedBy: int("orderedBy"),
  orderedByName: text("orderedByName"),
  orderedAt: timestamp("orderedAt"),
  orderReference: varchar("orderReference", { length: 100 }), // PO number or order ID
  
  resolvedAt: timestamp("resolvedAt"),
  resolutionNotes: text("resolutionNotes"),
  
  // Snooze
  snoozedUntil: timestamp("snoozedUntil"),
  snoozeReason: text("snoozeReason"),
  
  triggeredAt: timestamp("triggeredAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReorderAlert = typeof reorderAlerts.$inferSelect;
export type InsertReorderAlert = typeof reorderAlerts.$inferInsert;

/**
 * Pick Lists - Orders to be picked from warehouse
 * Manages the picking process for fulfillment
 */
export const pickLists = mysqlTable("pickLists", {
  id: int("id").autoincrement().primaryKey(),
  
  // Pick list identity
  pickListNumber: varchar("pickListNumber", { length: 50 }).notNull().unique(), // e.g., "PL-2025-ABC123"
  
  // Source
  sourceType: mysqlEnum("sourceType", ["ORDER", "TRANSFER", "SAMPLE", "OTHER"]).notNull(),
  sourceId: varchar("sourceId", { length: 100 }), // Order ID, Transfer ID, etc.
  
  // Assignment
  assignedTo: int("assignedTo"), // Picker user ID
  assignedToName: text("assignedToName"),
  assignedAt: timestamp("assignedAt"),
  
  // Warehouse
  warehouseId: int("warehouseId").notNull(),
  
  // Priority
  priority: mysqlEnum("priority", ["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL").notNull(),
  dueDate: timestamp("dueDate"),
  
  // Status
  status: mysqlEnum("status", [
    "PENDING",      // Created, not started
    "ASSIGNED",     // Assigned to picker
    "IN_PROGRESS",  // Picking in progress
    "COMPLETED",    // All items picked
    "PARTIAL",      // Some items picked, others unavailable
    "CANCELLED"     // Pick list cancelled
  ]).default("PENDING").notNull(),
  
  // Progress
  totalItems: int("totalItems").default(0),
  pickedItems: int("pickedItems").default(0),
  
  // Timing
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  
  // Notes
  notes: text("notes"),
  specialInstructions: text("specialInstructions"),
  
  createdBy: int("createdBy"),
  createdByName: text("createdByName"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PickList = typeof pickLists.$inferSelect;
export type InsertPickList = typeof pickLists.$inferInsert;

/**
 * Pick List Items - Individual items to be picked
 * Tracks each item's pick status and location
 */
export const pickListItems = mysqlTable("pickListItems", {
  id: int("id").autoincrement().primaryKey(),
  pickListId: int("pickListId").notNull(),
  
  // Item details
  inventoryId: int("inventoryId").notNull(),
  batchId: int("batchId").notNull(),
  batchNumber: varchar("batchNumber", { length: 64 }).notNull(),
  
  // Location to pick from
  warehouseId: int("warehouseId").notNull(),
  zoneId: int("zoneId"),
  binId: int("binId"),
  locationCode: varchar("locationCode", { length: 100 }), // e.g., "A-01-02-03"
  
  // Quantities
  requestedQuantity: decimal("requestedQuantity", { precision: 12, scale: 2 }).notNull(),
  pickedQuantity: decimal("pickedQuantity", { precision: 12, scale: 2 }).default("0"),
  unitType: mysqlEnum("unitType", ["JARS", "KG", "LITERS", "UNITS"]).default("JARS"),
  
  // Pick sequence (for optimized routing)
  pickSequence: int("pickSequence").default(0),
  
  // Status
  status: mysqlEnum("status", [
    "PENDING",      // Not yet picked
    "PICKING",      // Currently being picked
    "PICKED",       // Successfully picked
    "PARTIAL",      // Partially picked
    "UNAVAILABLE",  // Item not available
    "SKIPPED"       // Skipped by picker
  ]).default("PENDING").notNull(),
  
  // Verification
  scannedBarcode: varchar("scannedBarcode", { length: 200 }),
  verifiedAt: timestamp("verifiedAt"),
  
  // Picker notes
  pickerNotes: text("pickerNotes"),
  unavailableReason: text("unavailableReason"),
  
  // Timestamps
  pickedAt: timestamp("pickedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PickListItem = typeof pickListItems.$inferSelect;
export type InsertPickListItem = typeof pickListItems.$inferInsert;

/**
 * Picker Performance - Track picker metrics and productivity
 */
export const pickerPerformance = mysqlTable("pickerPerformance", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Date for aggregation
  performanceDate: timestamp("performanceDate").notNull(),
  
  // Metrics
  pickListsCompleted: int("pickListsCompleted").default(0),
  itemsPicked: int("itemsPicked").default(0),
  totalQuantityPicked: decimal("totalQuantityPicked", { precision: 12, scale: 2 }).default("0"),
  
  // Time metrics
  totalPickingTimeMinutes: int("totalPickingTimeMinutes").default(0),
  averageTimePerItem: decimal("averageTimePerItem", { precision: 8, scale: 2 }), // seconds
  
  // Accuracy
  accuracyRate: decimal("accuracyRate", { precision: 5, scale: 2 }), // percentage
  errorCount: int("errorCount").default(0),
  
  // Distance (if tracked)
  estimatedDistanceMeters: int("estimatedDistanceMeters"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PickerPerformance = typeof pickerPerformance.$inferSelect;
export type InsertPickerPerformance = typeof pickerPerformance.$inferInsert;

/**
 * In-App Notifications - Notification center for users
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Notification type
  type: mysqlEnum("type", [
    "REORDER_ALERT",
    "LOW_STOCK",
    "PICK_ASSIGNED",
    "PICK_COMPLETED",
    "TRANSFER_REQUEST",
    "TRANSFER_APPROVED",
    "SYSTEM",
    "INFO"
  ]).notNull(),
  
  // Content
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  
  // Reference
  referenceType: varchar("referenceType", { length: 50 }), // e.g., "reorderAlert", "pickList"
  referenceId: int("referenceId"),
  
  // Link
  actionUrl: text("actionUrl"), // URL to navigate to
  
  // Status
  isRead: boolean("isRead").default(false),
  readAt: timestamp("readAt"),
  
  // Priority
  priority: mysqlEnum("priority", ["LOW", "NORMAL", "HIGH"]).default("NORMAL"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;


/**
 * Expiration Alerts - Track batch expiration warnings
 */
export const expirationAlerts = mysqlTable("expirationAlerts", {
  id: int("id").autoincrement().primaryKey(),
  alertNumber: varchar("alertNumber", { length: 32 }).notNull().unique(),
  
  batchId: int("batchId").notNull(),
  inventoryId: int("inventoryId"),
  
  // Expiration details
  expiryDate: timestamp("expiryDate").notNull(),
  daysUntilExpiry: int("daysUntilExpiry").notNull(),
  
  // Alert threshold that triggered this
  alertThreshold: int("alertThreshold").notNull(), // e.g., 30, 14, 7, 3 days
  
  // Status
  status: mysqlEnum("status", [
    "PENDING",      // Alert created, awaiting action
    "ACKNOWLEDGED", // User has seen the alert
    "QUARANTINED",  // Batch moved to quarantine
    "DISPOSED",     // Batch disposed/written off
    "EXTENDED",     // Expiry date extended (relabeled)
    "DISMISSED"     // Alert dismissed (still valid)
  ]).default("PENDING").notNull(),
  
  // Priority based on days remaining
  priority: mysqlEnum("priority", ["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM").notNull(),
  
  // Action taken
  actionTaken: text("actionTaken"),
  actionTakenBy: int("actionTakenBy"),
  actionTakenByName: text("actionTakenByName"),
  actionTakenAt: timestamp("actionTakenAt"),
  
  // Notification tracking
  emailSent: boolean("emailSent").default(false),
  pushSent: boolean("pushSent").default(false),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExpirationAlert = typeof expirationAlerts.$inferSelect;
export type InsertExpirationAlert = typeof expirationAlerts.$inferInsert;

/**
 * Sales Orders - Track customer orders for pick list generation
 */
export const salesOrders = mysqlTable("salesOrders", {
  id: int("id").autoincrement().primaryKey(),
  orderNumber: varchar("orderNumber", { length: 32 }).notNull().unique(),
  
  // Customer info
  customerId: int("customerId"),
  customerName: varchar("customerName", { length: 200 }).notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }),
  customerPhone: varchar("customerPhone", { length: 50 }),
  
  // Shipping address
  shippingAddress: json("shippingAddress").$type<{
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  }>(),
  
  // Order status
  status: mysqlEnum("status", [
    "DRAFT",        // Order being created
    "PENDING",      // Awaiting confirmation
    "CONFIRMED",    // Confirmed, ready for picking
    "PICKING",      // Pick list generated
    "PACKED",       // Items packed
    "SHIPPED",      // Order shipped
    "DELIVERED",    // Order delivered
    "CANCELLED"     // Order cancelled
  ]).default("DRAFT").notNull(),
  
  // Priority
  priority: mysqlEnum("priority", ["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL").notNull(),
  
  // Dates
  orderDate: timestamp("orderDate").defaultNow().notNull(),
  requiredDate: timestamp("requiredDate"), // When customer needs it
  shippedDate: timestamp("shippedDate"),
  deliveredDate: timestamp("deliveredDate"),
  
  // Totals
  totalItems: int("totalItems").default(0),
  totalQuantity: decimal("totalQuantity", { precision: 12, scale: 2 }).default("0"),
  totalValue: decimal("totalValue", { precision: 12, scale: 2 }).default("0"),
  
  // Pick list reference
  pickListId: int("pickListId"),
  
  // Notes
  notes: text("notes"),
  specialInstructions: text("specialInstructions"),
  
  // Tracking
  trackingNumber: varchar("trackingNumber", { length: 100 }),
  carrierName: varchar("carrierName", { length: 100 }),
  
  createdBy: int("createdBy"),
  createdByName: text("createdByName"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SalesOrder = typeof salesOrders.$inferSelect;
export type InsertSalesOrder = typeof salesOrders.$inferInsert;

/**
 * Sales Order Items - Line items in a sales order
 */
export const salesOrderItems = mysqlTable("salesOrderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  
  // Item details
  batchId: int("batchId"), // Specific batch if assigned
  floralType: varchar("floralType", { length: 100 }).notNull(),
  
  // Quantities
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  unitType: mysqlEnum("unitType", ["JARS", "KG", "LITERS", "UNITS"]).default("JARS"),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }),
  totalPrice: decimal("totalPrice", { precision: 12, scale: 2 }),
  
  // Fulfillment
  allocatedQuantity: decimal("allocatedQuantity", { precision: 12, scale: 2 }).default("0"),
  pickedQuantity: decimal("pickedQuantity", { precision: 12, scale: 2 }).default("0"),
  
  // Status
  status: mysqlEnum("status", [
    "PENDING",      // Not yet allocated
    "ALLOCATED",    // Batch assigned
    "PICKING",      // Being picked
    "PICKED",       // Picked successfully
    "PARTIAL",      // Partially fulfilled
    "BACKORDERED",  // Not enough stock
    "CANCELLED"     // Item cancelled
  ]).default("PENDING").notNull(),
  
  notes: text("notes"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SalesOrderItem = typeof salesOrderItems.$inferSelect;
export type InsertSalesOrderItem = typeof salesOrderItems.$inferInsert;

/**
 * Push Subscriptions - Store browser push notification subscriptions
 */
export const pushSubscriptions = mysqlTable("pushSubscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Push subscription data
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(), // Public key
  auth: text("auth").notNull(), // Auth secret
  
  // Device info
  deviceName: varchar("deviceName", { length: 200 }),
  userAgent: text("userAgent"),
  
  // Notification preferences
  reorderAlerts: boolean("reorderAlerts").default(true),
  expirationAlerts: boolean("expirationAlerts").default(true),
  pickListAlerts: boolean("pickListAlerts").default(true),
  systemAlerts: boolean("systemAlerts").default(true),
  
  // Status
  isActive: boolean("isActive").default(true),
  lastUsedAt: timestamp("lastUsedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;

/**
 * Expiration Alert Configurations - Per-batch expiration alert settings
 */
export const expirationConfigs = mysqlTable("expirationConfigs", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  
  // Alert thresholds (days before expiry)
  alertAt30Days: boolean("alertAt30Days").default(true),
  alertAt14Days: boolean("alertAt14Days").default(true),
  alertAt7Days: boolean("alertAt7Days").default(true),
  alertAt3Days: boolean("alertAt3Days").default(true),
  alertAt1Day: boolean("alertAt1Day").default(true),
  
  // Custom threshold
  customThresholdDays: int("customThresholdDays"),
  
  // Notification settings
  emailNotification: boolean("emailNotification").default(true),
  pushNotification: boolean("pushNotification").default(true),
  inAppNotification: boolean("inAppNotification").default(true),
  
  // Auto-actions
  autoQuarantineOnExpiry: boolean("autoQuarantineOnExpiry").default(false),
  
  // Status
  isActive: boolean("isActive").default(true),
  
  createdBy: int("createdBy"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExpirationConfig = typeof expirationConfigs.$inferSelect;
export type InsertExpirationConfig = typeof expirationConfigs.$inferInsert;
