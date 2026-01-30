import { eq, and, lte, gte, isNotNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, batches, InsertBatch, supplyChainEvents, InsertSupplyChainEvent, 
  labReports, InsertLabReport, brands, InsertBrand, crossBorderDocuments, 
  InsertCrossBorderDocument, batchBrands, InsertBatchBrand,
  beekeepers, InsertBeekeeper, apiaries, InsertApiary, beekeeperCertifications, InsertBeekeeperCertification,
  inventory, InsertInventory, inventoryMovements, InsertInventoryMovement, inventoryAlerts, InsertInventoryAlert,
  warehouses, InsertWarehouse, storageZones, InsertStorageZone, storageBins, InsertStorageBin,
  warehouseTransfers, InsertWarehouseTransfer, inventoryLocations, InsertInventoryLocation,
  reorderConfigs, InsertReorderConfig, reorderAlerts, InsertReorderAlert,
  pickLists, InsertPickList, pickListItems, InsertPickListItem, pickerPerformance, InsertPickerPerformance,
  notifications, InsertNotification,
  expirationAlerts, InsertExpirationAlert, expirationConfigs, InsertExpirationConfig,
  salesOrders, InsertSalesOrder, salesOrderItems, InsertSalesOrderItem,
  pushSubscriptions, InsertPushSubscription
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "companyName", "location", "bio", "photoUrl"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Batch operations
export async function createBatch(batch: InsertBatch) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(batches).values(batch);
  return result;
}

export async function getBatchByNumber(batchNumber: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(batches).where(eq(batches.batchNumber, batchNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getBatchesByProducer(producerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(batches).where(eq(batches.producerId, producerId));
}

export async function getAllBatches() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(batches);
}

// Supply chain operations
export async function createSupplyChainEvent(event: InsertSupplyChainEvent) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(supplyChainEvents).values(event);
  return result;
}

export async function getSupplyChainEventsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(supplyChainEvents).where(eq(supplyChainEvents.batchId, batchId));
}

// Lab report operations
export async function createLabReport(report: InsertLabReport) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(labReports).values(report);
  return result;
}

export async function getLabReportsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(labReports).where(eq(labReports.batchId, batchId));
}

export async function getAllLabReports() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(labReports);
}


// Brand operations
export async function createBrand(brand: InsertBrand) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(brands).values(brand);
  return result;
}

export async function getBrandById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(brands).where(eq(brands.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getBrandByCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(brands).where(eq(brands.code, code)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllBrands() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(brands);
}

export async function getSubsidiaries(parentBrandId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(brands).where(eq(brands.parentBrandId, parentBrandId));
}

export async function updateBrand(id: number, updates: Partial<InsertBrand>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(brands).set(updates).where(eq(brands.id, id));
}

// Cross-border document operations
export async function createCrossBorderDocument(doc: InsertCrossBorderDocument) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(crossBorderDocuments).values(doc);
  return result;
}

export async function getCrossBorderDocumentsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(crossBorderDocuments).where(eq(crossBorderDocuments.batchId, batchId));
}

export async function getCrossBorderDocumentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(crossBorderDocuments).where(eq(crossBorderDocuments.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateCrossBorderDocument(id: number, updates: Partial<InsertCrossBorderDocument>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(crossBorderDocuments).set(updates).where(eq(crossBorderDocuments.id, id));
}

export async function getAllCrossBorderDocuments() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(crossBorderDocuments);
}

// Batch-Brand association operations
export async function associateBatchWithBrand(association: InsertBatchBrand) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(batchBrands).values(association);
  return result;
}

export async function getBrandsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(batchBrands).where(eq(batchBrands.batchId, batchId));
}

export async function getBatchesByBrand(brandId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(batchBrands).where(eq(batchBrands.brandId, brandId));
}

// Document expiry tracking
export async function getExpiringDocuments(daysAhead: number = 30) {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);

  return await db.select()
    .from(crossBorderDocuments)
    .where(
      and(
        isNotNull(crossBorderDocuments.expiryDate),
        lte(crossBorderDocuments.expiryDate, futureDate),
        gte(crossBorderDocuments.expiryDate, now)
      )
    );
}

export async function getExpiredDocuments() {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();

  return await db.select()
    .from(crossBorderDocuments)
    .where(
      and(
        isNotNull(crossBorderDocuments.expiryDate),
        lte(crossBorderDocuments.expiryDate, now)
      )
    );
}

