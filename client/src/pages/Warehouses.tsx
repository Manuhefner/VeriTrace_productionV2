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
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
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
  Warehouse,
  ArrowLeft, 
  Plus, 
  Building2,
  MapPin,
  Thermometer,
  Package,
  ArrowRightLeft,
  Edit,
  Trash2,
  Grid3X3,
  Layers,
  Box,
  RefreshCw,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Truck
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";

interface WarehouseData {
  id: number;
  name: string;
  code: string;
  address: string;
  city: string;
  region: string | null;
  country: string;
  postalCode: string | null;
  coordinates: { lat: number; lng: number } | null;
  totalCapacity: string | null;
  usedCapacity: string | null;
  capacityUnit: string;
  managerName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  operatingHours: string | null;
  temperatureControlled: boolean | null;
  minTemperature: string | null;
  maxTemperature: string | null;
  status: string;
}

interface ZoneData {
  id: number;
  warehouseId: number;
  name: string;
  code: string;
  zoneType: string;
  capacity: string | null;
  usedCapacity: string | null;
  temperatureMin: string | null;
  temperatureMax: string | null;
  humidityMin: string | null;
  humidityMax: string | null;
  status: string;
}

interface BinData {
  id: number;
  zoneId: number;
  warehouseId: number;
  binCode: string;
  aisle: string | null;
  rack: string | null;
  shelf: string | null;
  position: string | null;
  maxCapacity: string | null;
  currentOccupancy: string | null;
  capacityUnit: string;
  binType: string;
  status: string;
  currentBatchId: number | null;
  currentInventoryId: number | null;
}

interface TransferData {
  id: number;
  transferNumber: string;
  fromWarehouseId: number;
  toWarehouseId: number;
  batchId: number;
  inventoryId: number;
  quantity: string;
  status: string;
  priority: string;
  reason: string | null;
  notes: string | null;
  requestedByName: string | null;
  requestedAt: Date | string;
  approvedByName: string | null;
  approvedAt: Date | string | null;
  completedAt: Date | string | null;
}

