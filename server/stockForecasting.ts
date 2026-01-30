import { getDb } from "./db";
import { inventory, inventoryMovements, batches } from "../drizzle/schema";
import { eq, desc, and, gte, lte } from "drizzle-orm";

interface MovementData {
  id: number;
  batchId: number;
  movementType: string;
  quantity: string | null;
  movementDate: Date | null;
}

interface ForecastResult {
  batchId: number;
  batchNumber: string;
  currentStock: number;
  averageDailyConsumption: number;
  daysUntilDepletion: number | null;
  depletionDate: Date | null;
  reorderPoint: number;
  recommendedReorderQuantity: number;
  confidence: number;
  trend: "increasing" | "decreasing" | "stable";
  seasonalPattern: string | null;
}

interface TrendAnalysis {
  slope: number;
  trend: "increasing" | "decreasing" | "stable";
  confidence: number;
  weeklyAverages: number[];
  monthlyAverages: number[];
}

interface SeasonalPattern {
  pattern: string | null;
  peakMonths: number[];
  lowMonths: number[];
  seasonalIndex: number[];
}

/**
 * Calculate average daily consumption from movement history
 */
export function calculateDailyConsumption(movements: MovementData[], days: number = 30): number {
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  
  // Filter outbound movements (STOCK_OUT, TRANSFER_OUT, ADJUSTMENT with negative)
  const outboundMovements = movements.filter(m => {
    const movementDate = m.movementDate ? new Date(m.movementDate) : null;
    if (!movementDate || movementDate < startDate) return false;
    return m.movementType === "STOCK_OUT" || m.movementType === "TRANSFER_OUT";
  });

  const totalOutbound = outboundMovements.reduce((sum, m) => {
    return sum + Math.abs(parseFloat(m.quantity?.toString() || "0"));
  }, 0);

  return totalOutbound / days;
}

/**
 * Calculate stock depletion date based on current stock and consumption rate
 */
export function calculateDepletionDate(
  currentStock: number,
  dailyConsumption: number
): { daysUntilDepletion: number | null; depletionDate: Date | null } {
  if (dailyConsumption <= 0) {
    return { daysUntilDepletion: null, depletionDate: null };
  }

  const daysUntilDepletion = Math.ceil(currentStock / dailyConsumption);
  const depletionDate = new Date();
  depletionDate.setDate(depletionDate.getDate() + daysUntilDepletion);

  return { daysUntilDepletion, depletionDate };
}

/**
 * Calculate reorder point based on lead time and safety stock
 */
export function calculateReorderPoint(
  dailyConsumption: number,
  leadTimeDays: number = 7,
  safetyStockDays: number = 3
): number {
  return Math.ceil(dailyConsumption * (leadTimeDays + safetyStockDays));
}

/**
 * Calculate recommended reorder quantity based on economic order quantity (EOQ) simplified
 */
export function calculateReorderQuantity(
  dailyConsumption: number,
  orderCycleDays: number = 30
): number {
  return Math.ceil(dailyConsumption * orderCycleDays);
}

/**
 * Analyze consumption trend over time
 */