export async function getDocumentExpiryStats() {
  const db = await getDb();
  if (!db) return { expired: 0, expiringSoon: 0, expiringThisMonth: 0, valid: 0 };

  const now = new Date();
  const sevenDays = new Date();
  sevenDays.setDate(sevenDays.getDate() + 7);
  const thirtyDays = new Date();
  thirtyDays.setDate(thirtyDays.getDate() + 30);

  const allDocs = await db.select().from(crossBorderDocuments);

  let expired = 0;
  let expiringSoon = 0; // within 7 days
  let expiringThisMonth = 0; // within 30 days
  let valid = 0;

  allDocs.forEach(doc => {
    if (!doc.expiryDate) {
      valid++;
      return;
    }

    const expiryDate = new Date(doc.expiryDate);
    
    if (expiryDate <= now) {
      expired++;
    } else if (expiryDate <= sevenDays) {
      expiringSoon++;
    } else if (expiryDate <= thirtyDays) {
      expiringThisMonth++;
    } else {
      valid++;
    }
  });

  return { expired, expiringSoon, expiringThisMonth, valid };
}

// ============================================
// Beekeeper Management Functions
// ============================================

export async function createBeekeeper(data: {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  bio?: string;
  story?: string;
  yearsExperience?: number;
  address?: string;
  city?: string;
  region?: string;
  country?: string;
  coordinates?: { lat: number; lng: number };
  primaryBrandId?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(beekeepers).values({
    ...data,
    status: "PENDING",
    onboardingCompleted: false,
  });

  return { id: result[0].insertId };
}

export async function getBeekeeperById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(beekeepers).where(eq(beekeepers.id, id)).limit(1);
  return result[0];
}

export async function getAllBeekeepers() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(beekeepers).orderBy(beekeepers.createdAt);
}

export async function updateBeekeeper(id: number, data: Partial<{
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  photoUrl: string;
  bio: string;
  story: string;
  yearsExperience: number;
  address: string;
  city: string;
  region: string;
  country: string;
  coordinates: { lat: number; lng: number };
  primaryBrandId: number;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  onboardingCompleted: boolean;
}>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(beekeepers).set(data).where(eq(beekeepers.id, id));
  return { success: true };
}

// ============================================
// Apiary Management Functions
// ============================================

export async function createApiary(data: {
  beekeeperId: number;
  name: string;
  description?: string;
  address: string;
  city?: string;
  region?: string;
  country?: string;
  coordinates: { lat: number; lng: number };
  numberOfHives?: number;
  floralSources?: string[];
  terrain?: string;
  altitude?: number;
  organicCertified?: boolean;
  pesticideFree?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(apiaries).values({
    ...data,
    status: "ACTIVE",
  });

  return { id: result[0].insertId };
}

export async function getApiariesByBeekeeper(beekeeperId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(apiaries).where(eq(apiaries.beekeeperId, beekeeperId));
}

export async function getAllApiaries() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(apiaries).orderBy(apiaries.createdAt);
}

export async function updateApiary(id: number, data: Partial<{
  name: string;
  description: string;
  address: string;
  city: string;
  region: string;
  country: string;
  coordinates: { lat: number; lng: number };
  numberOfHives: number;
  floralSources: string[];
  terrain: string;
  altitude: number;
  organicCertified: boolean;
  pesticideFree: boolean;
  photos: string[];
  status: "ACTIVE" | "INACTIVE" | "SEASONAL";
}>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(apiaries).set(data).where(eq(apiaries.id, id));
  return { success: true };
}

// ============================================
// Beekeeper Certification Functions
// ============================================

