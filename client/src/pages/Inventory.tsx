import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Package, 
  ArrowLeft, 
  Plus, 
  Minus, 
  RefreshCw, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown,
  Warehouse,
  History,
  Bell,
  CheckCircle,
  XCircle,
  ArrowRightLeft,
  Edit
} from "lucide-react";

interface Batch {
  id: number;
  batchNumber: string;
  floralType: string | null;
  harvestDate: Date | string | null;
}

interface InventoryItem {
  id: number;
  batchId: number;
  currentStock: string | null;
  reservedStock: string | null;
  availableStock: string | null;
  unitType: string;
  unitSize: string | null;
  minimumStock: string | null;
  reorderPoint: string | null;
  maximumStock: string | null;
  warehouseLocation: string | null;
  storageZone: string | null;
  expiryDate: Date | string | null;
  lotNumber: string | null;
  unitCost: string | null;
  currency: string | null;
  status: string;
  lastStockCheck: Date | string | null;
  lastMovementAt: Date | string | null;
  batch?: Batch | null;
}

interface Movement {
  id: number;
  inventoryId: number;
  batchId: number;
  movementType: string;
  quantity: string;
  previousStock: string;
  newStock: string;
  referenceType: string | null;
  referenceId: string | null;
  reason: string | null;
  notes: string | null;
  fromLocation: string | null;
  toLocation: string | null;
  performedByName: string | null;
  movementDate: Date | string;
}

interface Alert {
  id: number;
  inventoryId: number;
  batchId: number;
  alertType: string;
  message: string;
  severity: string;
  status: string;
  createdAt: Date | string;
}

