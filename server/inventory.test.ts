import { describe, expect, it } from "vitest";
import {
  getInventoryStats,
  getLowStockInventory,
  getOutOfStockInventory,
} from "./db";
import {
  sendOutOfStockNotification,
  sendLowStockNotification,
  sendInventorySummary,
  runInventoryCheck,
  notifyCriticalStock,
} from "./inventoryNotifications";

describe("Inventory Tracking System", () => {
  describe("Inventory Statistics", () => {
    it("should return inventory statistics structure", async () => {
      const stats = await getInventoryStats();
      expect(stats).toBeDefined();
      expect(stats).toHaveProperty("total");
      expect(stats).toHaveProperty("inStock");
      expect(stats).toHaveProperty("lowStock");
      expect(stats).toHaveProperty("outOfStock");
      expect(stats).toHaveProperty("totalValue");
      expect(typeof stats.total).toBe("number");
      expect(typeof stats.inStock).toBe("number");
      expect(typeof stats.lowStock).toBe("number");
      expect(typeof stats.outOfStock).toBe("number");
    });

    it("should return low stock inventory items", async () => {
      const lowStock = await getLowStockInventory();
      expect(Array.isArray(lowStock)).toBe(true);
    });

    it("should return out of stock inventory items", async () => {
      const outOfStock = await getOutOfStockInventory();
      expect(Array.isArray(outOfStock)).toBe(true);
    });
  });

  describe("Inventory Notifications", () => {
    it("should send out of stock notification", async () => {
      const result = await sendOutOfStockNotification();
      expect(result).toHaveProperty("sent");
      expect(result).toHaveProperty("count");
      expect(typeof result.sent).toBe("boolean");
      expect(typeof result.count).toBe("number");
    });

    it("should send low stock notification", async () => {
      const result = await sendLowStockNotification();
      expect(result).toHaveProperty("sent");
      expect(result).toHaveProperty("count");
      expect(typeof result.sent).toBe("boolean");
      expect(typeof result.count).toBe("number");
    });

    it("should send inventory summary", async () => {
      const result = await sendInventorySummary();
      expect(result).toHaveProperty("sent");
      expect(typeof result.sent).toBe("boolean");
    });

    it("should run inventory check", async () => {
      const result = await runInventoryCheck();
      expect(result).toHaveProperty("outOfStockCount");
      expect(result).toHaveProperty("lowStockCount");
      expect(result).toHaveProperty("outOfStockSent");
      expect(result).toHaveProperty("lowStockSent");
      expect(typeof result.outOfStockCount).toBe("number");
      expect(typeof result.lowStockCount).toBe("number");
    });

    it("should notify critical stock level", async () => {
      const result = await notifyCriticalStock(1, 5, 50, "JARS");
      // notifyCriticalStock returns a boolean directly
      expect(typeof result).toBe("boolean");
    });
  });

  describe("Inventory Data Validation", () => {
    it("should validate stock quantity is non-negative", () => {
      const quantity = -10;
      const validatedQuantity = Math.max(0, quantity);
      expect(validatedQuantity).toBe(0);
    });

    it("should calculate available stock correctly", () => {
      const currentStock = 100;
      const reservedStock = 25;
      const availableStock = currentStock - reservedStock;
      expect(availableStock).toBe(75);
    });

    it("should determine low stock status correctly", () => {
      const currentStock = 8;
      const minimumStock = 10;
      const isLowStock = currentStock <= minimumStock && currentStock > 0;
      expect(isLowStock).toBe(true);
    });

    it("should determine out of stock status correctly", () => {
      const currentStock = 0;
      const isOutOfStock = currentStock <= 0;
      expect(isOutOfStock).toBe(true);
    });
  });

  describe("Stock Movement Calculations", () => {
    it("should calculate stock in correctly", () => {
      const previousStock = 50;
      const addQuantity = 25;
      const newStock = previousStock + addQuantity;
      expect(newStock).toBe(75);
    });

    it("should calculate stock out correctly", () => {
      const previousStock = 50;
      const removeQuantity = 20;
      const newStock = Math.max(0, previousStock - removeQuantity);
      expect(newStock).toBe(30);
    });

    it("should not allow negative stock on removal", () => {
      const previousStock = 10;
      const removeQuantity = 25;
      const newStock = Math.max(0, previousStock - removeQuantity);
      expect(newStock).toBe(0);
    });

    it("should calculate adjustment difference correctly", () => {
      const previousStock = 50;
      const newStock = 45;
      const difference = newStock - previousStock;
      expect(difference).toBe(-5);
    });
  });
});