export async function createBeekeeperCertification(data: {
  beekeeperId: number;
  certificationType: "ORGANIC" | "BEEKEEPING_LICENSE" | "FOOD_SAFETY" | "QUALITY_ASSURANCE" | "TRAINING_CERTIFICATE" | "ASSOCIATION_MEMBERSHIP" | "OTHER";
  name: string;
  issuingAuthority: string;
  certificateNumber?: string;
  issueDate: Date;
  expiryDate?: Date;
  documentUrl?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(beekeeperCertifications).values({
    ...data,
    verificationStatus: "PENDING",
  });

  return { id: result[0].insertId };
}

export async function getCertificationsByBeekeeper(beekeeperId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(beekeeperCertifications).where(eq(beekeeperCertifications.beekeeperId, beekeeperId));
}

export async function updateCertificationStatus(id: number, status: "PENDING" | "VERIFIED" | "REJECTED", notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(beekeeperCertifications).set({
    verificationStatus: status,
    verificationNotes: notes,
  }).where(eq(beekeeperCertifications.id, id));

  return { success: true };
}


// ============================================
// Inventory Management Functions
// ============================================

export async function createInventory(data: {
  batchId: number;
  currentStock: string;
  availableStock: string;
  unitType?: "JARS" | "KG" | "LB" | "CASES";
  unitSize?: string;
  minimumStock?: string;
  reorderPoint?: string;
  maximumStock?: string;
  warehouseLocation?: string;
  storageZone?: string;
  expiryDate?: Date;
  lotNumber?: string;
  unitCost?: string;
  currency?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Determine initial status based on stock levels
  let status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" = "IN_STOCK";
  const current = parseFloat(data.currentStock);
  const minimum = parseFloat(data.minimumStock || "0");
  
  if (current <= 0) {
    status = "OUT_OF_STOCK";
  } else if (minimum > 0 && current <= minimum) {
    status = "LOW_STOCK";
  }

  const result = await db.insert(inventory).values({
    ...data,
    reservedStock: "0",
    status,
    lastStockCheck: new Date(),
    lastMovementAt: new Date(),
  });

  return { id: result[0].insertId };
}

export async function getInventoryByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(inventory).where(eq(inventory.batchId, batchId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllInventory() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventory).orderBy(inventory.updatedAt);
}

export async function getInventoryWithBatches() {
  const db = await getDb();
  if (!db) return [];

  // Get all inventory with batch info
  const inventoryList = await db.select().from(inventory);
  const batchList = await db.select().from(batches);
  
  // Join manually
  return inventoryList.map(inv => {
    const batch = batchList.find(b => b.id === inv.batchId);
    return {
      ...inv,
      batch: batch || null,
    };
  });
}

export async function updateInventory(id: number, data: Partial<{
  currentStock: string;
  reservedStock: string;
  availableStock: string;
  minimumStock: string;
  reorderPoint: string;
  maximumStock: string;
  warehouseLocation: string;
  storageZone: string;
  expiryDate: Date;
  lotNumber: string;
  unitCost: string;
  currency: string;
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "DISCONTINUED";
  lastStockCheck: Date;
  lastMovementAt: Date;
}>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(inventory).set(data).where(eq(inventory.id, id));
  return { success: true };
}

export async function getLowStockInventory() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventory).where(
    eq(inventory.status, "LOW_STOCK")
  );
}

export async function getOutOfStockInventory() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventory).where(
    eq(inventory.status, "OUT_OF_STOCK")
  );
}

// ============================================
// Inventory Movement Functions
// ============================================

export async function createInventoryMovement(data: {
  inventoryId: number;
  batchId: number;
  movementType: "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT" | "TRANSFER" | "RETURN" | "DAMAGE" | "EXPIRED" | "SAMPLE" | "RESERVED" | "UNRESERVED";
  quantity: string;
  previousStock: string;
  newStock: string;
  referenceType?: "ORDER" | "PURCHASE" | "TRANSFER" | "ADJUSTMENT" | "OTHER";
  referenceId?: string;
  reason?: string;
  notes?: string;
  fromLocation?: string;
  toLocation?: string;
  performedBy?: number;
  performedByName?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(inventoryMovements).values({
    ...data,
    movementDate: new Date(),
  });

  // Update inventory's lastMovementAt
  await db.update(inventory).set({
    lastMovementAt: new Date(),
  }).where(eq(inventory.id, data.inventoryId));

  return { id: result[0].insertId };
}

export async function getMovementsByInventory(inventoryId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventoryMovements)
    .where(eq(inventoryMovements.inventoryId, inventoryId))
    .orderBy(inventoryMovements.movementDate);
}

export async function getMovementsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventoryMovements)
    .where(eq(inventoryMovements.batchId, batchId))
    .orderBy(inventoryMovements.movementDate);
}

export async function getAllMovements() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventoryMovements).orderBy(inventoryMovements.movementDate);
}

export async function getRecentMovements(limit: number = 50) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventoryMovements)
    .orderBy(inventoryMovements.movementDate)
    .limit(limit);
}

// ============================================
// Inventory Alert Functions
// ============================================

export async function createInventoryAlert(data: {
  inventoryId: number;
  batchId: number;
  alertType: "LOW_STOCK" | "OUT_OF_STOCK" | "REORDER_POINT" | "EXPIRING_SOON" | "EXPIRED" | "OVERSTOCK";
  message: string;
  severity?: "INFO" | "WARNING" | "CRITICAL";
  thresholdValue?: string;
  currentValue?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(inventoryAlerts).values({
    ...data,
    status: "ACTIVE",
    notificationSent: false,
  });

  return { id: result[0].insertId };
}

export async function getActiveAlerts() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventoryAlerts)
    .where(eq(inventoryAlerts.status, "ACTIVE"))
    .orderBy(inventoryAlerts.createdAt);
}

export async function getAlertsByInventory(inventoryId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventoryAlerts)
    .where(eq(inventoryAlerts.inventoryId, inventoryId))
    .orderBy(inventoryAlerts.createdAt);
}

export async function acknowledgeAlert(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(inventoryAlerts).set({
    status: "ACKNOWLEDGED",
    acknowledgedBy: userId,
    acknowledgedAt: new Date(),
  }).where(eq(inventoryAlerts.id, id));

  return { success: true };
}

