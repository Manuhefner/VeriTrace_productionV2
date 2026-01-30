import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock data for testing forecasting algorithms
const mockMovements = [
  { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-01") },
  { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "15", movementDate: new Date("2025-12-05") },
  { id: 3, batchId: 1, movementType: "STOCK_OUT", quantity: "12", movementDate: new Date("2025-12-10") },
  { id: 4, batchId: 1, movementType: "STOCK_OUT", quantity: "18", movementDate: new Date("2025-12-15") },
  { id: 5, batchId: 1, movementType: "STOCK_OUT", quantity: "20", movementDate: new Date("2025-12-20") },
  { id: 6, batchId: 1, movementType: "STOCK_IN", quantity: "100", movementDate: new Date("2025-12-01") },
];

// Helper functions that mirror the forecasting logic
function calculateDailyConsumption(movements: typeof mockMovements, days: number = 30): number {
  const outMovements = movements.filter(m => 
    m.movementType === "STOCK_OUT" || 
    m.movementType === "DAMAGE" || 
    m.movementType === "EXPIRED" ||
    m.movementType === "SAMPLE"
  );
  
  if (outMovements.length === 0) return 0;
  
  const totalOut = outMovements.reduce((sum, m) => sum + parseFloat(m.quantity?.toString() || "0"), 0);
  
  const dates = outMovements.map(m => new Date(m.movementDate).getTime());
  const minDate = Math.min(...dates);
  const maxDate = Math.max(...dates);
  const actualDays = Math.max(1, (maxDate - minDate) / (1000 * 60 * 60 * 24));
  
  return totalOut / Math.min(actualDays, days);
}

function predictStockDepletion(
  currentStock: number,
  dailyConsumption: number,
  safetyStock: number = 0
): { daysUntilDepletion: number; depletionDate: Date; confidence: number } {
  if (dailyConsumption <= 0) {
    return {
      daysUntilDepletion: Infinity,
      depletionDate: new Date("2099-12-31"),
      confidence: 0,
    };
  }
  
  const effectiveStock = Math.max(0, currentStock - safetyStock);
  const daysUntilDepletion = Math.floor(effectiveStock / dailyConsumption);
  
  const depletionDate = new Date();
  depletionDate.setDate(depletionDate.getDate() + daysUntilDepletion);
  
  const confidence = Math.min(95, 50 + (daysUntilDepletion > 7 ? 20 : 0) + (dailyConsumption > 0 ? 25 : 0));
  
  return {
    daysUntilDepletion,
    depletionDate,
    confidence,
  };
}

function calculateReorderPoint(
  dailyConsumption: number,
  leadTimeDays: number = 7,
  safetyStockDays: number = 3
): number {
  return dailyConsumption * (leadTimeDays + safetyStockDays);
}

function analyzeTrend(movements: typeof mockMovements): { 
  trend: "increasing" | "decreasing" | "stable"; 
  changePercent: number;
  periodComparison: { current: number; previous: number };
} {
  const outMovements = movements
    .filter(m => m.movementType === "STOCK_OUT")
    .sort((a, b) => new Date(a.movementDate).getTime() - new Date(b.movementDate).getTime());
  
  if (outMovements.length < 2) {
    return { trend: "stable", changePercent: 0, periodComparison: { current: 0, previous: 0 } };
  }
  
  const midPoint = Math.floor(outMovements.length / 2);
  const firstHalf = outMovements.slice(0, midPoint);
  const secondHalf = outMovements.slice(midPoint);
  
  const firstHalfTotal = firstHalf.reduce((sum, m) => sum + parseFloat(m.quantity?.toString() || "0"), 0);
  const secondHalfTotal = secondHalf.reduce((sum, m) => sum + parseFloat(m.quantity?.toString() || "0"), 0);
  
  const changePercent = firstHalfTotal > 0 
    ? ((secondHalfTotal - firstHalfTotal) / firstHalfTotal) * 100 
    : 0;
  
  let trend: "increasing" | "decreasing" | "stable" = "stable";
  if (changePercent > 10) trend = "increasing";
  else if (changePercent < -10) trend = "decreasing";
  
  return {
    trend,
    changePercent: Math.round(changePercent * 10) / 10,
    periodComparison: {
      current: secondHalfTotal,
      previous: firstHalfTotal,
    },
  };
}

describe("Forecasting Functions", () => {
  describe("calculateDailyConsumption", () => {
    it("should calculate daily consumption from stock out movements", () => {
      const rate = calculateDailyConsumption(mockMovements, 30);
      expect(rate).toBeGreaterThan(0);
    });

    it("should return 0 when no outbound movements exist", () => {
      const inboundOnly = [
        { id: 1, batchId: 1, movementType: "STOCK_IN", quantity: "100", movementDate: new Date() },
      ];
      const rate = calculateDailyConsumption(inboundOnly, 30);
      expect(rate).toBe(0);
    });

    it("should handle empty movements array", () => {
      const rate = calculateDailyConsumption([], 30);
      expect(rate).toBe(0);
    });

    it("should include damage and expired movements in consumption", () => {
      const mixedMovements = [
        { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-01") },
        { id: 2, batchId: 1, movementType: "DAMAGE", quantity: "5", movementDate: new Date("2025-12-05") },
        { id: 3, batchId: 1, movementType: "EXPIRED", quantity: "3", movementDate: new Date("2025-12-10") },
      ];
      const rate = calculateDailyConsumption(mixedMovements, 30);
      expect(rate).toBeGreaterThan(0);
    });
  });

  describe("predictStockDepletion", () => {
    it("should predict depletion date based on consumption rate", () => {
      const result = predictStockDepletion(100, 5);
      expect(result.daysUntilDepletion).toBe(20);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it("should return infinity when no consumption", () => {
      const result = predictStockDepletion(100, 0);
      expect(result.daysUntilDepletion).toBe(Infinity);
      expect(result.confidence).toBe(0);
    });

    it("should account for safety stock", () => {
      const withoutSafety = predictStockDepletion(100, 5, 0);
      const withSafety = predictStockDepletion(100, 5, 20);
      expect(withSafety.daysUntilDepletion).toBeLessThan(withoutSafety.daysUntilDepletion);
    });

    it("should handle zero stock", () => {
      const result = predictStockDepletion(0, 5);
      expect(result.daysUntilDepletion).toBe(0);
    });

    it("should set future depletion date", () => {
      const result = predictStockDepletion(100, 5);
      expect(result.depletionDate.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe("calculateReorderPoint", () => {
    it("should calculate reorder point based on lead time and safety stock", () => {
      const reorderPoint = calculateReorderPoint(10, 7, 3);
      expect(reorderPoint).toBe(100); // 10 * (7 + 3)
    });

    it("should handle zero consumption", () => {
      const reorderPoint = calculateReorderPoint(0, 7, 3);
      expect(reorderPoint).toBe(0);
    });

    it("should use default values when not provided", () => {
      const reorderPoint = calculateReorderPoint(10);
      expect(reorderPoint).toBe(100); // 10 * (7 + 3) default values
    });
  });

  describe("analyzeTrend", () => {
    it("should detect increasing trend", () => {
      const increasingMovements = [
        { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "5", movementDate: new Date("2025-12-01") },
        { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "5", movementDate: new Date("2025-12-05") },
        { id: 3, batchId: 1, movementType: "STOCK_OUT", quantity: "15", movementDate: new Date("2025-12-10") },
        { id: 4, batchId: 1, movementType: "STOCK_OUT", quantity: "20", movementDate: new Date("2025-12-15") },
      ];
      const result = analyzeTrend(increasingMovements);
      expect(result.trend).toBe("increasing");
      expect(result.changePercent).toBeGreaterThan(10);
    });

    it("should detect decreasing trend", () => {
      const decreasingMovements = [
        { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "20", movementDate: new Date("2025-12-01") },
        { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "15", movementDate: new Date("2025-12-05") },
        { id: 3, batchId: 1, movementType: "STOCK_OUT", quantity: "5", movementDate: new Date("2025-12-10") },
        { id: 4, batchId: 1, movementType: "STOCK_OUT", quantity: "5", movementDate: new Date("2025-12-15") },
      ];
      const result = analyzeTrend(decreasingMovements);
      expect(result.trend).toBe("decreasing");
      expect(result.changePercent).toBeLessThan(-10);
    });

    it("should detect stable trend", () => {
      const stableMovements = [
        { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-01") },
        { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-05") },
        { id: 3, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-10") },
        { id: 4, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-15") },
      ];
      const result = analyzeTrend(stableMovements);
      expect(result.trend).toBe("stable");
      expect(Math.abs(result.changePercent)).toBeLessThanOrEqual(10);
    });

    it("should return stable for insufficient data", () => {
      const singleMovement = [
        { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date() },
      ];
      const result = analyzeTrend(singleMovement);
      expect(result.trend).toBe("stable");
    });

    it("should provide period comparison data", () => {
      const result = analyzeTrend(mockMovements);
      expect(result.periodComparison).toHaveProperty("current");
      expect(result.periodComparison).toHaveProperty("previous");
    });
  });
});

describe("Forecasting Edge Cases", () => {
  it("should handle very large quantities", () => {
    const largeMovements = [
      { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "1000000", movementDate: new Date("2025-12-01") },
      { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "1000000", movementDate: new Date("2025-12-10") },
    ];
    const rate = calculateDailyConsumption(largeMovements, 30);
    expect(rate).toBeGreaterThan(0);
    expect(isFinite(rate)).toBe(true);
  });

  it("should handle decimal quantities", () => {
    const decimalMovements = [
      { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "0.5", movementDate: new Date("2025-12-01") },
      { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "0.75", movementDate: new Date("2025-12-05") },
    ];
    const rate = calculateDailyConsumption(decimalMovements, 30);
    expect(rate).toBeGreaterThan(0);
  });

  it("should handle same-day movements", () => {
    const sameDayMovements = [
      { id: 1, batchId: 1, movementType: "STOCK_OUT", quantity: "10", movementDate: new Date("2025-12-01") },
      { id: 2, batchId: 1, movementType: "STOCK_OUT", quantity: "15", movementDate: new Date("2025-12-01") },
    ];
    const rate = calculateDailyConsumption(sameDayMovements, 30);
    expect(rate).toBe(25); // All on same day, so rate = total
  });
});
