import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Calendar,
  Package,
  RefreshCw,
  BarChart3,
  Clock,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  Target,
  Activity,
} from "lucide-react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

export default function Forecasting() {
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  const { data: forecasts, isLoading: forecastsLoading, refetch: refetchForecasts } = 
    trpc.forecasting.getAllForecasts.useQuery();
  const { data: summary, isLoading: summaryLoading } = 
    trpc.forecasting.getSummary.useQuery();
  const { data: reorderItems, isLoading: reorderLoading } = 
    trpc.forecasting.getReorderRecommendations.useQuery();
  const { data: batchForecast } = 
    trpc.forecasting.getBatchForecast.useQuery(
      { batchId: selectedBatchId! },
      { enabled: !!selectedBatchId }
    );
  const { data: trendAnalysis } = 
    trpc.forecasting.getTrendAnalysis.useQuery(
      { batchId: selectedBatchId! },
      { enabled: !!selectedBatchId }
    );
  const { data: seasonalPattern } = 
    trpc.forecasting.getSeasonalPattern.useQuery(
      { batchId: selectedBatchId! },
      { enabled: !!selectedBatchId }
    );

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "increasing":
        return <TrendingUp className="h-4 w-4 text-red-500" />;
      case "decreasing":
        return <TrendingDown className="h-4 w-4 text-green-500" />;
      default:
        return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getDepletionBadge = (days: number | null) => {
    if (days === null) return <Badge variant="outline">No consumption</Badge>;
    if (days < 7) return <Badge variant="destructive">Critical: {days} days</Badge>;
    if (days < 14) return <Badge className="bg-amber-500">Warning: {days} days</Badge>;
    if (days < 30) return <Badge className="bg-yellow-500">Monitor: {days} days</Badge>;
    return <Badge className="bg-green-500">Healthy: {days} days</Badge>;
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Prepare chart data for weekly consumption
  const weeklyChartData = trendAnalysis?.weeklyAverages?.map((value, index) => ({
    week: `W${index + 1}`,
    consumption: value,
  })) || [];

  // Prepare chart data for monthly consumption
  const monthlyChartData = trendAnalysis?.monthlyAverages?.map((value, index) => ({
    month: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"][index] || `M${index + 1}`,
    consumption: value,
  })) || [];

  // Prepare seasonal index chart
  const seasonalChartData = seasonalPattern?.seasonalIndex?.map((value, index) => ({
    month: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index],
    index: value,
    isPeak: seasonalPattern.peakMonths.includes(index),
    isLow: seasonalPattern.lowMonths.includes(index),
  })) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-500 to-amber-600 bg-clip-text text-transparent">
            Stock Forecasting
          </h1>
          <p className="text-muted-foreground mt-1">
            Predictive analytics for inventory management
          </p>
        </div>
        <Button onClick={() => refetchForecasts()} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Forecasts
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Package className="h-4 w-4" />
              Total Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-500">
              {summaryLoading ? "..." : summary?.totalItems || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Items being tracked
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Critical Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-500">
              {summaryLoading ? "..." : summary?.criticalItems || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Depleting within 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Needs Reorder
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-500">
              {summaryLoading ? "..." : summary?.needsReorder || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Below reorder point
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Avg. Depletion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-500">
              {summaryLoading ? "..." : `${summary?.averageDepletionDays || 0}d`}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Average days to depletion
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="forecasts" className="space-y-4">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="forecasts" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            All Forecasts
          </TabsTrigger>
          <TabsTrigger value="reorder" className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            Reorder Alerts
          </TabsTrigger>
          <TabsTrigger value="analysis" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Trend Analysis
          </TabsTrigger>
        </TabsList>

        {/* All Forecasts Tab */}
        <TabsContent value="forecasts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Stock Depletion Forecasts
              </CardTitle>
              <CardDescription>
                Predicted stock depletion dates based on historical consumption patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              {forecastsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-amber-500" />
                </div>
              ) : forecasts && forecasts.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch</TableHead>
                      <TableHead>Current Stock</TableHead>
                      <TableHead>Daily Consumption</TableHead>
                      <TableHead>Depletion Date</TableHead>
                      <TableHead>Trend</TableHead>
                      <TableHead>Reorder Point</TableHead>
                      <TableHead>Confidence</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecasts.map((forecast) => (
                      <TableRow key={forecast.batchId}>
                        <TableCell className="font-medium">
                          {forecast.batchNumber}
                        </TableCell>
                        <TableCell>{forecast.currentStock.toFixed(0)}</TableCell>
                        <TableCell>
                          {forecast.averageDailyConsumption.toFixed(2)}/day
                        </TableCell>
                        <TableCell>
                          {getDepletionBadge(forecast.daysUntilDepletion)}
                          <div className="text-xs text-muted-foreground mt-1">
                            {formatDate(forecast.depletionDate)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getTrendIcon(forecast.trend)}
                            <span className="capitalize">{forecast.trend}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Target className="h-4 w-4 text-muted-foreground" />
                            {forecast.reorderPoint}
                          </div>
                          {forecast.currentStock <= forecast.reorderPoint && (
                            <Badge variant="destructive" className="mt-1">
                              Below reorder
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={forecast.confidence} 
                              className="w-16 h-2"
                            />
                            <span className="text-sm">
                              {forecast.confidence.toFixed(0)}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedBatchId(forecast.batchId)}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No inventory items to forecast</p>
                  <p className="text-sm">Add inventory items to see predictions</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reorder Alerts Tab */}
        <TabsContent value="reorder" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-amber-500" />
                Reorder Recommendations
              </CardTitle>
              <CardDescription>
                Items that need to be reordered based on current stock levels and consumption rates
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reorderLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-amber-500" />
                </div>
              ) : reorderItems && reorderItems.length > 0 ? (
                <div className="space-y-4">
                  {reorderItems.map((item) => (
                    <div
                      key={item.batchId}
                      className="flex items-center justify-between p-4 rounded-lg border bg-gradient-to-r from-amber-500/5 to-transparent"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-full bg-amber-500/10 flex items-center justify-center">
                          <AlertTriangle className="h-6 w-6 text-amber-500" />
                        </div>
                        <div>
                          <h4 className="font-semibold">{item.batchNumber}</h4>
                          <p className="text-sm text-muted-foreground">
                            Current: {item.currentStock.toFixed(0)} | 
                            Reorder Point: {item.reorderPoint}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-amber-500">
                          Recommend: {item.recommendedReorderQuantity} units
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {item.daysUntilDepletion !== null 
                            ? `${item.daysUntilDepletion} days until depletion`
                            : "No consumption data"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No reorder recommendations</p>
                  <p className="text-sm">All items are above reorder points</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trend Analysis Tab */}
        <TabsContent value="analysis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-amber-500" />
                Detailed Trend Analysis
              </CardTitle>
              <CardDescription>
                Select a batch to view detailed consumption trends and seasonal patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6">
                <Select
                  value={selectedBatchId?.toString() || ""}
                  onValueChange={(value) => setSelectedBatchId(parseInt(value))}
                >
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="Select a batch to analyze" />
                  </SelectTrigger>
                  <SelectContent>
                    {forecasts?.map((f) => (
                      <SelectItem key={f.batchId} value={f.batchId.toString()}>
                        {f.batchNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedBatchId && batchForecast ? (
                <div className="space-y-6">
                  {/* Batch Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Current Stock</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {batchForecast.currentStock.toFixed(0)}
                        </div>
                        <Progress 
                          value={Math.min(100, (batchForecast.currentStock / batchForecast.reorderPoint) * 50)} 
                          className="mt-2"
                        />
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Daily Consumption</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {batchForecast.averageDailyConsumption.toFixed(2)}
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                          {getTrendIcon(batchForecast.trend)}
                          <span className="capitalize">{batchForecast.trend} trend</span>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Depletion Forecast</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {batchForecast.daysUntilDepletion !== null 
                            ? `${batchForecast.daysUntilDepletion} days`
                            : "N/A"}
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {formatDate(batchForecast.depletionDate)}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Weekly Consumption Chart */}
                  {weeklyChartData.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Weekly Consumption Trend</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[250px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={weeklyChartData}>
                              <defs>
                                <linearGradient id="colorConsumption" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="week" className="text-xs" />
                              <YAxis className="text-xs" />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: 'hsl(var(--card))',
                                  border: '1px solid hsl(var(--border))',
                                  borderRadius: '8px'
                                }}
                              />
                              <Area 
                                type="monotone" 
                                dataKey="consumption" 
                                stroke="#F59E0B" 
                                fillOpacity={1}
                                fill="url(#colorConsumption)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Seasonal Pattern Chart */}
                  {seasonalChartData.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Seasonal Consumption Pattern</CardTitle>
                        {batchForecast.seasonalPattern && (
                          <CardDescription>{batchForecast.seasonalPattern}</CardDescription>
                        )}
                      </CardHeader>
                      <CardContent>
                        <div className="h-[250px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={seasonalChartData}>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="month" className="text-xs" />
                              <YAxis className="text-xs" domain={[0, 2]} />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: 'hsl(var(--card))',
                                  border: '1px solid hsl(var(--border))',
                                  borderRadius: '8px'
                                }}
                                formatter={(value: number) => [value.toFixed(2), "Seasonal Index"]}
                              />
                              <Bar dataKey="index" radius={[4, 4, 0, 0]}>
                                {seasonalChartData.map((entry, index) => (
                                  <Cell 
                                    key={`cell-${index}`}
                                    fill={entry.isPeak ? "#ef4444" : entry.isLow ? "#22c55e" : "#F59E0B"}
                                  />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex items-center justify-center gap-6 mt-4 text-sm">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-red-500" />
                            <span>Peak Demand</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-amber-500" />
                            <span>Normal</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded bg-green-500" />
                            <span>Low Demand</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Trend Analysis Details */}
                  {trendAnalysis && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Trend Analysis Details</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <div className="text-sm text-muted-foreground">Trend Direction</div>
                            <div className="flex items-center gap-2 mt-1">
                              {getTrendIcon(trendAnalysis.trend)}
                              <span className="font-medium capitalize">{trendAnalysis.trend}</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground">Slope</div>
                            <div className="font-medium mt-1">
                              {trendAnalysis.slope.toFixed(3)}
                            </div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground">Confidence</div>
                            <div className="flex items-center gap-2 mt-1">
                              <Progress value={trendAnalysis.confidence} className="w-16 h-2" />
                              <span className="font-medium">{trendAnalysis.confidence.toFixed(0)}%</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground">Data Points</div>
                            <div className="font-medium mt-1">
                              {trendAnalysis.weeklyAverages.length} weeks
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select a batch to view detailed analysis</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