export async function resolveAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(inventoryAlerts).set({
    status: "RESOLVED",
    resolvedAt: new Date(),
  }).where(eq(inventoryAlerts.id, id));

  return { success: true };
}

export async function dismissAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(inventoryAlerts).set({
    status: "DISMISSED",
  }).where(eq(inventoryAlerts.id, id));

  return { success: true };
}

export async function getInventoryStats() {
  const db = await getDb();
  if (!db) return { total: 0, inStock: 0, lowStock: 0, outOfStock: 0, totalValue: 0 };

  const all = await db.select().from(inventory);
  
  const inStock = all.filter(i => i.status === "IN_STOCK").length;
  const lowStock = all.filter(i => i.status === "LOW_STOCK").length;
  const outOfStock = all.filter(i => i.status === "OUT_OF_STOCK").length;
  
  // Calculate total value
  let totalValue = 0;
  for (const item of all) {
    const stock = parseFloat(item.currentStock?.toString() || "0");
    const cost = parseFloat(item.unitCost?.toString() || "0");
    totalValue += stock * cost;
  }

  return {
    total: all.length,
    inStock,
    lowStock,
    outOfStock,
    totalValue,
  };
}

// Helper function to update inventory status based on stock levels
export async function updateInventoryStatus(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const inv = await db.select().from(inventory).where(eq(inventory.id, id)).limit(1);
  if (inv.length === 0) return;

  const item = inv[0];
  const current = parseFloat(item.currentStock?.toString() || "0");
  const minimum = parseFloat(item.minimumStock?.toString() || "0");
  const maximum = parseFloat(item.maximumStock?.toString() || "0");

  let status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "DISCONTINUED" = "IN_STOCK";
  
  if (current <= 0) {
    status = "OUT_OF_STOCK";
  } else if (minimum > 0 && current <= minimum) {
    status = "LOW_STOCK";
  }

  await db.update(inventory).set({ status }).where(eq(inventory.id, id));

  // Create alerts if needed
  if (status === "LOW_STOCK") {
    // Check if there's already an active low stock alert
    const existingAlerts = await db.select().from(inventoryAlerts)
      .where(and(
        eq(inventoryAlerts.inventoryId, id),
        eq(inventoryAlerts.alertType, "LOW_STOCK"),
        eq(inventoryAlerts.status, "ACTIVE")
      ));
    
    if (existingAlerts.length === 0) {
      await createInventoryAlert({
        inventoryId: id,
        batchId: item.batchId,
        alertType: "LOW_STOCK",
        message: `Stock level (${current}) is below minimum threshold (${minimum})`,
        severity: "WARNING",
        thresholdValue: minimum.toString(),
        currentValue: current.toString(),
      });
    }
  } else if (status === "OUT_OF_STOCK") {
    const existingAlerts = await db.select().from(inventoryAlerts)
      .where(and(
        eq(inventoryAlerts.inventoryId, id),
        eq(inventoryAlerts.alertType, "OUT_OF_STOCK"),
        eq(inventoryAlerts.status, "ACTIVE")
      ));
    
    if (existingAlerts.length === 0) {
      await createInventoryAlert({
        inventoryId: id,
        batchId: item.batchId,
        alertType: "OUT_OF_STOCK",
        message: `Batch is out of stock`,
        severity: "CRITICAL",
        currentValue: "0",
      });
    }
  }

  return { status };
}


// ============================================
// Warehouse Management Functions
// ============================================

// Warehouse CRUD
export async function createWarehouse(data: InsertWarehouse) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(warehouses).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getWarehouseById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getWarehouseByCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(warehouses).where(eq(warehouses.code, code)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllWarehouses() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(warehouses).orderBy(warehouses.name);
}

export async function getActiveWarehouses() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(warehouses).where(eq(warehouses.status, "ACTIVE")).orderBy(warehouses.name);
}

export async function updateWarehouse(id: number, data: Partial<InsertWarehouse>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(warehouses).set(data).where(eq(warehouses.id, id));
  return { success: true };
}

export async function deleteWarehouse(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(warehouses).where(eq(warehouses.id, id));
  return { success: true };
}