export function analyzeTrend(movements: MovementData[]): TrendAnalysis {
  const now = new Date();
  const weeklyData: number[] = [];
  const monthlyData: number[] = [];

  // Calculate weekly consumption for last 12 weeks
  for (let i = 0; i < 12; i++) {
    const weekStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
    
    const weekMovements = movements.filter(m => {
      const date = m.movementDate ? new Date(m.movementDate) : null;
      if (!date) return false;
      return date >= weekStart && date < weekEnd && 
             (m.movementType === "STOCK_OUT" || m.movementType === "TRANSFER_OUT");
    });

    const weekTotal = weekMovements.reduce((sum, m) => 
      sum + Math.abs(parseFloat(m.quantity?.toString() || "0")), 0);
    weeklyData.unshift(weekTotal);
  }

  // Calculate monthly consumption for last 6 months
  for (let i = 0; i < 6; i++) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i - 1, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i, 0);
    
    const monthMovements = movements.filter(m => {
      const date = m.movementDate ? new Date(m.movementDate) : null;
      if (!date) return false;
      return date >= monthStart && date <= monthEnd && 
             (m.movementType === "STOCK_OUT" || m.movementType === "TRANSFER_OUT");
    });

    const monthTotal = monthMovements.reduce((sum, m) => 
      sum + Math.abs(parseFloat(m.quantity?.toString() || "0")), 0);
    monthlyData.unshift(monthTotal);
  }

  // Calculate trend using linear regression
  const n = weeklyData.length;
  if (n < 2) {
    return {
      slope: 0,
      trend: "stable",
      confidence: 0,
      weeklyAverages: weeklyData,
      monthlyAverages: monthlyData
    };
  }

  const sumX = (n * (n - 1)) / 2;
  const sumY = weeklyData.reduce((a, b) => a + b, 0);
  const sumXY = weeklyData.reduce((sum, y, i) => sum + i * y, 0);
  const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  
  // Calculate R-squared for confidence
  const meanY = sumY / n;
  const ssTotal = weeklyData.reduce((sum, y) => sum + Math.pow(y - meanY, 2), 0);
  const ssResidual = weeklyData.reduce((sum, y, i) => {
    const predicted = meanY + slope * (i - (n - 1) / 2);
    return sum + Math.pow(y - predicted, 2);
  }, 0);
  const rSquared = ssTotal > 0 ? 1 - ssResidual / ssTotal : 0;

  let trend: "increasing" | "decreasing" | "stable";
  if (slope > 0.5) trend = "increasing";
  else if (slope < -0.5) trend = "decreasing";
  else trend = "stable";

  return {
    slope,
    trend,
    confidence: Math.max(0, Math.min(100, rSquared * 100)),
    weeklyAverages: weeklyData,
    monthlyAverages: monthlyData
  };
}

/**
 * Detect seasonal patterns in consumption
 */
export function detectSeasonalPattern(movements: MovementData[]): SeasonalPattern {
  const monthlyConsumption: number[] = new Array(12).fill(0);
  const monthCounts: number[] = new Array(12).fill(0);

  movements.forEach(m => {
    if (m.movementType !== "STOCK_OUT" && m.movementType !== "TRANSFER_OUT") return;
    const date = m.movementDate ? new Date(m.movementDate) : null;
    if (!date) return;
    
    const month = date.getMonth();
    monthlyConsumption[month] += Math.abs(parseFloat(m.quantity?.toString() || "0"));
    monthCounts[month]++;
  });

  // Calculate average consumption per month
  const monthlyAverages = monthlyConsumption.map((total, i) => 
    monthCounts[i] > 0 ? total / monthCounts[i] : 0
  );

  const overallAverage = monthlyAverages.reduce((a, b) => a + b, 0) / 12;
  
  // Calculate seasonal index
  const seasonalIndex = monthlyAverages.map(avg => 
    overallAverage > 0 ? avg / overallAverage : 1
  );

  // Find peak and low months
  const peakMonths = seasonalIndex
    .map((idx, month) => ({ month, idx }))
    .filter(m => m.idx > 1.2)
    .map(m => m.month);

  const lowMonths = seasonalIndex
    .map((idx, month) => ({ month, idx }))
    .filter(m => m.idx < 0.8)
    .map(m => m.month);

  // Determine pattern
  let pattern: string | null = null;
  if (peakMonths.length > 0 || lowMonths.length > 0) {
    const peakNames = peakMonths.map(m => 
      ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m]
    );
    pattern = `Peak demand in ${peakNames.join(", ")}`;
  }

  return {
    pattern,
    peakMonths,
    lowMonths,
    seasonalIndex
  };
}

/**
 * Generate comprehensive forecast for a batch
 */
