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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
  Bell,
  BellRing,
  AlertTriangle,
  CheckCircle,
  Clock,
  Package,
  Plus,
  Settings,
  RefreshCw,
  ShoppingCart,
  AlarmClock,
  X,
  TrendingDown,
  Calendar
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";

export default function ReorderAlerts() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("alerts");
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [showSnoozeDialog, setShowSnoozeDialog] = useState(false);
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<number | null>(null);
  const [selectedInventory, setSelectedInventory] = useState<number | null>(null);
  const [snoozeDays, setSnoozeDays] = useState("7");
  const [snoozeReason, setSnoozeReason] = useState("");
  const [orderReference, setOrderReference] = useState("");

  // Config form state
  const [configForm, setConfigForm] = useState({
    reorderPoint: "",
    reorderQuantity: "",
    safetyStock: "0",
    leadTimeDays: 7,
    emailNotification: true,
    inAppNotification: true,
    alertFrequency: "ONCE" as "ONCE" | "DAILY" | "WEEKLY",
  });

  // Queries
  const { data: alerts, refetch: refetchAlerts } = trpc.reorderAlerts.getAll.useQuery();
  const { data: alertStats } = trpc.reorderAlerts.getStats.useQuery();
  const { data: configs, refetch: refetchConfigs } = trpc.reorderConfigs.getAll.useQuery();
  const { data: inventory } = trpc.inventory.getAllWithBatches.useQuery();

  // Mutations
  const utils = trpc.useUtils();

  const createConfigMutation = trpc.reorderConfigs.create.useMutation({
    onSuccess: () => {
      toast.success("Reorder configuration created");
      setShowConfigDialog(false);
      refetchConfigs();
      resetConfigForm();
    },
    onError: (error) => {
      toast.error(`Failed to create config: ${error.message}`);
    },
  });

  const checkAlertsMutation = trpc.reorderConfigs.checkAndTriggerAlerts.useMutation({
    onSuccess: (result) => {
      if (result.count > 0) {
        toast.success(`Triggered ${result.count} new alert(s)`);
      } else {
        toast.info("No new alerts triggered");
      }
      refetchAlerts();
      utils.notifications.getUnreadCount.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to check alerts: ${error.message}`);
    },
  });

  const acknowledgeMutation = trpc.reorderAlerts.acknowledge.useMutation({
    onSuccess: () => {
      toast.success("Alert acknowledged");
      refetchAlerts();
    },
  });

  const markOrderedMutation = trpc.reorderAlerts.markOrdered.useMutation({
    onSuccess: () => {
      toast.success("Alert marked as ordered");
      setShowOrderDialog(false);
      setOrderReference("");
      refetchAlerts();
    },
  });

  const resolveMutation = trpc.reorderAlerts.resolve.useMutation({
    onSuccess: () => {
      toast.success("Alert resolved");
      refetchAlerts();
    },
  });

  const snoozeMutation = trpc.reorderAlerts.snooze.useMutation({
    onSuccess: () => {
      toast.success("Alert snoozed");
      setShowSnoozeDialog(false);
      setSnoozeDays("7");
      setSnoozeReason("");
      refetchAlerts();
    },
  });

  const dismissMutation = trpc.reorderAlerts.dismiss.useMutation({
    onSuccess: () => {
      toast.success("Alert dismissed");
      refetchAlerts();
    },
  });

  const deleteConfigMutation = trpc.reorderConfigs.delete.useMutation({
    onSuccess: () => {
      toast.success("Configuration deleted");
      refetchConfigs();
    },
  });

  const resetConfigForm = () => {
    setConfigForm({
      reorderPoint: "",
      reorderQuantity: "",
      safetyStock: "0",
      leadTimeDays: 7,
      emailNotification: true,
      inAppNotification: true,
      alertFrequency: "ONCE",
    });
    setSelectedInventory(null);
  };

  const handleCreateConfig = () => {
    if (!selectedInventory) {
      toast.error("Please select an inventory item");
      return;
    }
    const inv = inventory?.find(i => i.id === selectedInventory);
    if (!inv) return;

    createConfigMutation.mutate({
      inventoryId: selectedInventory,
      batchId: inv.batchId,
      ...configForm,
    });
  };

  const getPriorityBadge = (priority: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className: string }> = {
      CRITICAL: { variant: "destructive", className: "bg-red-500" },
      HIGH: { variant: "destructive", className: "bg-orange-500" },
      MEDIUM: { variant: "secondary", className: "bg-yellow-500 text-black" },
      LOW: { variant: "outline", className: "" },
    };
    const c = config[priority] || config.LOW;
    return <Badge variant={c.variant} className={c.className}>{priority}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode }> = {
      PENDING: { variant: "destructive", icon: <AlertTriangle className="h-3 w-3 mr-1" /> },
      ACKNOWLEDGED: { variant: "secondary", icon: <CheckCircle className="h-3 w-3 mr-1" /> },
      ORDERED: { variant: "default", icon: <ShoppingCart className="h-3 w-3 mr-1" /> },
      RECEIVED: { variant: "outline", icon: <Package className="h-3 w-3 mr-1" /> },
      SNOOZED: { variant: "outline", icon: <AlarmClock className="h-3 w-3 mr-1" /> },
      DISMISSED: { variant: "outline", icon: <X className="h-3 w-3 mr-1" /> },
    };
    const c = config[status] || config.PENDING;
    return (
      <Badge variant={c.variant} className="flex items-center">
        {c.icon}
        {status}
      </Badge>
    );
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

  const pendingAlerts = alerts?.filter(a => a.status === "PENDING") || [];
  const activeAlerts = alerts?.filter(a => ["PENDING", "ACKNOWLEDGED", "ORDERED"].includes(a.status)) || [];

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
              <BellRing className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-gradient-gold">Reorder Alerts</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => checkAlertsMutation.mutate()}
              disabled={checkAlertsMutation.isPending}
            >
              {checkAlertsMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Check Alerts
            </Button>
          </div>
        </div>
      </header>

      <div className="container py-8">
        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-500">{alertStats?.pending || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Critical</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-500">{alertStats?.critical || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Ordered</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-500">{alertStats?.ordered || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">{alertStats?.resolved || 0}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Alerts
              {pendingAlerts.length > 0 && (
                <Badge variant="destructive" className="ml-1">{pendingAlerts.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="configs" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configurations
            </TabsTrigger>
          </TabsList>

          {/* Alerts Tab */}
          <TabsContent value="alerts" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Active Reorder Alerts</CardTitle>
                <CardDescription>
                  Items that have reached or are below their reorder point
                </CardDescription>
              </CardHeader>
              <CardContent>
                {activeAlerts.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No active alerts. All stock levels are healthy!</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Alert #</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Current Stock</TableHead>
                        <TableHead>Reorder Point</TableHead>
                        <TableHead>Days Left</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeAlerts.map((alert) => {
                        const inv = inventory?.find(i => i.id === alert.inventoryId);
                        return (
                          <TableRow key={alert.id}>
                            <TableCell className="font-mono text-sm">{alert.alertNumber}</TableCell>
                            <TableCell>
                              <div>
                                <span className="font-medium">{inv?.batch?.batchNumber || `Batch #${alert.batchId}`}</span>
                                <p className="text-xs text-muted-foreground">{inv?.batch?.floralType}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-red-500 font-medium">
                                {parseFloat(alert.currentStock?.toString() || "0").toFixed(0)}
                              </span>
                            </TableCell>
                            <TableCell>{parseFloat(alert.reorderPoint?.toString() || "0").toFixed(0)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <TrendingDown className="h-4 w-4 text-orange-500" />
                                <span className={alert.daysUntilDepletion && alert.daysUntilDepletion <= 7 ? "text-red-500 font-bold" : ""}>
                                  {alert.daysUntilDepletion || "N/A"} days
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>{getPriorityBadge(alert.priority)}</TableCell>
                            <TableCell>{getStatusBadge(alert.status)}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                {alert.status === "PENDING" && (
                                  <>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => acknowledgeMutation.mutate({ id: alert.id })}
                                    >
                                      Ack
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedAlert(alert.id);
                                        setShowSnoozeDialog(true);
                                      }}
                                    >
                                      <AlarmClock className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                                {(alert.status === "PENDING" || alert.status === "ACKNOWLEDGED") && (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedAlert(alert.id);
                                      setShowOrderDialog(true);
                                    }}
                                  >
                                    <ShoppingCart className="h-4 w-4 mr-1" />
                                    Order
                                  </Button>
                                )}
                                {alert.status === "ORDERED" && (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => resolveMutation.mutate({ id: alert.id })}
                                  >
                                    <Package className="h-4 w-4 mr-1" />
                                    Received
                                  </Button>
                                )}
                                {alert.status === "PENDING" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => dismissMutation.mutate({ id: alert.id })}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Configurations Tab */}
          <TabsContent value="configs" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Reorder Configurations</CardTitle>
                    <CardDescription>
                      Set up automatic reorder alerts for inventory items
                    </CardDescription>
                  </div>
                  <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Configuration
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Create Reorder Configuration</DialogTitle>
                        <DialogDescription>
                          Set up automatic alerts when stock reaches the reorder point
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Inventory Item</Label>
                          <Select
                            value={selectedInventory?.toString() || ""}
                            onValueChange={(v) => setSelectedInventory(parseInt(v))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select inventory item" />
                            </SelectTrigger>
                            <SelectContent>
                              {inventory?.map((inv) => (
                                <SelectItem key={inv.id} value={inv.id.toString()}>
                                  {inv.batch?.batchNumber} - {inv.batch?.floralType} ({inv.currentStock} in stock)
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Reorder Point</Label>
                            <Input
                              type="number"
                              value={configForm.reorderPoint}
                              onChange={(e) => setConfigForm({ ...configForm, reorderPoint: e.target.value })}
                              placeholder="e.g., 50"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Reorder Quantity</Label>
                            <Input
                              type="number"
                              value={configForm.reorderQuantity}
                              onChange={(e) => setConfigForm({ ...configForm, reorderQuantity: e.target.value })}
                              placeholder="e.g., 100"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Safety Stock</Label>
                            <Input
                              type="number"
                              value={configForm.safetyStock}
                              onChange={(e) => setConfigForm({ ...configForm, safetyStock: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Lead Time (days)</Label>
                            <Input
                              type="number"
                              value={configForm.leadTimeDays}
                              onChange={(e) => setConfigForm({ ...configForm, leadTimeDays: parseInt(e.target.value) })}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Alert Frequency</Label>
                          <Select
                            value={configForm.alertFrequency}
                            onValueChange={(v) => setConfigForm({ ...configForm, alertFrequency: v as "ONCE" | "DAILY" | "WEEKLY" })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ONCE">Once (until resolved)</SelectItem>
                              <SelectItem value="DAILY">Daily reminder</SelectItem>
                              <SelectItem value="WEEKLY">Weekly reminder</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>Email Notifications</Label>
                            <Switch
                              checked={configForm.emailNotification}
                              onCheckedChange={(v) => setConfigForm({ ...configForm, emailNotification: v })}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label>In-App Notifications</Label>
                            <Switch
                              checked={configForm.inAppNotification}
                              onCheckedChange={(v) => setConfigForm({ ...configForm, inAppNotification: v })}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setShowConfigDialog(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleCreateConfig}
                          disabled={createConfigMutation.isPending}
                        >
                          {createConfigMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                          Create
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {!configs || configs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No reorder configurations yet</p>
                    <p className="text-sm">Add configurations to receive automatic alerts</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Inventory Item</TableHead>
                        <TableHead>Reorder Point</TableHead>
                        <TableHead>Reorder Qty</TableHead>
                        <TableHead>Lead Time</TableHead>
                        <TableHead>Notifications</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {configs.map((config) => {
                        const inv = inventory?.find(i => i.id === config.inventoryId);
                        return (
                          <TableRow key={config.id}>
                            <TableCell>
                              <div>
                                <span className="font-medium">{inv?.batch?.batchNumber || `ID: ${config.inventoryId}`}</span>
                                <p className="text-xs text-muted-foreground">{inv?.batch?.floralType}</p>
                              </div>
                            </TableCell>
                            <TableCell>{config.reorderPoint}</TableCell>
                            <TableCell>{config.reorderQuantity}</TableCell>
                            <TableCell>{config.leadTimeDays} days</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                {config.emailNotification && <Badge variant="outline">Email</Badge>}
                                {config.inAppNotification && <Badge variant="outline">In-App</Badge>}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={config.isActive ? "default" : "secondary"}>
                                {config.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteConfigMutation.mutate({ id: config.id })}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Snooze Dialog */}
      <Dialog open={showSnoozeDialog} onOpenChange={setShowSnoozeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Snooze Alert</DialogTitle>
            <DialogDescription>
              Temporarily dismiss this alert for a specified period
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Snooze for (days)</Label>
              <Select value={snoozeDays} onValueChange={setSnoozeDays}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 day</SelectItem>
                  <SelectItem value="3">3 days</SelectItem>
                  <SelectItem value="7">1 week</SelectItem>
                  <SelectItem value="14">2 weeks</SelectItem>
                  <SelectItem value="30">1 month</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Textarea
                value={snoozeReason}
                onChange={(e) => setSnoozeReason(e.target.value)}
                placeholder="Why are you snoozing this alert?"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowSnoozeDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedAlert) {
                  snoozeMutation.mutate({
                    id: selectedAlert,
                    snoozeDays: parseInt(snoozeDays),
                    reason: snoozeReason || undefined,
                  });
                }
              }}
              disabled={snoozeMutation.isPending}
            >
              {snoozeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Snooze
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Order Dialog */}
      <Dialog open={showOrderDialog} onOpenChange={setShowOrderDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark as Ordered</DialogTitle>
            <DialogDescription>
              Record that a reorder has been placed for this item
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Order Reference (optional)</Label>
              <Input
                value={orderReference}
                onChange={(e) => setOrderReference(e.target.value)}
                placeholder="PO number or order ID"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowOrderDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedAlert) {
                  markOrderedMutation.mutate({
                    id: selectedAlert,
                    orderReference: orderReference || undefined,
                  });
                }
              }}
              disabled={markOrderedMutation.isPending}
            >
              {markOrderedMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <ShoppingCart className="h-4 w-4 mr-2" />
              Mark Ordered
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