// Storage Zone CRUD
export async function createStorageZone(data: InsertStorageZone) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(storageZones).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getStorageZoneById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(storageZones).where(eq(storageZones.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getZonesByWarehouse(warehouseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(storageZones).where(eq(storageZones.warehouseId, warehouseId)).orderBy(storageZones.code);
}

export async function getAllStorageZones() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(storageZones).orderBy(storageZones.code);
}

export async function updateStorageZone(id: number, data: Partial<InsertStorageZone>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(storageZones).set(data).where(eq(storageZones.id, id));
  return { success: true };
}

export async function deleteStorageZone(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(storageZones).where(eq(storageZones.id, id));
  return { success: true };
}

// Storage Bin CRUD
export async function createStorageBin(data: InsertStorageBin) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(storageBins).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getStorageBinById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(storageBins).where(eq(storageBins.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getBinsByZone(zoneId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(storageBins).where(eq(storageBins.zoneId, zoneId)).orderBy(storageBins.binCode);
}

export async function getBinsByWarehouse(warehouseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(storageBins).where(eq(storageBins.warehouseId, warehouseId)).orderBy(storageBins.binCode);
}

export async function getAvailableBins(warehouseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(storageBins)
    .where(and(
      eq(storageBins.warehouseId, warehouseId),
      eq(storageBins.status, "AVAILABLE")
    ))
    .orderBy(storageBins.binCode);
}

export async function updateStorageBin(id: number, data: Partial<InsertStorageBin>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(storageBins).set(data).where(eq(storageBins.id, id));
  return { success: true };
}

export async function deleteStorageBin(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(storageBins).where(eq(storageBins.id, id));
  return { success: true };
}

// Warehouse Transfer CRUD
export async function createWarehouseTransfer(data: InsertWarehouseTransfer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(warehouseTransfers).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getWarehouseTransferById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(warehouseTransfers).where(eq(warehouseTransfers.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getWarehouseTransferByNumber(transferNumber: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(warehouseTransfers).where(eq(warehouseTransfers.transferNumber, transferNumber)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllWarehouseTransfers() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(warehouseTransfers).orderBy(warehouseTransfers.requestedAt);
}

export async function getTransfersByWarehouse(warehouseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(warehouseTransfers)
    .where(
      eq(warehouseTransfers.fromWarehouseId, warehouseId)
    )
    .orderBy(warehouseTransfers.requestedAt);
}

export async function getPendingTransfers() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(warehouseTransfers)
    .where(eq(warehouseTransfers.status, "PENDING"))
    .orderBy(warehouseTransfers.requestedAt);
}

export async function getInTransitTransfers() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(warehouseTransfers)
    .where(eq(warehouseTransfers.status, "IN_TRANSIT"))
    .orderBy(warehouseTransfers.requestedAt);
}

export async function updateWarehouseTransfer(id: number, data: Partial<InsertWarehouseTransfer>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(warehouseTransfers).set(data).where(eq(warehouseTransfers.id, id));
  return { success: true };
}

export async function deleteWarehouseTransfer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(warehouseTransfers).where(eq(warehouseTransfers.id, id));
  return { success: true };
}

// Inventory Location CRUD
export async function createInventoryLocation(data: InsertInventoryLocation) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(inventoryLocations).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getInventoryLocationById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(inventoryLocations).where(eq(inventoryLocations.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getLocationsByInventory(inventoryId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(inventoryLocations).where(eq(inventoryLocations.inventoryId, inventoryId));
}

export async function getLocationsByWarehouse(warehouseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(inventoryLocations).where(eq(inventoryLocations.warehouseId, warehouseId));
}

export async function getLocationsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(inventoryLocations).where(eq(inventoryLocations.batchId, batchId));
}

export async function updateInventoryLocation(id: number, data: Partial<InsertInventoryLocation>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(inventoryLocations).set(data).where(eq(inventoryLocations.id, id));
  return { success: true };
}

export async function deleteInventoryLocation(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(inventoryLocations).where(eq(inventoryLocations.id, id));
  return { success: true };
}

// Warehouse Statistics
export async function getWarehouseStats(warehouseId: number) {
  const db = await getDb();
  if (!db) return { totalZones: 0, totalBins: 0, occupiedBins: 0, availableBins: 0, utilizationPercent: 0 };
  
  const zones = await db.select().from(storageZones).where(eq(storageZones.warehouseId, warehouseId));
  const bins = await db.select().from(storageBins).where(eq(storageBins.warehouseId, warehouseId));
  
  const occupiedBins = bins.filter(b => b.status === "OCCUPIED").length;
  const availableBins = bins.filter(b => b.status === "AVAILABLE").length;
  const utilizationPercent = bins.length > 0 ? (occupiedBins / bins.length) * 100 : 0;
  
  return {
    totalZones: zones.length,
    totalBins: bins.length,
    occupiedBins,
    availableBins,
    utilizationPercent: Math.round(utilizationPercent * 10) / 10,
  };
}

export async function getAllWarehouseStats() {
  const db = await getDb();
  if (!db) return [];
  
  const allWarehouses = await db.select().from(warehouses);
  const stats = [];
  
  for (const wh of allWarehouses) {
    const whStats = await getWarehouseStats(wh.id);
    stats.push({
      warehouse: wh,
      ...whStats,
    });
  }
  
  return stats;
}

// Update warehouse capacity
export async function updateWarehouseCapacity(warehouseId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const locations = await db.select().from(inventoryLocations).where(eq(inventoryLocations.warehouseId, warehouseId));
  
  let usedCapacity = 0;
  for (const loc of locations) {
    usedCapacity += parseFloat(loc.quantity?.toString() || "0");
  }
  
  await db.update(warehouses).set({ usedCapacity: usedCapacity.toString() }).where(eq(warehouses.id, warehouseId));
  
  return { usedCapacity };
}


// ============================================
// Reorder Configuration Functions
// ============================================

export async function createReorderConfig(data: InsertReorderConfig) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(reorderConfigs).values(data);
  return data;
}

export async function getReorderConfigById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(reorderConfigs).where(eq(reorderConfigs.id, id));
  return result[0] || null;
}

export async function getReorderConfigByInventory(inventoryId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(reorderConfigs).where(eq(reorderConfigs.inventoryId, inventoryId));
  return result[0] || null;
}

export async function getAllReorderConfigs() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reorderConfigs);
}

export async function getActiveReorderConfigs() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reorderConfigs).where(eq(reorderConfigs.isActive, true));
}