export async function generateBatchForecast(batchId: number): Promise<ForecastResult | null> {
  const db = await getDb();
  if (!db) return null;

  // Get batch info
  const batchResult = await db.select().from(batches).where(eq(batches.id, batchId)).limit(1);
  if (!batchResult.length) return null;
  const batch = batchResult[0];

  // Get inventory info
  const inventoryResult = await db.select().from(inventory).where(eq(inventory.batchId, batchId)).limit(1);
  if (!inventoryResult.length) return null;
  const inv = inventoryResult[0];

  // Get movement history
  const movements = await db.select().from(inventoryMovements)
    .where(eq(inventoryMovements.batchId, batchId))
    .orderBy(desc(inventoryMovements.movementDate));

  const currentStock = parseFloat(inv.currentStock?.toString() || "0");
  const dailyConsumption = calculateDailyConsumption(movements as MovementData[], 30);
  const { daysUntilDepletion, depletionDate } = calculateDepletionDate(currentStock, dailyConsumption);
  const reorderPoint = calculateReorderPoint(dailyConsumption);
  const recommendedReorderQuantity = calculateReorderQuantity(dailyConsumption);
  const trendAnalysis = analyzeTrend(movements as MovementData[]);
  const seasonalPattern = detectSeasonalPattern(movements as MovementData[]);

  return {
    batchId,
    batchNumber: batch.batchNumber,
    currentStock,
    averageDailyConsumption: dailyConsumption,
    daysUntilDepletion,
    depletionDate,
    reorderPoint,
    recommendedReorderQuantity,
    confidence: trendAnalysis.confidence,
    trend: trendAnalysis.trend,
    seasonalPattern: seasonalPattern.pattern
  };
}

/**
 * Generate forecasts for all inventory items
 */
export async function generateAllForecasts(): Promise<ForecastResult[]> {
  const db = await getDb();
  if (!db) return [];

  const allInventory = await db.select().from(inventory);
  const forecasts: ForecastResult[] = [];

  for (const inv of allInventory) {
    const forecast = await generateBatchForecast(inv.batchId);
    if (forecast) {
      forecasts.push(forecast);
    }
  }

  return forecasts;
}

/**
 * Get items that need reordering based on forecast
 */
export async function getReorderRecommendations(): Promise<ForecastResult[]> {
  const forecasts = await generateAllForecasts();
  
  return forecasts.filter(f => {
    // Recommend reorder if:
    // 1. Current stock is at or below reorder point
    // 2. Days until depletion is less than 14
    return f.currentStock <= f.reorderPoint || 
           (f.daysUntilDepletion !== null && f.daysUntilDepletion < 14);
  });
}

/**
 * Get forecast summary statistics
 */
export async function getForecastSummary(): Promise<{
  totalItems: number;
  needsReorder: number;
  criticalItems: number;
  healthyItems: number;
  averageDepletionDays: number;
  totalProjectedValue: number;
}> {
  const forecasts = await generateAllForecasts();
  
  const needsReorder = forecasts.filter(f => 
    f.currentStock <= f.reorderPoint
  ).length;

  const criticalItems = forecasts.filter(f => 
    f.daysUntilDepletion !== null && f.daysUntilDepletion < 7
  ).length;

  const healthyItems = forecasts.filter(f => 
    f.daysUntilDepletion === null || f.daysUntilDepletion > 30
  ).length;

  const depletionDays = forecasts
    .filter(f => f.daysUntilDepletion !== null)
    .map(f => f.daysUntilDepletion as number);
  
  const averageDepletionDays = depletionDays.length > 0 
    ? depletionDays.reduce((a, b) => a + b, 0) / depletionDays.length 
    : 0;

  return {
    totalItems: forecasts.length,
    needsReorder,
    criticalItems,
    healthyItems,
    averageDepletionDays: Math.round(averageDepletionDays),
    totalProjectedValue: 0 // Would need unit cost data
  };
}

/**
 * Calculate forecast accuracy by comparing predictions to actual
 */
export function calculateForecastAccuracy(
  predictedConsumption: number,
  actualConsumption: number
): number {
  if (actualConsumption === 0) return predictedConsumption === 0 ? 100 : 0;
  
  const error = Math.abs(predictedConsumption - actualConsumption) / actualConsumption;
  return Math.max(0, Math.min(100, (1 - error) * 100));
}
