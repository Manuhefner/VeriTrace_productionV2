import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  ArrowLeft, 
  ScanLine,
  Package,
  Search,
  History,
  Plus,
  Minus,
  CheckCircle,
  XCircle,
  AlertTriangle,
  QrCode,
  Barcode,
  Printer,
  Download,
  RefreshCw,
  ArrowRightLeft
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";
import BarcodeScanner from "@/components/BarcodeScanner";

interface ScanHistoryItem {
  id: string;
  code: string;
  format: string;
  action: string;
  timestamp: Date;
  batchNumber?: string;
  success: boolean;
}

interface BatchInfo {
  id: number;
  batchNumber: string;
  floralType: string;
  verificationStatus: string;
  quantity: string | null;
}

interface InventoryInfo {
  id: number;
  batchId: number;
  currentStock: string;
  unitType: string;
  status: string;
}

export default function BarcodeScanning() {
  const { user, loading: authLoading } = useAuth();
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([]);
  const [lastScannedBatch, setLastScannedBatch] = useState<BatchInfo | null>(null);
  const [lastScannedInventory, setLastScannedInventory] = useState<InventoryInfo | null>(null);
  const [showQuickAction, setShowQuickAction] = useState(false);
  const [quickActionType, setQuickActionType] = useState<"add" | "remove" | "transfer">("add");
  const [quickActionQuantity, setQuickActionQuantity] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [searchResults, setSearchResults] = useState<BatchInfo[]>([]);

  // Queries
  const { data: batches } = trpc.batches.getAll.useQuery();
  const { data: inventory } = trpc.inventory.getAllWithBatches.useQuery();

  // Mutations
  const addStockMutation = trpc.inventory.addStock.useMutation({
    onSuccess: () => {
      toast.success("Stock added successfully");
      setShowQuickAction(false);
      setQuickActionQuantity("");
    },
    onError: (error) => {
      toast.error(`Failed to add stock: ${error.message}`);
    },
  });

  const removeStockMutation = trpc.inventory.removeStock.useMutation({
    onSuccess: () => {
      toast.success("Stock removed successfully");
      setShowQuickAction(false);
      setQuickActionQuantity("");
    },
    onError: (error) => {
      toast.error(`Failed to remove stock: ${error.message}`);
    },
  });

  // Handle barcode scan
  const handleScan = (code: string, format: string) => {
    // Add to history
    const historyItem: ScanHistoryItem = {
      id: Date.now().toString(),
      code,
      format,
      action: "lookup",
      timestamp: new Date(),
      success: false,
    };

    // Try to find batch by batch number or QR code content
    const foundBatch = batches?.find(
      (b) => b.batchNumber === code || b.qrCodeUrl?.includes(code)
    );

    if (foundBatch) {
      historyItem.batchNumber = foundBatch.batchNumber;
      historyItem.success = true;
      setLastScannedBatch(foundBatch as BatchInfo);
      
      // Find associated inventory
      const foundInventory = inventory?.find((i) => i.batchId === foundBatch.id);
      if (foundInventory) {
        setLastScannedInventory(foundInventory as InventoryInfo);
      } else {
        setLastScannedInventory(null);
      }
      
      toast.success(`Found batch: ${foundBatch.batchNumber}`);
    } else {
      toast.error("No matching batch found");
      setLastScannedBatch(null);
      setLastScannedInventory(null);
    }

    setScanHistory((prev) => [historyItem, ...prev.slice(0, 49)]);
  };

  // Handle manual code entry
  const handleManualLookup = () => {
    if (!manualCode.trim()) return;
    handleScan(manualCode.trim(), "MANUAL");
    setManualCode("");
  };

  // Handle search
  const handleSearch = (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    
    const results = batches?.filter(
      (b) =>
        b.batchNumber.toLowerCase().includes(query.toLowerCase()) ||
        b.floralType.toLowerCase().includes(query.toLowerCase())
    ) || [];
    
    setSearchResults(results.slice(0, 10) as BatchInfo[]);
  };

  // Handle quick action
  const handleQuickAction = () => {
    if (!lastScannedInventory || !quickActionQuantity) return;

    const quantity = parseFloat(quickActionQuantity);
    if (isNaN(quantity) || quantity <= 0) {
      toast.error("Please enter a valid quantity");
      return;
    }

    const currentStock = parseFloat(lastScannedInventory.currentStock || "0");
    let movementType: "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT" = "ADJUSTMENT";
    let newStock = currentStock;

    if (quickActionType === "add") {
      movementType = "STOCK_IN";
      newStock = currentStock + quantity;
    } else if (quickActionType === "remove") {
      movementType = "STOCK_OUT";
      newStock = currentStock - quantity;
      if (newStock < 0) {
        toast.error("Cannot remove more than available stock");
        return;
      }
    }

    if (quickActionType === "add") {
      addStockMutation.mutate({
        inventoryId: lastScannedInventory.id,
        quantity: quantity.toString(),
        reason: "Quick add via barcode scan",
      });
    } else {
      removeStockMutation.mutate({
        inventoryId: lastScannedInventory.id,
        quantity: quantity.toString(),
        movementType: "STOCK_OUT",
        reason: "Quick remove via barcode scan",
      });
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      VERIFIED: { variant: "default", label: "Verified" },
      PENDING: { variant: "secondary", label: "Pending" },
      FLAGGED: { variant: "destructive", label: "Flagged" },
      IN_STOCK: { variant: "default", label: "In Stock" },
      LOW_STOCK: { variant: "outline", label: "Low Stock" },
      OUT_OF_STOCK: { variant: "destructive", label: "Out of Stock" },
    };
    const config = statusConfig[status] || { variant: "outline" as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    window.location.href = getLoginUrl();
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <ScanLine className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-gradient-gold">Barcode Scanner</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container py-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Scanner Panel */}
          <div className="space-y-6">
            <BarcodeScanner
              onScan={handleScan}
              continuous={true}
              onError={(err) => console.error("Scanner error:", err)}
            />

            {/* Manual Entry */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  Manual Entry
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    value={manualCode}
                    onChange={(e) => {
                      setManualCode(e.target.value);
                      handleSearch(e.target.value);
                    }}
                    placeholder="Enter batch number or scan code..."
                    onKeyDown={(e) => e.key === "Enter" && handleManualLookup()}
                  />
                  <Button onClick={handleManualLookup}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
                
                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="mt-3 border rounded-lg divide-y">
                    {searchResults.map((batch) => (
                      <div
                        key={batch.id}
                        className="p-2 hover:bg-muted cursor-pointer flex items-center justify-between"
                        onClick={() => {
                          handleScan(batch.batchNumber, "SEARCH");
                          setSearchResults([]);
                          setManualCode("");
                        }}
                      >
                        <div>
                          <span className="font-mono">{batch.batchNumber}</span>
                          <span className="text-sm text-muted-foreground ml-2">{batch.floralType}</span>
                        </div>
                        {getStatusBadge(batch.verificationStatus)}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="space-y-6">
            {/* Scanned Batch Info */}
            {lastScannedBatch ? (
              <Card className="border-primary/50">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5 text-primary" />
                      Batch Found
                    </CardTitle>
                    {getStatusBadge(lastScannedBatch.verificationStatus)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Batch Number</Label>
                      <p className="font-mono text-lg">{lastScannedBatch.batchNumber}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Floral Type</Label>
                      <p className="text-lg">{lastScannedBatch.floralType}</p>
                    </div>
                  </div>

                  {lastScannedInventory && (
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <h4 className="font-semibold mb-2">Inventory Status</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-muted-foreground">Current Stock</Label>
                          <p className="text-2xl font-bold">
                            {lastScannedInventory.currentStock} {lastScannedInventory.unitType}
                          </p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground">Status</Label>
                          <div className="mt-1">{getStatusBadge(lastScannedInventory.status)}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setQuickActionType("add");
                        setShowQuickAction(true);
                      }}
                      disabled={!lastScannedInventory}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Stock
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setQuickActionType("remove");
                        setShowQuickAction(true);
                      }}
                      disabled={!lastScannedInventory}
                    >
                      <Minus className="h-4 w-4 mr-2" />
                      Remove Stock
                    </Button>
                    <Link href={`/verify/${lastScannedBatch.batchNumber}`}>
                      <Button variant="outline">
                        <QrCode className="h-4 w-4 mr-2" />
                        View Details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <ScanLine className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-semibold mb-2">No Batch Scanned</h3>
                  <p className="text-muted-foreground">
                    Scan a barcode or QR code to view batch details
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Scan History */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Scan History
                </CardTitle>
                <CardDescription>Recent scans from this session</CardDescription>
              </CardHeader>
              <CardContent>
                {scanHistory.length > 0 ? (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {scanHistory.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2 bg-muted/50 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          {item.success ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <div>
                            <p className="font-mono text-sm">{item.code}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.format} • {new Date(item.timestamp).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                        {item.batchNumber && (
                          <Badge variant="outline">{item.batchNumber}</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No scans yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Tips */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Quick Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <QrCode className="h-4 w-4 mt-0.5 text-primary" />
                    <span>Scan QR codes from honey jars to quickly look up batch information</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Barcode className="h-4 w-4 mt-0.5 text-primary" />
                    <span>Supports QR codes, Code 128, Code 39, EAN-13, and UPC barcodes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Plus className="h-4 w-4 mt-0.5 text-primary" />
                    <span>Use quick actions to add or remove stock after scanning</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Quick Action Dialog */}
      <Dialog open={showQuickAction} onOpenChange={setShowQuickAction}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {quickActionType === "add" ? "Add Stock" : "Remove Stock"}
            </DialogTitle>
            <DialogDescription>
              {quickActionType === "add"
                ? "Add inventory to this batch"
                : "Remove inventory from this batch"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {lastScannedBatch && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-mono">{lastScannedBatch.batchNumber}</p>
                <p className="text-sm text-muted-foreground">{lastScannedBatch.floralType}</p>
              </div>
            )}
            <div className="space-y-2">
              <Label>Quantity ({lastScannedInventory?.unitType || "units"})</Label>
              <Input
                type="number"
                value={quickActionQuantity}
                onChange={(e) => setQuickActionQuantity(e.target.value)}
                placeholder="Enter quantity"
                min="0"
                step="0.01"
              />
            </div>
            {lastScannedInventory && (
              <p className="text-sm text-muted-foreground">
                Current stock: {lastScannedInventory.currentStock} {lastScannedInventory.unitType}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowQuickAction(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleQuickAction}
              disabled={addStockMutation.isPending || removeStockMutation.isPending || !quickActionQuantity}
              variant={quickActionType === "remove" ? "destructive" : "default"}
            >
              {(addStockMutation.isPending || removeStockMutation.isPending) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {quickActionType === "add" ? (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Stock
                </>
              ) : (
                <>
                  <Minus className="h-4 w-4 mr-2" />
                  Remove Stock
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* CSS for scanning animation */}
      <style>{`
        @keyframes scan {
          0%, 100% { top: 33%; }
          50% { top: 66%; }
        }
        .animate-scan {
          animation: scan 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