export async function updateReorderConfig(id: number, data: Partial<InsertReorderConfig>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderConfigs).set(data).where(eq(reorderConfigs.id, id));
}

export async function deleteReorderConfig(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(reorderConfigs).where(eq(reorderConfigs.id, id));
}

// ============================================
// Reorder Alert Functions
// ============================================

export async function createReorderAlert(data: InsertReorderAlert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(reorderAlerts).values(data);
  return data;
}

export async function getReorderAlertById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(reorderAlerts).where(eq(reorderAlerts.id, id));
  return result[0] || null;
}

export async function getReorderAlertByNumber(alertNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(reorderAlerts).where(eq(reorderAlerts.alertNumber, alertNumber));
  return result[0] || null;
}

export async function getAllReorderAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reorderAlerts);
}

export async function getPendingReorderAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reorderAlerts).where(eq(reorderAlerts.status, "PENDING"));
}

export async function getActiveReorderAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reorderAlerts).where(
    and(
      eq(reorderAlerts.status, "PENDING"),
    )
  );
}

export async function getReorderAlertsByInventory(inventoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reorderAlerts).where(eq(reorderAlerts.inventoryId, inventoryId));
}

export async function updateReorderAlert(id: number, data: Partial<InsertReorderAlert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderAlerts).set(data).where(eq(reorderAlerts.id, id));
}

export async function acknowledgeReorderAlert(id: number, userId: number, userName: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderAlerts).set({
    status: "ACKNOWLEDGED",
    acknowledgedBy: userId,
    acknowledgedByName: userName,
    acknowledgedAt: new Date(),
  }).where(eq(reorderAlerts.id, id));
}

export async function markReorderAlertOrdered(id: number, userId: number, userName: string, orderReference?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderAlerts).set({
    status: "ORDERED",
    orderedBy: userId,
    orderedByName: userName,
    orderedAt: new Date(),
    orderReference,
  }).where(eq(reorderAlerts.id, id));
}

export async function resolveReorderAlert(id: number, notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderAlerts).set({
    status: "RECEIVED",
    resolvedAt: new Date(),
    resolutionNotes: notes,
  }).where(eq(reorderAlerts.id, id));
}

export async function snoozeReorderAlert(id: number, snoozeUntil: Date, reason?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderAlerts).set({
    status: "SNOOZED",
    snoozedUntil: snoozeUntil,
    snoozeReason: reason,
  }).where(eq(reorderAlerts.id, id));
}

export async function dismissReorderAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(reorderAlerts).set({
    status: "DISMISSED",
  }).where(eq(reorderAlerts.id, id));
}

// ============================================
// Pick List Functions
// ============================================

export async function createPickList(data: InsertPickList) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(pickLists).values(data);
  return data;
}

export async function getPickListById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(pickLists).where(eq(pickLists.id, id));
  return result[0] || null;
}

export async function getPickListByNumber(pickListNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(pickLists).where(eq(pickLists.pickListNumber, pickListNumber));
  return result[0] || null;
}

export async function getAllPickLists() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickLists);
}

export async function getPendingPickLists() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickLists).where(eq(pickLists.status, "PENDING"));
}

export async function getPickListsByAssignee(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickLists).where(eq(pickLists.assignedTo, userId));
}

export async function getPickListsByWarehouse(warehouseId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickLists).where(eq(pickLists.warehouseId, warehouseId));
}

export async function getInProgressPickLists() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickLists).where(eq(pickLists.status, "IN_PROGRESS"));
}

export async function updatePickList(id: number, data: Partial<InsertPickList>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickLists).set(data).where(eq(pickLists.id, id));
}

