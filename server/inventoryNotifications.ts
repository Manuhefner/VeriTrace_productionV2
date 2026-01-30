import { notifyOwner } from "./_core/notification";
import { 
  getLowStockInventory, 
  getOutOfStockInventory, 
  getInventoryStats,
  createInventoryAlert,
  getInventoryWithBatches
} from "./db";

interface InventoryItem {
  id: number;
  batchId: number;
  currentStock: string | null;
  minimumStock: string | null;
  unitType: string;
  warehouseLocation: string | null;
  batch?: {
    batchNumber: string;
    floralType: string | null;
  } | null;
}

/**
 * Send notification for critical out-of-stock items
 */
export async function sendOutOfStockNotification(): Promise<{ sent: boolean; count: number }> {
  const outOfStock = await getOutOfStockInventory();
  
  if (!outOfStock || outOfStock.length === 0) {
    return { sent: false, count: 0 };
  }

  const itemsList = outOfStock.map((item: InventoryItem) => 
    `• Batch #${item.batchId} - ${item.warehouseLocation || 'Unknown location'}`
  ).join('\n');

  const content = `
🚨 CRITICAL: Out of Stock Alert

${outOfStock.length} item(s) are currently out of stock and require immediate attention:

${itemsList}

Please restock these items as soon as possible to avoid supply chain disruptions.

---
VeriTrace Inventory Management System
  `.trim();

  const sent = await notifyOwner({
    title: `🚨 Out of Stock Alert: ${outOfStock.length} Items`,
    content
  });

  // Create alerts for each out-of-stock item
  for (const item of outOfStock) {
    await createInventoryAlert({
      inventoryId: item.id,
      batchId: item.batchId,
      alertType: "OUT_OF_STOCK",
      message: `Batch #${item.batchId} is out of stock`,
      severity: "CRITICAL"
    });
  }

  return { sent, count: outOfStock.length };
}

/**
 * Send notification for low stock items
 */
export async function sendLowStockNotification(): Promise<{ sent: boolean; count: number }> {
  const lowStock = await getLowStockInventory();
  
  if (!lowStock || lowStock.length === 0) {
    return { sent: false, count: 0 };
  }

  const itemsList = lowStock.map((item: InventoryItem) => {
    const current = parseFloat(item.currentStock?.toString() || "0");
    const minimum = parseFloat(item.minimumStock?.toString() || "0");
    return `• Batch #${item.batchId}: ${current} ${item.unitType} (min: ${minimum})`;
  }).join('\n');

  const content = `
⚠️ Low Stock Warning

${lowStock.length} item(s) are below minimum stock levels:

${itemsList}

Consider reordering these items to maintain optimal inventory levels.

---
VeriTrace Inventory Management System
  `.trim();

  const sent = await notifyOwner({
    title: `⚠️ Low Stock Warning: ${lowStock.length} Items`,
    content
  });

  // Create alerts for each low-stock item
  for (const item of lowStock) {
    await createInventoryAlert({
      inventoryId: item.id,
      batchId: item.batchId,
      alertType: "LOW_STOCK",
      message: `Batch #${item.batchId} is below minimum stock level`,
      severity: "WARNING"
    });
  }

  return { sent, count: lowStock.length };
}

/**
 * Send daily inventory summary notification
 */
export async function sendInventorySummary(): Promise<{ sent: boolean; stats: Record<string, number> }> {
  const stats = await getInventoryStats();
  const inventory = await getInventoryWithBatches();
  
  // Calculate total value
  let totalValue = 0;
  if (inventory) {
    for (const item of inventory) {
      const stock = parseFloat(item.currentStock?.toString() || "0");
      const cost = parseFloat(item.unitCost?.toString() || "0");
      totalValue += stock * cost;
    }
  }

  const content = `
📊 Daily Inventory Summary

**Stock Status:**
• Total Items: ${stats?.total || 0}
• In Stock: ${stats?.inStock || 0}
• Low Stock: ${stats?.lowStock || 0}
• Out of Stock: ${stats?.outOfStock || 0}

**Inventory Value:**
• Total Value: €${totalValue.toLocaleString()}

${(stats?.lowStock || 0) > 0 ? `\n⚠️ ${stats?.lowStock} items need restocking` : '✅ All items at healthy stock levels'}
${(stats?.outOfStock || 0) > 0 ? `\n🚨 ${stats?.outOfStock} items are out of stock!` : ''}

---
VeriTrace Inventory Management System
  `.trim();

  const sent = await notifyOwner({
    title: `📊 Daily Inventory Summary - ${new Date().toLocaleDateString()}`,
    content
  });

  return { 
    sent, 
    stats: {
      total: stats?.total || 0,
      inStock: stats?.inStock || 0,
      lowStock: stats?.lowStock || 0,
      outOfStock: stats?.outOfStock || 0,
      totalValue
    }
  };
}

/**
 * Run complete inventory check and send appropriate notifications
 */
export async function runInventoryCheck(): Promise<{
  outOfStockSent: boolean;
  lowStockSent: boolean;
  outOfStockCount: number;
  lowStockCount: number;
}> {
  const outOfStockResult = await sendOutOfStockNotification();
  const lowStockResult = await sendLowStockNotification();

  return {
    outOfStockSent: outOfStockResult.sent,
    lowStockSent: lowStockResult.sent,
    outOfStockCount: outOfStockResult.count,
    lowStockCount: lowStockResult.count
  };
}

/**
 * Send notification when stock is added
 */
export async function notifyStockAdded(
  batchId: number,
  quantity: number,
  unitType: string,
  newTotal: number
): Promise<boolean> {
  const content = `
📦 Stock Added

Batch #${batchId} has received new stock:
• Quantity Added: ${quantity} ${unitType}
• New Total: ${newTotal} ${unitType}

---
VeriTrace Inventory Management System
  `.trim();

  return notifyOwner({
    title: `📦 Stock Added: Batch #${batchId}`,
    content
  });
}

/**
 * Send notification when stock reaches critical level
 */
export async function notifyCriticalStock(
  batchId: number,
  currentStock: number,
  minimumStock: number,
  unitType: string
): Promise<boolean> {
  const content = `
🚨 Critical Stock Level

Batch #${batchId} has reached critical stock level:
• Current Stock: ${currentStock} ${unitType}
• Minimum Required: ${minimumStock} ${unitType}
• Deficit: ${minimumStock - currentStock} ${unitType}

Immediate restocking is recommended.

---
VeriTrace Inventory Management System
  `.trim();

  return notifyOwner({
    title: `🚨 Critical Stock: Batch #${batchId}`,
    content
  });
}