export default function Inventory() {
  const { user, loading: authLoading } = useAuth();
  const [selectedInventory, setSelectedInventory] = useState<InventoryItem | null>(null);
  const [showAddStock, setShowAddStock] = useState(false);
  const [showRemoveStock, setShowRemoveStock] = useState(false);
  const [showAdjustStock, setShowAdjustStock] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showCreateInventory, setShowCreateInventory] = useState(false);

  // Form states
  const [stockQuantity, setStockQuantity] = useState("");
  const [stockReason, setStockReason] = useState("");
  const [stockNotes, setStockNotes] = useState("");
  const [removeType, setRemoveType] = useState<"STOCK_OUT" | "DAMAGE" | "EXPIRED" | "SAMPLE">("STOCK_OUT");
  const [transferFrom, setTransferFrom] = useState("");
  const [transferTo, setTransferTo] = useState("");

  // New inventory form
  const [newBatchId, setNewBatchId] = useState("");
  const [newCurrentStock, setNewCurrentStock] = useState("");
  const [newUnitType, setNewUnitType] = useState<"JARS" | "KG" | "LB" | "CASES">("JARS");
  const [newMinimumStock, setNewMinimumStock] = useState("");
  const [newWarehouse, setNewWarehouse] = useState("");
  const [newUnitCost, setNewUnitCost] = useState("");

  // Queries
  const { data: inventoryWithBatches, isLoading: inventoryLoading, refetch: refetchInventory } = trpc.inventory.getAllWithBatches.useQuery();
  const { data: stats } = trpc.inventory.getStats.useQuery();
  const { data: recentMovements } = trpc.inventoryMovements.getRecent.useQuery({ limit: 20 });
  const { data: activeAlerts, refetch: refetchAlerts } = trpc.inventoryAlerts.getActive.useQuery();
  const { data: batches } = trpc.batches.getAll.useQuery();
  const { data: lowStock } = trpc.inventory.getLowStock.useQuery();
  const { data: outOfStock } = trpc.inventory.getOutOfStock.useQuery();

  // Mutations
  const createInventoryMutation = trpc.inventory.create.useMutation({
    onSuccess: () => {
      toast.success("Inventory created successfully");
      setShowCreateInventory(false);
      refetchInventory();
      resetNewForm();
    },
    onError: (error) => toast.error(error.message),
  });

  const addStockMutation = trpc.inventory.addStock.useMutation({
    onSuccess: () => {
      toast.success("Stock added successfully");
      setShowAddStock(false);
      refetchInventory();
      refetchAlerts();
      resetStockForm();
    },
    onError: (error) => toast.error(error.message),
  });

  const removeStockMutation = trpc.inventory.removeStock.useMutation({
    onSuccess: () => {
      toast.success("Stock removed successfully");
      setShowRemoveStock(false);
      refetchInventory();
      refetchAlerts();
      resetStockForm();
    },
    onError: (error) => toast.error(error.message),
  });

  const adjustStockMutation = trpc.inventory.adjustStock.useMutation({
    onSuccess: () => {
      toast.success("Stock adjusted successfully");
      setShowAdjustStock(false);
      refetchInventory();
      refetchAlerts();
      resetStockForm();
    },
    onError: (error) => toast.error(error.message),
  });

  const transferStockMutation = trpc.inventory.transferStock.useMutation({
    onSuccess: () => {
      toast.success("Stock transferred successfully");
      setShowTransfer(false);
      refetchInventory();
      resetStockForm();
    },
    onError: (error) => toast.error(error.message),
  });

  const acknowledgeAlertMutation = trpc.inventoryAlerts.acknowledge.useMutation({
    onSuccess: () => {
      toast.success("Alert acknowledged");
      refetchAlerts();
    },
  });

  const dismissAlertMutation = trpc.inventoryAlerts.dismiss.useMutation({
    onSuccess: () => {
      toast.success("Alert dismissed");
      refetchAlerts();
    },
  });

  // Notification mutations
  const sendLowStockNotificationMutation = trpc.inventoryAlerts.sendLowStockNotification.useMutation({
    onSuccess: (data) => {
      if (data.sent) {
        toast.success(`Low stock notification sent for ${data.count} items`);
      } else {
        toast.info("No low stock items to notify");
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const sendOutOfStockNotificationMutation = trpc.inventoryAlerts.sendOutOfStockNotification.useMutation({
    onSuccess: (data) => {
      if (data.sent) {
        toast.success(`Out of stock notification sent for ${data.count} items`);
      } else {
        toast.info("No out of stock items to notify");
      }
      refetchAlerts();
    },
    onError: (error) => toast.error(error.message),
  });

  const sendSummaryMutation = trpc.inventoryAlerts.sendSummary.useMutation({
    onSuccess: (data) => {
      if (data.sent) {
        toast.success("Inventory summary notification sent");
      } else {
        toast.error("Failed to send summary");
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const runInventoryCheckMutation = trpc.inventoryAlerts.runCheck.useMutation({
    onSuccess: (data) => {
      toast.success(`Inventory check complete: ${data.outOfStockCount} out of stock, ${data.lowStockCount} low stock`);
      refetchAlerts();
    },
    onError: (error) => toast.error(error.message),
  });

  const resetStockForm = () => {
    setStockQuantity("");
    setStockReason("");
    setStockNotes("");
    setTransferFrom("");
    setTransferTo("");
    setSelectedInventory(null);
  };

  const resetNewForm = () => {
    setNewBatchId("");
    setNewCurrentStock("");
    setNewUnitType("JARS");
    setNewMinimumStock("");
    setNewWarehouse("");
    setNewUnitCost("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "IN_STOCK": return "bg-green-500/20 text-green-400 border-green-500/30";
      case "LOW_STOCK": return "bg-amber-500/20 text-amber-400 border-amber-500/30";
      case "OUT_OF_STOCK": return "bg-red-500/20 text-red-400 border-red-500/30";
      case "DISCONTINUED": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
      default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case "STOCK_IN": return <TrendingUp className="w-4 h-4 text-green-400" />;
      case "STOCK_OUT": return <TrendingDown className="w-4 h-4 text-red-400" />;
      case "ADJUSTMENT": return <Edit className="w-4 h-4 text-blue-400" />;
      case "TRANSFER": return <ArrowRightLeft className="w-4 h-4 text-purple-400" />;
      case "DAMAGE": return <XCircle className="w-4 h-4 text-red-400" />;
      case "EXPIRED": return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default: return <RefreshCw className="w-4 h-4 text-gray-400" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "CRITICAL": return "bg-red-500/20 text-red-400 border-red-500/30";
      case "WARNING": return "bg-amber-500/20 text-amber-400 border-amber-500/30";
      case "INFO": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  if (authLoading || inventoryLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-forest-950 via-forest-900 to-forest-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-honey-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-forest-950 via-forest-900 to-forest-950">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm" className="text-white/70 hover:text-white">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="h-6 w-px bg-white/20" />
              <div className="flex items-center gap-2">
                <Package className="w-6 h-6 text-honey-500" />
                <h1 className="text-xl font-bold text-white">Inventory Management</h1>
              </div>
            </div>
            <Dialog open={showCreateInventory} onOpenChange={setShowCreateInventory}>
              <DialogTrigger asChild>
                <Button className="bg-honey-500 hover:bg-honey-600 text-forest-950">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Inventory
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-forest-900 border-white/10 text-white">
                <DialogHeader>
                  <DialogTitle>Create New Inventory</DialogTitle>
                  <DialogDescription className="text-white/60">
                    Add inventory tracking for a honey batch.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label>Batch</Label>
                    <Select value={newBatchId} onValueChange={setNewBatchId}>
                      <SelectTrigger className="bg-white/5 border-white/10">
                        <SelectValue placeholder="Select a batch" />
                      </SelectTrigger>
                      <SelectContent>
                        {batches?.map((batch: Batch) => (
                          <SelectItem key={batch.id} value={batch.id.toString()}>
                            {batch.batchNumber} - {batch.floralType || "Unknown"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Initial Stock</Label>
                      <Input
                        type="number"
                        value={newCurrentStock}
                        onChange={(e) => setNewCurrentStock(e.target.value)}
                        className="bg-white/5 border-white/10"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label>Unit Type</Label>
                      <Select value={newUnitType} onValueChange={(v) => setNewUnitType(v as typeof newUnitType)}>
                        <SelectTrigger className="bg-white/5 border-white/10">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="JARS">Jars</SelectItem>
                          <SelectItem value="KG">Kilograms</SelectItem>
                          <SelectItem value="LB">Pounds</SelectItem>
                          <SelectItem value="CASES">Cases</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Minimum Stock (Alert Threshold)</Label>
                      <Input
                        type="number"
                        value={newMinimumStock}
                        onChange={(e) => setNewMinimumStock(e.target.value)}
                        className="bg-white/5 border-white/10"
                        placeholder="10"
                      />
                    </div>
                    <div>
                      <Label>Unit Cost (€)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={newUnitCost}
                        onChange={(e) => setNewUnitCost(e.target.value)}
                        className="bg-white/5 border-white/10"
                        placeholder="5.00"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Warehouse Location</Label>
                    <Input
                      value={newWarehouse}
                      onChange={(e) => setNewWarehouse(e.target.value)}
                      className="bg-white/5 border-white/10"
                      placeholder="Main Warehouse - Zone A"
                    />
                  </div>
                  <Button
                    onClick={() => {
                      if (!newBatchId || !newCurrentStock) {
                        toast.error("Please fill in required fields");
                        return;
                      }
                      createInventoryMutation.mutate({
                        batchId: parseInt(newBatchId),
                        currentStock: newCurrentStock,
                        unitType: newUnitType,
                        minimumStock: newMinimumStock || undefined,
                        warehouseLocation: newWarehouse || undefined,
                        unitCost: newUnitCost || undefined,
                        currency: "EUR",
                      });
                    }}
                    className="w-full bg-honey-500 hover:bg-honey-600 text-forest-950"
                    disabled={createInventoryMutation.isPending}
                  >
                    {createInventoryMutation.isPending ? "Creating..." : "Create Inventory"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="glass-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-sm">Total Items</p>
                  <p className="text-3xl font-bold text-white">{stats?.total || 0}</p>
                </div>
                <Package className="w-10 h-10 text-honey-500/50" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-sm">In Stock</p>
                  <p className="text-3xl font-bold text-green-400">{stats?.inStock || 0}</p>
                </div>
                <CheckCircle className="w-10 h-10 text-green-500/50" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-sm">Low Stock</p>
                  <p className="text-3xl font-bold text-amber-400">{stats?.lowStock || 0}</p>
                </div>
                <AlertTriangle className="w-10 h-10 text-amber-500/50" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-sm">Total Value</p>
                  <p className="text-3xl font-bold text-honey-400">€{(stats?.totalValue || 0).toLocaleString()}</p>
                </div>
                <TrendingUp className="w-10 h-10 text-honey-500/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Alerts */}
        {activeAlerts && activeAlerts.length > 0 && (
          <Card className="glass-card border-white/10 mb-8">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" />
                Active Alerts ({activeAlerts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {activeAlerts.slice(0, 5).map((alert: Alert) => (
                  <div key={alert.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                    <div className="flex items-center gap-3">
                      <Badge className={getSeverityColor(alert.severity)}>
                        {alert.severity}
                      </Badge>
                      <span className="text-white">{alert.message}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-white/60 hover:text-white"
                        onClick={() => acknowledgeAlertMutation.mutate({ id: alert.id })}
                      >
                        Acknowledge
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-white/60 hover:text-white"
                        onClick={() => dismissAlertMutation.mutate({ id: alert.id })}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="inventory" className="space-y-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="inventory" className="data-[state=active]:bg-honey-500 data-[state=active]:text-forest-950">
              <Warehouse className="w-4 h-4 mr-2" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="movements" className="data-[state=active]:bg-honey-500 data-[state=active]:text-forest-950">
              <History className="w-4 h-4 mr-2" />
              Movement History
            </TabsTrigger>
            <TabsTrigger value="lowstock" className="data-[state=active]:bg-honey-500 data-[state=active]:text-forest-950">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Low Stock ({(lowStock?.length || 0) + (outOfStock?.length || 0)})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inventory">
            <Card className="glass-card border-white/10">
              <CardHeader>
                <CardTitle className="text-white">All Inventory</CardTitle>
                <CardDescription className="text-white/60">
                  Manage stock levels for all honey batches
                </CardDescription>
              </CardHeader>
              <CardContent>
                {inventoryWithBatches && inventoryWithBatches.length > 0 ? (
                  <div className="space-y-4">
                    {inventoryWithBatches.map((item: InventoryItem) => (
                      <div key={item.id} className="p-4 rounded-lg bg-white/5 border border-white/10">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-lg bg-honey-500/20 flex items-center justify-center">
                              <Package className="w-6 h-6 text-honey-500" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-white">
                                {item.batch?.batchNumber || `Batch #${item.batchId}`}
                              </h3>
                              <p className="text-sm text-white/60">
                                {item.batch?.floralType || "Unknown Type"} • {item.warehouseLocation || "No location"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="text-2xl font-bold text-white">
                                {parseFloat(item.currentStock?.toString() || "0").toLocaleString()}
                              </p>
                              <p className="text-sm text-white/60">{item.unitType}</p>
                            </div>
                            <Badge className={getStatusColor(item.status)}>
                              {item.status.replace(/_/g, " ")}
                            </Badge>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-green-500/30 text-green-400 hover:bg-green-500/20"
                                onClick={() => {
                                  setSelectedInventory(item);
                                  setShowAddStock(true);
                                }}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-red-500/30 text-red-400 hover:bg-red-500/20"
                                onClick={() => {
                                  setSelectedInventory(item);
                                  setShowRemoveStock(true);
                                }}
                              >
                                <Minus className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-blue-500/30 text-blue-400 hover:bg-blue-500/20"
                                onClick={() => {
                                  setSelectedInventory(item);
                                  setShowAdjustStock(true);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-purple-500/30 text-purple-400 hover:bg-purple-500/20"
                                onClick={() => {
                                  setSelectedInventory(item);
                                  setTransferFrom(item.warehouseLocation || "");
                                  setShowTransfer(true);
                                }}
                              >
                                <ArrowRightLeft className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 grid grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-white/60">Available:</span>
                            <span className="ml-2 text-white">{parseFloat(item.availableStock?.toString() || "0").toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-white/60">Reserved:</span>
                            <span className="ml-2 text-white">{parseFloat(item.reservedStock?.toString() || "0").toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-white/60">Min Stock:</span>
                            <span className="ml-2 text-white">{parseFloat(item.minimumStock?.toString() || "0").toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-white/60">Unit Cost:</span>
                            <span className="ml-2 text-white">€{parseFloat(item.unitCost?.toString() || "0").toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Package className="w-16 h-16 text-white/20 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">No Inventory Yet</h3>
                    <p className="text-white/60 mb-4">Start tracking inventory for your honey batches</p>
                    <Button
                      onClick={() => setShowCreateInventory(true)}
                      className="bg-honey-500 hover:bg-honey-600 text-forest-950"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add First Inventory
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="movements">
            <Card className="glass-card border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Recent Movements</CardTitle>
                <CardDescription className="text-white/60">
                  Track all stock changes and transfers
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recentMovements && recentMovements.length > 0 ? (
                  <div className="space-y-3">
                    {recentMovements.map((movement: Movement) => (
                      <div key={movement.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                        <div className="flex items-center gap-3">
                          {getMovementIcon(movement.movementType)}
                          <div>
                            <p className="text-white font-medium">
                              {movement.movementType.replace(/_/g, " ")}
                            </p>
                            <p className="text-sm text-white/60">
                              {movement.reason || movement.notes || "No description"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className={`font-semibold ${
                              movement.movementType === "STOCK_IN" || movement.movementType === "RETURN"
                                ? "text-green-400"
                                : movement.movementType === "ADJUSTMENT"
                                ? "text-blue-400"
                                : "text-red-400"
                            }`}>
                              {movement.movementType === "STOCK_IN" || movement.movementType === "RETURN" ? "+" : "-"}
                              {parseFloat(movement.quantity).toLocaleString()}
                            </p>
                            <p className="text-xs text-white/60">
                              {movement.previousStock} → {movement.newStock}
                            </p>
                          </div>
                          <div className="text-right text-sm text-white/60">
                            <p>{new Date(movement.movementDate).toLocaleDateString()}</p>
                            <p>{movement.performedByName || "System"}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <History className="w-16 h-16 text-white/20 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">No Movements Yet</h3>
                    <p className="text-white/60">Stock movements will appear here</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="lowstock">
            <Card className="glass-card border-white/10">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Low & Out of Stock Items</CardTitle>
                    <CardDescription className="text-white/60">
                      Items that need attention
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-amber-500/30 text-amber-400 hover:bg-amber-500/20"
                      onClick={() => sendLowStockNotificationMutation.mutate()}
                      disabled={sendLowStockNotificationMutation.isPending}
                    >
                      <Bell className="w-4 h-4 mr-2" />
                      Notify Low Stock
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-500/30 text-red-400 hover:bg-red-500/20"
                      onClick={() => sendOutOfStockNotificationMutation.mutate()}
                      disabled={sendOutOfStockNotificationMutation.isPending}
                    >
                      <Bell className="w-4 h-4 mr-2" />
                      Notify Out of Stock
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-blue-500/30 text-blue-400 hover:bg-blue-500/20"
                      onClick={() => runInventoryCheckMutation.mutate()}
                      disabled={runInventoryCheckMutation.isPending}
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Run Check
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {outOfStock && outOfStock.length > 0 && (
                    <div>
                      <h3 className="text-red-400 font-semibold mb-2 flex items-center gap-2">
                        <XCircle className="w-4 h-4" />
                        Out of Stock ({outOfStock.length})
                      </h3>
                      {outOfStock.map((item: InventoryItem) => (
                        <div key={item.id} className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 mb-2">
                          <div className="flex items-center justify-between">
                            <span className="text-white">Batch #{item.batchId}</span>
                            <Badge className="bg-red-500/20 text-red-400">OUT OF STOCK</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {lowStock && lowStock.length > 0 && (
                    <div>
                      <h3 className="text-amber-400 font-semibold mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Low Stock ({lowStock.length})
                      </h3>
                      {lowStock.map((item: InventoryItem) => (
                        <div key={item.id} className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 mb-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-white">Batch #{item.batchId}</span>
                              <span className="text-white/60 ml-2">
                                ({parseFloat(item.currentStock?.toString() || "0")} / {parseFloat(item.minimumStock?.toString() || "0")} min)
                              </span>
                            </div>
                            <Badge className="bg-amber-500/20 text-amber-400">LOW STOCK</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {(!lowStock || lowStock.length === 0) && (!outOfStock || outOfStock.length === 0) && (
                    <div className="text-center py-12">
                      <CheckCircle className="w-16 h-16 text-green-500/50 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-white mb-2">All Stock Levels OK</h3>
                      <p className="text-white/60">No items need attention</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Add Stock Dialog */}
      <Dialog open={showAddStock} onOpenChange={setShowAddStock}>
        <DialogContent className="bg-forest-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Add Stock</DialogTitle>
            <DialogDescription className="text-white/60">
              Add stock to {selectedInventory?.batch?.batchNumber || `Batch #${selectedInventory?.batchId}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Quantity to Add</Label>
              <Input
                type="number"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="0"
              />
            </div>
            <div>
              <Label>Reason</Label>
              <Input
                value={stockReason}
                onChange={(e) => setStockReason(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="e.g., New shipment received"
              />
            </div>
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                value={stockNotes}
                onChange={(e) => setStockNotes(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="Additional notes..."
              />
            </div>
            <Button
              onClick={() => {
                if (!selectedInventory || !stockQuantity) return;
                addStockMutation.mutate({
                  inventoryId: selectedInventory.id,
                  quantity: stockQuantity,
                  reason: stockReason || undefined,
                  notes: stockNotes || undefined,
                  referenceType: "PURCHASE",
                });
              }}
              className="w-full bg-green-500 hover:bg-green-600 text-white"
              disabled={addStockMutation.isPending}
            >
              {addStockMutation.isPending ? "Adding..." : "Add Stock"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Stock Dialog */}
      <Dialog open={showRemoveStock} onOpenChange={setShowRemoveStock}>
        <DialogContent className="bg-forest-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Remove Stock</DialogTitle>
            <DialogDescription className="text-white/60">
              Remove stock from {selectedInventory?.batch?.batchNumber || `Batch #${selectedInventory?.batchId}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Removal Type</Label>
              <Select value={removeType} onValueChange={(v) => setRemoveType(v as typeof removeType)}>
                <SelectTrigger className="bg-white/5 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STOCK_OUT">Stock Out (Sales/Distribution)</SelectItem>
                  <SelectItem value="DAMAGE">Damaged Goods</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="SAMPLE">Sample Distribution</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Quantity to Remove</Label>
              <Input
                type="number"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="0"
              />
            </div>
            <div>
              <Label>Reason</Label>
              <Input
                value={stockReason}
                onChange={(e) => setStockReason(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="e.g., Order #12345"
              />
            </div>
            <Button
              onClick={() => {
                if (!selectedInventory || !stockQuantity) return;
                removeStockMutation.mutate({
                  inventoryId: selectedInventory.id,
                  quantity: stockQuantity,
                  movementType: removeType,
                  reason: stockReason || undefined,
                  notes: stockNotes || undefined,
                });
              }}
              className="w-full bg-red-500 hover:bg-red-600 text-white"
              disabled={removeStockMutation.isPending}
            >
              {removeStockMutation.isPending ? "Removing..." : "Remove Stock"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock Dialog */}
      <Dialog open={showAdjustStock} onOpenChange={setShowAdjustStock}>
        <DialogContent className="bg-forest-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription className="text-white/60">
              Correct stock level for {selectedInventory?.batch?.batchNumber || `Batch #${selectedInventory?.batchId}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="p-3 rounded-lg bg-white/5">
              <p className="text-sm text-white/60">Current Stock</p>
              <p className="text-2xl font-bold text-white">
                {parseFloat(selectedInventory?.currentStock?.toString() || "0").toLocaleString()} {selectedInventory?.unitType}
              </p>
            </div>
            <div>
              <Label>New Stock Level</Label>
              <Input
                type="number"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="Enter correct stock level"
              />
            </div>
            <div>
              <Label>Reason for Adjustment *</Label>
              <Input
                value={stockReason}
                onChange={(e) => setStockReason(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="e.g., Physical count correction"
              />
            </div>
            <Button
              onClick={() => {
                if (!selectedInventory || !stockQuantity || !stockReason) {
                  toast.error("Please provide new stock level and reason");
                  return;
                }
                adjustStockMutation.mutate({
                  inventoryId: selectedInventory.id,
                  newStock: stockQuantity,
                  reason: stockReason,
                  notes: stockNotes || undefined,
                });
              }}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white"
              disabled={adjustStockMutation.isPending}
            >
              {adjustStockMutation.isPending ? "Adjusting..." : "Adjust Stock"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transfer Stock Dialog */}
      <Dialog open={showTransfer} onOpenChange={setShowTransfer}>
        <DialogContent className="bg-forest-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Transfer Stock</DialogTitle>
            <DialogDescription className="text-white/60">
              Transfer stock to a different location
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Quantity to Transfer</Label>
              <Input
                type="number"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="0"
              />
            </div>
            <div>
              <Label>From Location</Label>
              <Input
                value={transferFrom}
                onChange={(e) => setTransferFrom(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="Current location"
              />
            </div>
            <div>
              <Label>To Location</Label>
              <Input
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="New location"
              />
            </div>
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                value={stockNotes}
                onChange={(e) => setStockNotes(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="Transfer notes..."
              />
            </div>
            <Button
              onClick={() => {
                if (!selectedInventory || !stockQuantity || !transferFrom || !transferTo) {
                  toast.error("Please fill in all required fields");
                  return;
                }
                transferStockMutation.mutate({
                  inventoryId: selectedInventory.id,
                  quantity: stockQuantity,
                  fromLocation: transferFrom,
                  toLocation: transferTo,
                  notes: stockNotes || undefined,
                });
              }}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white"
              disabled={transferStockMutation.isPending}
            >
              {transferStockMutation.isPending ? "Transferring..." : "Transfer Stock"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