export async function assignPickList(id: number, userId: number, userName: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickLists).set({
    assignedTo: userId,
    assignedToName: userName,
    assignedAt: new Date(),
    status: "ASSIGNED",
  }).where(eq(pickLists.id, id));
}

export async function startPickList(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickLists).set({
    status: "IN_PROGRESS",
    startedAt: new Date(),
  }).where(eq(pickLists.id, id));
}

export async function completePickList(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickLists).set({
    status: "COMPLETED",
    completedAt: new Date(),
  }).where(eq(pickLists.id, id));
}

export async function cancelPickList(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickLists).set({
    status: "CANCELLED",
  }).where(eq(pickLists.id, id));
}

// ============================================
// Pick List Item Functions
// ============================================

export async function createPickListItem(data: InsertPickListItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(pickListItems).values(data);
  return data;
}

export async function getPickListItemById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(pickListItems).where(eq(pickListItems.id, id));
  return result[0] || null;
}

export async function getItemsByPickList(pickListId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickListItems).where(eq(pickListItems.pickListId, pickListId));
}

export async function updatePickListItem(id: number, data: Partial<InsertPickListItem>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickListItems).set(data).where(eq(pickListItems.id, id));
}

export async function markItemPicked(id: number, pickedQuantity: string, scannedBarcode?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickListItems).set({
    status: "PICKED",
    pickedQuantity,
    scannedBarcode,
    pickedAt: new Date(),
    verifiedAt: new Date(),
  }).where(eq(pickListItems.id, id));
}

export async function markItemPartial(id: number, pickedQuantity: string, notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickListItems).set({
    status: "PARTIAL",
    pickedQuantity,
    pickerNotes: notes,
    pickedAt: new Date(),
  }).where(eq(pickListItems.id, id));
}

export async function markItemUnavailable(id: number, reason: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickListItems).set({
    status: "UNAVAILABLE",
    unavailableReason: reason,
  }).where(eq(pickListItems.id, id));
}

export async function skipPickListItem(id: number, notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickListItems).set({
    status: "SKIPPED",
    pickerNotes: notes,
  }).where(eq(pickListItems.id, id));
}

// ============================================
// Picker Performance Functions
// ============================================

export async function recordPickerPerformance(data: InsertPickerPerformance) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(pickerPerformance).values(data);
  return data;
}

export async function getPickerPerformanceByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickerPerformance).where(eq(pickerPerformance.userId, userId));
}

export async function getAllPickerPerformance() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pickerPerformance);
}

export async function updatePickerPerformance(id: number, data: Partial<InsertPickerPerformance>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pickerPerformance).set(data).where(eq(pickerPerformance.id, id));
}

// ============================================
// Notification Functions
// ============================================

export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(notifications).values(data);
  return data;
}

export async function getNotificationById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(notifications).where(eq(notifications.id, id));
  return result[0] || null;
}

export async function getNotificationsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notifications).where(eq(notifications.userId, userId));
}

export async function getUnreadNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notifications).where(
    and(
      eq(notifications.userId, userId),
      eq(notifications.isRead, false)
    )
  );
}

export async function markNotificationRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(notifications).set({
    isRead: true,
    readAt: new Date(),
  }).where(eq(notifications.id, id));
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(notifications).set({
    isRead: true,
    readAt: new Date(),
  }).where(
    and(
      eq(notifications.userId, userId),
      eq(notifications.isRead, false)
    )
  );
}

export async function deleteNotification(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(notifications).where(eq(notifications.id, id));
}

export async function deleteOldNotifications(userId: number, daysOld: number = 30) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  await db.delete(notifications).where(
    and(
      eq(notifications.userId, userId),
      lte(notifications.createdAt, cutoffDate)
    )
  );
}


// ============================================
// Expiration Alert Functions
// ============================================

export async function createExpirationAlert(data: InsertExpirationAlert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(expirationAlerts).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getExpirationAlertById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(expirationAlerts).where(eq(expirationAlerts.id, id));
  return result[0] || null;
}

export async function getExpirationAlertsByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(expirationAlerts).where(eq(expirationAlerts.batchId, batchId));
}

export async function getAllExpirationAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(expirationAlerts);
}

export async function getActiveExpirationAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(expirationAlerts).where(
    and(
      eq(expirationAlerts.status, "PENDING"),
    )
  );
}

export async function updateExpirationAlert(id: number, data: Partial<InsertExpirationAlert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(expirationAlerts).set(data).where(eq(expirationAlerts.id, id));
}

export async function acknowledgeExpirationAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(expirationAlerts).set({
    status: "ACKNOWLEDGED",
  }).where(eq(expirationAlerts.id, id));
}