export default function Warehouses() {
  const { user, loading: authLoading } = useAuth();
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseData | null>(null);
  const [selectedZone, setSelectedZone] = useState<ZoneData | null>(null);
  const [showCreateWarehouse, setShowCreateWarehouse] = useState(false);
  const [showCreateZone, setShowCreateZone] = useState(false);
  const [showCreateBin, setShowCreateBin] = useState(false);
  const [showCreateTransfer, setShowCreateTransfer] = useState(false);

  // Form states
  const [warehouseForm, setWarehouseForm] = useState({
    name: "",
    code: "",
    address: "",
    city: "",
    region: "",
    country: "Belgium",
    postalCode: "",
    totalCapacity: "",
    capacityUnit: "PALLETS" as const,
    managerName: "",
    contactEmail: "",
    contactPhone: "",
    operatingHours: "",
    temperatureControlled: false,
    minTemperature: "",
    maxTemperature: "",
  });

  const [zoneForm, setZoneForm] = useState({
    name: "",
    code: "",
    zoneType: "STORAGE" as const,
    capacity: "",
    temperatureMin: "",
    temperatureMax: "",
    humidityMin: "",
    humidityMax: "",
  });

  const [binForm, setBinForm] = useState({
    binCode: "",
    aisle: "",
    rack: "",
    shelf: "",
    position: "",
    maxCapacity: "",
    capacityUnit: "JARS" as const,
    binType: "STANDARD" as const,
  });

  const [transferForm, setTransferForm] = useState({
    fromWarehouseId: 0,
    toWarehouseId: 0,
    batchId: 0,
    inventoryId: 0,
    quantity: "",
    priority: "NORMAL" as const,
    reason: "",
    notes: "",
  });

  // Queries
  const { data: warehouses, isLoading: warehousesLoading, refetch: refetchWarehouses } = 
    trpc.warehouses.getAll.useQuery();
  const { data: warehouseStats } = 
    trpc.warehouses.getAllStats.useQuery();
  const { data: zones } = 
    trpc.storageZones.getByWarehouse.useQuery(
      { warehouseId: selectedWarehouse?.id || 0 },
      { enabled: !!selectedWarehouse }
    );
  const { data: bins } = 
    trpc.storageBins.getByZone.useQuery(
      { zoneId: selectedZone?.id || 0 },
      { enabled: !!selectedZone }
    );
  const { data: transfers, refetch: refetchTransfers } = 
    trpc.warehouseTransfers.getAll.useQuery();
  const { data: pendingTransfers } = 
    trpc.warehouseTransfers.getPending.useQuery();
  const { data: inventory } = 
    trpc.inventory.getAllWithBatches.useQuery();

  // Mutations
  const createWarehouseMutation = trpc.warehouses.create.useMutation({
    onSuccess: () => {
      toast.success("Warehouse created successfully");
      setShowCreateWarehouse(false);
      refetchWarehouses();
      resetWarehouseForm();
    },
    onError: (error) => {
      toast.error(`Failed to create warehouse: ${error.message}`);
    },
  });

  const createZoneMutation = trpc.storageZones.create.useMutation({
    onSuccess: () => {
      toast.success("Zone created successfully");
      setShowCreateZone(false);
      resetZoneForm();
    },
    onError: (error) => {
      toast.error(`Failed to create zone: ${error.message}`);
    },
  });

  const createBinMutation = trpc.storageBins.create.useMutation({
    onSuccess: () => {
      toast.success("Bin created successfully");
      setShowCreateBin(false);
      resetBinForm();
    },
    onError: (error) => {
      toast.error(`Failed to create bin: ${error.message}`);
    },
  });

  const createTransferMutation = trpc.warehouseTransfers.create.useMutation({
    onSuccess: () => {
      toast.success("Transfer request created");
      setShowCreateTransfer(false);
      refetchTransfers();
      resetTransferForm();
    },
    onError: (error) => {
      toast.error(`Failed to create transfer: ${error.message}`);
    },
  });

  const updateTransferStatusMutation = trpc.warehouseTransfers.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Transfer status updated");
      refetchTransfers();
    },
    onError: (error) => {
      toast.error(`Failed to update transfer: ${error.message}`);
    },
  });

  const executeTransferMutation = trpc.warehouseTransfers.execute.useMutation({
    onSuccess: () => {
      toast.success("Transfer completed successfully");
      refetchTransfers();
    },
    onError: (error) => {
      toast.error(`Failed to execute transfer: ${error.message}`);
    },
  });

  // Reset forms
  const resetWarehouseForm = () => {
    setWarehouseForm({
      name: "", code: "", address: "", city: "", region: "", country: "Belgium",
      postalCode: "", totalCapacity: "", capacityUnit: "PALLETS", managerName: "",
      contactEmail: "", contactPhone: "", operatingHours: "", temperatureControlled: false,
      minTemperature: "", maxTemperature: "",
    });
  };

  const resetZoneForm = () => {
    setZoneForm({
      name: "", code: "", zoneType: "STORAGE", capacity: "",
      temperatureMin: "", temperatureMax: "", humidityMin: "", humidityMax: "",
    });
  };

  const resetBinForm = () => {
    setBinForm({
      binCode: "", aisle: "", rack: "", shelf: "", position: "",
      maxCapacity: "", capacityUnit: "JARS", binType: "STANDARD",
    });
  };

  const resetTransferForm = () => {
    setTransferForm({
      fromWarehouseId: 0, toWarehouseId: 0, batchId: 0, inventoryId: 0,
      quantity: "", priority: "NORMAL", reason: "", notes: "",
    });
  };

  // Handlers
  const handleCreateWarehouse = () => {
    createWarehouseMutation.mutate(warehouseForm);
  };

  const handleCreateZone = () => {
    if (!selectedWarehouse) return;
    createZoneMutation.mutate({
      ...zoneForm,
      warehouseId: selectedWarehouse.id,
    });
  };

  const handleCreateBin = () => {
    if (!selectedZone || !selectedWarehouse) return;
    createBinMutation.mutate({
      ...binForm,
      zoneId: selectedZone.id,
      warehouseId: selectedWarehouse.id,
    });
  };

  const handleCreateTransfer = () => {
    createTransferMutation.mutate(transferForm);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      ACTIVE: { variant: "default", label: "Active" },
      INACTIVE: { variant: "secondary", label: "Inactive" },
      MAINTENANCE: { variant: "outline", label: "Maintenance" },
      CLOSED: { variant: "destructive", label: "Closed" },
      AVAILABLE: { variant: "default", label: "Available" },
      OCCUPIED: { variant: "secondary", label: "Occupied" },
      RESERVED: { variant: "outline", label: "Reserved" },
      BLOCKED: { variant: "destructive", label: "Blocked" },
      FULL: { variant: "destructive", label: "Full" },
      DRAFT: { variant: "outline", label: "Draft" },
      PENDING: { variant: "secondary", label: "Pending" },
      APPROVED: { variant: "default", label: "Approved" },
      IN_TRANSIT: { variant: "outline", label: "In Transit" },
      COMPLETED: { variant: "default", label: "Completed" },
      CANCELLED: { variant: "destructive", label: "Cancelled" },
      REJECTED: { variant: "destructive", label: "Rejected" },
    };
    const config = statusConfig[status] || { variant: "outline" as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const priorityConfig: Record<string, { className: string; label: string }> = {
      LOW: { className: "bg-gray-500", label: "Low" },
      NORMAL: { className: "bg-blue-500", label: "Normal" },
      HIGH: { className: "bg-amber-500", label: "High" },
      URGENT: { className: "bg-red-500", label: "Urgent" },
    };
    const config = priorityConfig[priority] || { className: "bg-gray-500", label: priority };
    return <Badge className={config.className}>{config.label}</Badge>;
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
              <Warehouse className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-gradient-gold">Warehouse Management</span>
            </div>
          </div>
          <Button onClick={() => setShowCreateWarehouse(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Warehouse
          </Button>
        </div>
      </header>

      <div className="container py-8">
        <Tabs defaultValue="warehouses" className="space-y-6">
          <TabsList className="grid w-full max-w-xl grid-cols-3">
            <TabsTrigger value="warehouses" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Warehouses
            </TabsTrigger>
            <TabsTrigger value="transfers" className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              Transfers
              {pendingTransfers && pendingTransfers.length > 0 && (
                <Badge variant="destructive" className="ml-1">{pendingTransfers.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <Grid3X3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
          </TabsList>

          {/* Warehouses Tab */}
          <TabsContent value="warehouses" className="space-y-6">
            {warehousesLoading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {warehouses?.map((wh) => {
                  const stats = warehouseStats?.find(s => s.warehouse.id === wh.id);
                  const utilization = stats?.utilizationPercent || 0;
                  return (
                    <Card 
                      key={wh.id} 
                      className="cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => setSelectedWarehouse(wh as WarehouseData)}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{wh.name}</CardTitle>
                          {getStatusBadge(wh.status)}
                        </div>
                        <CardDescription className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {wh.city}, {wh.country}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Code:</span>
                            <span className="font-mono">{wh.code}</span>
                          </div>
                          {wh.temperatureControlled && (
                            <div className="flex items-center gap-2 text-sm text-blue-500">
                              <Thermometer className="h-4 w-4" />
                              Temperature Controlled
                            </div>
                          )}
                          <div>
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-muted-foreground">Utilization</span>
                              <span>{utilization}%</span>
                            </div>
                            <Progress value={utilization} className="h-2" />
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Zones:</span>
                            <span>{stats?.totalZones || 0}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Bins:</span>
                            <span>{stats?.totalBins || 0}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Warehouse Detail Panel */}
            {selectedWarehouse && (
              <Card className="mt-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-primary" />
                        {selectedWarehouse.name}
                      </CardTitle>
                      <CardDescription>{selectedWarehouse.address}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setShowCreateZone(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Zone
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedWarehouse(null)}>
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <h4 className="font-semibold flex items-center gap-2">
                      <Layers className="h-4 w-4" />
                      Storage Zones
                    </h4>
                    {zones && zones.length > 0 ? (
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {zones.map((zone) => (
                          <Card 
                            key={zone.id}
                            className={`cursor-pointer transition-colors ${selectedZone?.id === zone.id ? 'border-primary' : 'hover:border-primary/50'}`}
                            onClick={() => setSelectedZone(zone as ZoneData)}
                          >
                            <CardHeader className="pb-2">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-sm">{zone.name}</CardTitle>
                                {getStatusBadge(zone.status)}
                              </div>
                            </CardHeader>
                            <CardContent className="text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Type:</span>
                                <Badge variant="outline">{zone.zoneType}</Badge>
                              </div>
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-muted-foreground">Code:</span>
                                <span className="font-mono">{zone.code}</span>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Layers className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No zones created yet</p>
                        <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowCreateZone(true)}>
                          <Plus className="h-4 w-4 mr-2" />
                          Create First Zone
                        </Button>
                      </div>
                    )}

                    {/* Zone Detail with Bins */}
                    {selectedZone && (
                      <div className="mt-6 p-4 border rounded-lg bg-muted/30">
                        <div className="flex items-center justify-between mb-4">
                          <h5 className="font-semibold flex items-center gap-2">
                            <Box className="h-4 w-4" />
                            Bins in {selectedZone.name}
                          </h5>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => setShowCreateBin(true)}>
                              <Plus className="h-4 w-4 mr-2" />
                              Add Bin
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setSelectedZone(null)}>
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        {bins && bins.length > 0 ? (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Bin Code</TableHead>
                                <TableHead>Location</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Capacity</TableHead>
                                <TableHead>Status</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {bins.map((bin) => (
                                <TableRow key={bin.id}>
                                  <TableCell className="font-mono">{bin.binCode}</TableCell>
                                  <TableCell>
                                    {[bin.aisle, bin.rack, bin.shelf, bin.position].filter(Boolean).join("-") || "-"}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="outline">{bin.binType}</Badge>
                                  </TableCell>
                                  <TableCell>
                                    {bin.currentOccupancy || 0}/{bin.maxCapacity || "∞"} {bin.capacityUnit}
                                  </TableCell>
                                  <TableCell>{getStatusBadge(bin.status)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        ) : (
                          <div className="text-center py-4 text-muted-foreground">
                            <p>No bins in this zone</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Transfers Tab */}
          <TabsContent value="transfers" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Warehouse Transfers</h2>
                <p className="text-muted-foreground">Manage inventory movements between facilities</p>
              </div>
              <Button onClick={() => setShowCreateTransfer(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Transfer
              </Button>
            </div>

            {/* Pending Transfers Alert */}
            {pendingTransfers && pendingTransfers.length > 0 && (
              <Card className="border-amber-500/50 bg-amber-500/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    Pending Approvals ({pendingTransfers.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {pendingTransfers.slice(0, 3).map((transfer) => (
                      <div key={transfer.id} className="flex items-center justify-between p-2 bg-background rounded">
                        <div>
                          <span className="font-mono text-sm">{transfer.transferNumber}</span>
                          <span className="text-muted-foreground text-sm ml-2">
                            {transfer.quantity} units
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => updateTransferStatusMutation.mutate({ id: transfer.id, status: "APPROVED" })}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => updateTransferStatusMutation.mutate({ id: transfer.id, status: "REJECTED" })}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* All Transfers Table */}
            <Card>
              <CardHeader>
                <CardTitle>All Transfers</CardTitle>
              </CardHeader>
              <CardContent>
                {transfers && transfers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Transfer #</TableHead>
                        <TableHead>From → To</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Requested</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transfers.map((transfer) => {
                        const fromWh = warehouses?.find(w => w.id === transfer.fromWarehouseId);
                        const toWh = warehouses?.find(w => w.id === transfer.toWarehouseId);
                        return (
                          <TableRow key={transfer.id}>
                            <TableCell className="font-mono">{transfer.transferNumber}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <span>{fromWh?.code || "?"}</span>
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                <span>{toWh?.code || "?"}</span>
                              </div>
                            </TableCell>
                            <TableCell>{transfer.quantity}</TableCell>
                            <TableCell>{getPriorityBadge(transfer.priority)}</TableCell>
                            <TableCell>{getStatusBadge(transfer.status)}</TableCell>
                            <TableCell>
                              {new Date(transfer.requestedAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              {transfer.status === "APPROVED" && (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => executeTransferMutation.mutate({ id: transfer.id })}
                                >
                                  <Truck className="h-4 w-4 mr-1" />
                                  Execute
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <ArrowRightLeft className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No transfers yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Warehouses</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{warehouses?.length || 0}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Zones</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {warehouseStats?.reduce((sum, s) => sum + s.totalZones, 0) || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Bins</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {warehouseStats?.reduce((sum, s) => sum + s.totalBins, 0) || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Pending Transfers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-amber-500">
                    {pendingTransfers?.length || 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Warehouse Utilization Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Warehouse Utilization</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {warehouseStats?.map((stat) => (
                    <div key={stat.warehouse.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{stat.warehouse.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {stat.occupiedBins}/{stat.totalBins} bins ({stat.utilizationPercent}%)
                        </span>
                      </div>
                      <Progress value={stat.utilizationPercent} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Warehouse Dialog */}
      <Dialog open={showCreateWarehouse} onOpenChange={setShowCreateWarehouse}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Warehouse</DialogTitle>
            <DialogDescription>Add a new storage facility to your network</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Warehouse Name</Label>
                <Input 
                  value={warehouseForm.name}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Main Distribution Center"
                />
              </div>
              <div className="space-y-2">
                <Label>Code</Label>
                <Input 
                  value={warehouseForm.code}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="WH-001"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input 
                value={warehouseForm.address}
                onChange={(e) => setWarehouseForm(f => ({ ...f, address: e.target.value }))}
                placeholder="123 Industrial Park"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>City</Label>
                <Input 
                  value={warehouseForm.city}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, city: e.target.value }))}
                  placeholder="Ghent"
                />
              </div>
              <div className="space-y-2">
                <Label>Region</Label>
                <Input 
                  value={warehouseForm.region}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, region: e.target.value }))}
                  placeholder="East Flanders"
                />
              </div>
              <div className="space-y-2">
                <Label>Postal Code</Label>
                <Input 
                  value={warehouseForm.postalCode}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, postalCode: e.target.value }))}
                  placeholder="9000"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Total Capacity</Label>
                <Input 
                  type="number"
                  value={warehouseForm.totalCapacity}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, totalCapacity: e.target.value }))}
                  placeholder="1000"
                />
              </div>
              <div className="space-y-2">
                <Label>Capacity Unit</Label>
                <Select 
                  value={warehouseForm.capacityUnit}
                  onValueChange={(v) => setWarehouseForm(f => ({ ...f, capacityUnit: v as typeof f.capacityUnit }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PALLETS">Pallets</SelectItem>
                    <SelectItem value="JARS">Jars</SelectItem>
                    <SelectItem value="KG">Kilograms</SelectItem>
                    <SelectItem value="CUBIC_METERS">Cubic Meters</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Manager Name</Label>
                <Input 
                  value={warehouseForm.managerName}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, managerName: e.target.value }))}
                  placeholder="John Smith"
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Email</Label>
                <Input 
                  type="email"
                  value={warehouseForm.contactEmail}
                  onChange={(e) => setWarehouseForm(f => ({ ...f, contactEmail: e.target.value }))}
                  placeholder="warehouse@example.com"
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Switch 
                checked={warehouseForm.temperatureControlled}
                onCheckedChange={(c) => setWarehouseForm(f => ({ ...f, temperatureControlled: c }))}
              />
              <Label>Temperature Controlled</Label>
            </div>
            {warehouseForm.temperatureControlled && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Min Temperature (°C)</Label>
                  <Input 
                    type="number"
                    value={warehouseForm.minTemperature}
                    onChange={(e) => setWarehouseForm(f => ({ ...f, minTemperature: e.target.value }))}
                    placeholder="15"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Temperature (°C)</Label>
                  <Input 
                    type="number"
                    value={warehouseForm.maxTemperature}
                    onChange={(e) => setWarehouseForm(f => ({ ...f, maxTemperature: e.target.value }))}
                    placeholder="25"
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreateWarehouse(false)}>Cancel</Button>
            <Button onClick={handleCreateWarehouse} disabled={createWarehouseMutation.isPending}>
              {createWarehouseMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Warehouse
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Zone Dialog */}
      <Dialog open={showCreateZone} onOpenChange={setShowCreateZone}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Storage Zone</DialogTitle>
            <DialogDescription>Add a new zone to {selectedWarehouse?.name}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Zone Name</Label>
                <Input 
                  value={zoneForm.name}
                  onChange={(e) => setZoneForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Zone A"
                />
              </div>
              <div className="space-y-2">
                <Label>Code</Label>
                <Input 
                  value={zoneForm.code}
                  onChange={(e) => setZoneForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="A"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Zone Type</Label>
              <Select 
                value={zoneForm.zoneType}
                onValueChange={(v) => setZoneForm(f => ({ ...f, zoneType: v as typeof f.zoneType }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECEIVING">Receiving</SelectItem>
                  <SelectItem value="STORAGE">Storage</SelectItem>
                  <SelectItem value="PICKING">Picking</SelectItem>
                  <SelectItem value="PACKING">Packing</SelectItem>
                  <SelectItem value="COLD_STORAGE">Cold Storage</SelectItem>
                  <SelectItem value="QUARANTINE">Quarantine</SelectItem>
                  <SelectItem value="RETURNS">Returns</SelectItem>
                  <SelectItem value="SHIPPING">Shipping</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Capacity</Label>
              <Input 
                type="number"
                value={zoneForm.capacity}
                onChange={(e) => setZoneForm(f => ({ ...f, capacity: e.target.value }))}
                placeholder="500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreateZone(false)}>Cancel</Button>
            <Button onClick={handleCreateZone} disabled={createZoneMutation.isPending}>
              {createZoneMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Zone
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Bin Dialog */}
      <Dialog open={showCreateBin} onOpenChange={setShowCreateBin}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Storage Bin</DialogTitle>
            <DialogDescription>Add a new bin to {selectedZone?.name}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Bin Code</Label>
              <Input 
                value={binForm.binCode}
                onChange={(e) => setBinForm(f => ({ ...f, binCode: e.target.value.toUpperCase() }))}
                placeholder="A-01-01"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div className="space-y-2">
                <Label>Aisle</Label>
                <Input 
                  value={binForm.aisle}
                  onChange={(e) => setBinForm(f => ({ ...f, aisle: e.target.value }))}
                  placeholder="A"
                />
              </div>
              <div className="space-y-2">
                <Label>Rack</Label>
                <Input 
                  value={binForm.rack}
                  onChange={(e) => setBinForm(f => ({ ...f, rack: e.target.value }))}
                  placeholder="01"
                />
              </div>
              <div className="space-y-2">
                <Label>Shelf</Label>
                <Input 
                  value={binForm.shelf}
                  onChange={(e) => setBinForm(f => ({ ...f, shelf: e.target.value }))}
                  placeholder="01"
                />
              </div>
              <div className="space-y-2">
                <Label>Position</Label>
                <Input 
                  value={binForm.position}
                  onChange={(e) => setBinForm(f => ({ ...f, position: e.target.value }))}
                  placeholder="01"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Max Capacity</Label>
                <Input 
                  type="number"
                  value={binForm.maxCapacity}
                  onChange={(e) => setBinForm(f => ({ ...f, maxCapacity: e.target.value }))}
                  placeholder="100"
                />
              </div>
              <div className="space-y-2">
                <Label>Bin Type</Label>
                <Select 
                  value={binForm.binType}
                  onValueChange={(v) => setBinForm(f => ({ ...f, binType: v as typeof f.binType }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STANDARD">Standard</SelectItem>
                    <SelectItem value="BULK">Bulk</SelectItem>
                    <SelectItem value="PICK">Pick</SelectItem>
                    <SelectItem value="OVERFLOW">Overflow</SelectItem>
                    <SelectItem value="RESERVE">Reserve</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreateBin(false)}>Cancel</Button>
            <Button onClick={handleCreateBin} disabled={createBinMutation.isPending}>
              {createBinMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Bin
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Transfer Dialog */}
      <Dialog open={showCreateTransfer} onOpenChange={setShowCreateTransfer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Transfer Request</DialogTitle>
            <DialogDescription>Request inventory movement between warehouses</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>From Warehouse</Label>
                <Select 
                  value={transferForm.fromWarehouseId.toString()}
                  onValueChange={(v) => setTransferForm(f => ({ ...f, fromWarehouseId: parseInt(v) }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.map(wh => (
                      <SelectItem key={wh.id} value={wh.id.toString()}>{wh.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>To Warehouse</Label>
                <Select 
                  value={transferForm.toWarehouseId.toString()}
                  onValueChange={(v) => setTransferForm(f => ({ ...f, toWarehouseId: parseInt(v) }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.filter(wh => wh.id !== transferForm.fromWarehouseId).map(wh => (
                      <SelectItem key={wh.id} value={wh.id.toString()}>{wh.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Inventory Item</Label>
              <Select 
                value={transferForm.inventoryId.toString()}
                onValueChange={(v) => {
                  const inv = inventory?.find(i => i.id === parseInt(v));
                  setTransferForm(f => ({ 
                    ...f, 
                    inventoryId: parseInt(v),
                    batchId: inv?.batchId || 0
                  }));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select inventory" />
                </SelectTrigger>
                <SelectContent>
                  {inventory?.map(inv => (
                    <SelectItem key={inv.id} value={inv.id.toString()}>
                      {inv.batch?.batchNumber || `Batch #${inv.batchId}`} - {inv.currentStock} {inv.unitType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input 
                  type="number"
                  value={transferForm.quantity}
                  onChange={(e) => setTransferForm(f => ({ ...f, quantity: e.target.value }))}
                  placeholder="100"
                />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select 
                  value={transferForm.priority}
                  onValueChange={(v) => setTransferForm(f => ({ ...f, priority: v as typeof f.priority }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="NORMAL">Normal</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea 
                value={transferForm.reason}
                onChange={(e) => setTransferForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="Reason for transfer..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreateTransfer(false)}>Cancel</Button>
            <Button onClick={handleCreateTransfer} disabled={createTransferMutation.isPending}>
              {createTransferMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Transfer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