export async function quarantineExpirationAlert(id: number, userId: number, userName: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(expirationAlerts).set({
    status: "QUARANTINED",
    actionTaken: "Batch moved to quarantine",
    actionTakenBy: userId,
    actionTakenByName: userName,
    actionTakenAt: new Date(),
  }).where(eq(expirationAlerts.id, id));
}

export async function disposeExpirationAlert(id: number, userId: number, userName: string, notes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(expirationAlerts).set({
    status: "DISPOSED",
    actionTaken: notes || "Batch disposed/written off",
    actionTakenBy: userId,
    actionTakenByName: userName,
    actionTakenAt: new Date(),
  }).where(eq(expirationAlerts.id, id));
}

// Expiration Config Functions
export async function createExpirationConfig(data: InsertExpirationConfig) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(expirationConfigs).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getExpirationConfigByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(expirationConfigs).where(eq(expirationConfigs.batchId, batchId));
  return result[0] || null;
}

export async function updateExpirationConfig(id: number, data: Partial<InsertExpirationConfig>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(expirationConfigs).set(data).where(eq(expirationConfigs.id, id));
}

export async function getAllExpirationConfigs() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(expirationConfigs);
}

// Get batches expiring within N days
export async function getBatchesExpiringWithin(days: number) {
  const db = await getDb();
  if (!db) return [];
  
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return await db.select().from(batches).where(
    and(
      isNotNull(batches.expiryDate),
      lte(batches.expiryDate, futureDate),
      gte(batches.expiryDate, new Date())
    )
  );
}

// Get expired batches
export async function getExpiredBatches() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(batches).where(
    and(
      isNotNull(batches.expiryDate),
      lte(batches.expiryDate, new Date())
    )
  );
}

// ============================================
// Sales Order Functions
// ============================================

export async function createSalesOrder(data: InsertSalesOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(salesOrders).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getSalesOrderById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(salesOrders).where(eq(salesOrders.id, id));
  return result[0] || null;
}

export async function getSalesOrderByNumber(orderNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(salesOrders).where(eq(salesOrders.orderNumber, orderNumber));
  return result[0] || null;
}

export async function getAllSalesOrders() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(salesOrders);
}

export async function getPendingSalesOrders() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(salesOrders).where(
    eq(salesOrders.status, "CONFIRMED")
  );
}

export async function updateSalesOrder(id: number, data: Partial<InsertSalesOrder>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(salesOrders).set(data).where(eq(salesOrders.id, id));
}

export async function deleteSalesOrder(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Delete items first
  await db.delete(salesOrderItems).where(eq(salesOrderItems.orderId, id));
  await db.delete(salesOrders).where(eq(salesOrders.id, id));
}

// Sales Order Items
export async function createSalesOrderItem(data: InsertSalesOrderItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(salesOrderItems).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getSalesOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(salesOrderItems).where(eq(salesOrderItems.orderId, orderId));
}

export async function updateSalesOrderItem(id: number, data: Partial<InsertSalesOrderItem>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(salesOrderItems).set(data).where(eq(salesOrderItems.id, id));
}

export async function deleteSalesOrderItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(salesOrderItems).where(eq(salesOrderItems.id, id));
}

// Get order with items
export async function getSalesOrderWithItems(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const order = await getSalesOrderById(id);
  if (!order) return null;
  
  const items = await getSalesOrderItems(id);
  return { ...order, items };
}

// ============================================
// Push Subscription Functions
// ============================================

export async function createPushSubscription(data: InsertPushSubscription) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(pushSubscriptions).values(data);
  return { id: result[0].insertId, ...data };
}

export async function getPushSubscriptionsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pushSubscriptions).where(
    and(
      eq(pushSubscriptions.userId, userId),
      eq(pushSubscriptions.isActive, true)
    )
  );
}

export async function getAllActivePushSubscriptions() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.isActive, true));
}

export async function getPushSubscriptionByEndpoint(endpoint: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
  return result[0] || null;
}

export async function updatePushSubscription(id: number, data: Partial<InsertPushSubscription>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pushSubscriptions).set(data).where(eq(pushSubscriptions.id, id));
}

export async function deactivatePushSubscription(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(pushSubscriptions).set({ isActive: false }).where(eq(pushSubscriptions.id, id));
}

export async function deletePushSubscription(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, id));
}

// Update batch expiry date
export async function updateBatchExpiry(batchId: number, expiryDate: Date, shelfLifeDays?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const updateData: { expiryDate: Date; shelfLifeDays?: number } = { expiryDate };
  if (shelfLifeDays !== undefined) {
    updateData.shelfLifeDays = shelfLifeDays;
  }
  await db.update(batches).set(updateData).where(eq(batches.id, batchId));
}

// Get batches with expiry info
export async function getBatchesWithExpiry() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(batches).where(isNotNull(batches.expiryDate));
}
