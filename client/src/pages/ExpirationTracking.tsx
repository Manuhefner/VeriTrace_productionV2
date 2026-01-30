import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
  ArrowLeft, 
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Package,
  RefreshCw,
  Settings,
  Trash2,
  Archive,
  Timer,
  CalendarDays,
  Bell
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";

export default function ExpirationTracking() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedBatch, setSelectedBatch] = useState<number | null>(null);
  const [showSetExpiryDialog, setShowSetExpiryDialog] = useState(false);
  const [showDisposeDialog, setShowDisposeDialog] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<number | null>(null);
  const [disposeNotes, setDisposeNotes] = useState("");
  const [expiryForm, setExpiryForm] = useState({
    batchId: 0,
    expiryDate: "",
    shelfLifeDays: "730",
  });

  // Queries
  const { data: stats, refetch: refetchStats } = trpc.expirationAlerts.getStats.useQuery();
  const { data: alerts, refetch: refetchAlerts } = trpc.expirationAlerts.getAll.useQuery();
  const { data: activeAlerts } = trpc.expirationAlerts.getActive.useQuery();
  const { data: batches } = trpc.batches.getAll.useQuery();
  const { data: batchesWithExpiry, refetch: refetchBatches } = trpc.batchExpiry.getWithExpiry.useQuery();
  const { data: expiring7 } = trpc.batchExpiry.getExpiringWithin.useQuery({ days: 7 });
  const { data: expiring30 } = trpc.batchExpiry.getExpiringWithin.useQuery({ days: 30 });
  const { data: expired } = trpc.batchExpiry.getExpired.useQuery();

  // Mutations
  const setExpiryMutation = trpc.batchExpiry.setExpiry.useMutation({
    onSuccess: () => {
      toast.success("Expiry date set successfully");
      setShowSetExpiryDialog(false);
      refetchBatches();
      setExpiryForm({ batchId: 0, expiryDate: "", shelfLifeDays: "730" });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const autoCalculateMutation = trpc.batchExpiry.autoCalculateExpiry.useMutation({
    onSuccess: (data) => {
      toast.success(`Expiry date calculated: ${new Date(data.expiryDate).toLocaleDateString()}`);
      refetchBatches();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const checkAlertsMutation = trpc.expirationAlerts.checkAndCreate.useMutation({
    onSuccess: (data) => {
      if (data.created > 0) {
        toast.success(`Created ${data.created} new expiration alerts`);
      } else {
        toast.info("No new alerts to create");
      }
      refetchAlerts();
      refetchStats();
    },
  });

  const acknowledgeMutation = trpc.expirationAlerts.acknowledge.useMutation({
    onSuccess: () => {
      toast.success("Alert acknowledged");
      refetchAlerts();
      refetchStats();
    },
  });

  const quarantineMutation = trpc.expirationAlerts.quarantine.useMutation({
    onSuccess: () => {
      toast.success("Batch quarantined");
      refetchAlerts();
      refetchStats();
    },
  });

  const disposeMutation = trpc.expirationAlerts.dispose.useMutation({
    onSuccess: () => {
      toast.success("Batch disposed");
      setShowDisposeDialog(false);
      setDisposeNotes("");
      refetchAlerts();
      refetchStats();
    },
  });

  const dismissMutation = trpc.expirationAlerts.dismiss.useMutation({
    onSuccess: () => {
      toast.info("Alert dismissed");
      refetchAlerts();
      refetchStats();
    },
  });

  const handleSetExpiry = () => {
    if (!expiryForm.batchId || !expiryForm.expiryDate) {
      toast.error("Please select a batch and set an expiry date");
      return;
    }
    setExpiryMutation.mutate({
      batchId: expiryForm.batchId,
      expiryDate: new Date(expiryForm.expiryDate),
      shelfLifeDays: parseInt(expiryForm.shelfLifeDays),
    });
  };

  const getDaysUntilExpiry = (expiryDate: Date) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    return Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryStatusColor = (days: number) => {
    if (days <= 0) return "bg-red-500";
    if (days <= 3) return "bg-red-500";
    if (days <= 7) return "bg-orange-500";
    if (days <= 14) return "bg-yellow-500";
    if (days <= 30) return "bg-blue-500";
    return "bg-green-500";
  };

  const getExpiryStatusText = (days: number) => {
    if (days <= 0) return "EXPIRED";
    if (days <= 3) return "CRITICAL";
    if (days <= 7) return "HIGH";
    if (days <= 14) return "MEDIUM";
    if (days <= 30) return "LOW";
    return "OK";
  };

  const getPriorityBadge = (priority: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className?: string }> = {
      CRITICAL: { variant: "destructive" },
      HIGH: { variant: "default", className: "bg-orange-500" },
      MEDIUM: { variant: "secondary", className: "bg-yellow-500 text-black" },
      LOW: { variant: "outline" },
    };
    const c = config[priority] || config.LOW;
    return <Badge variant={c.variant} className={c.className}>{priority}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode }> = {
      PENDING: { variant: "destructive", icon: <AlertTriangle className="h-3 w-3 mr-1" /> },
      ACKNOWLEDGED: { variant: "secondary", icon: <CheckCircle className="h-3 w-3 mr-1" /> },
      QUARANTINED: { variant: "default", icon: <Archive className="h-3 w-3 mr-1" /> },
      DISPOSED: { variant: "outline", icon: <Trash2 className="h-3 w-3 mr-1" /> },
      EXTENDED: { variant: "outline", icon: <Calendar className="h-3 w-3 mr-1" /> },
      DISMISSED: { variant: "outline", icon: <XCircle className="h-3 w-3 mr-1" /> },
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

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Timer className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-gradient-gold">Expiration Tracking</span>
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
            <Dialog open={showSetExpiryDialog} onOpenChange={setShowSetExpiryDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Calendar className="h-4 w-4 mr-2" />
                  Set Expiry
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Set Batch Expiry Date</DialogTitle>
                  <DialogDescription>
                    Set or update the expiration date for a honey batch
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Select Batch</Label>
                    <Select
                      value={expiryForm.batchId.toString()}
                      onValueChange={(v) => setExpiryForm({ ...expiryForm, batchId: parseInt(v) })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a batch" />
                      </SelectTrigger>
                      <SelectContent>
                        {batches?.map((batch) => (
                          <SelectItem key={batch.id} value={batch.id.toString()}>
                            {batch.batchNumber} - {batch.floralType}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Expiry Date</Label>
                    <Input
                      type="date"
                      value={expiryForm.expiryDate}
                      onChange={(e) => setExpiryForm({ ...expiryForm, expiryDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Shelf Life (days)</Label>
                    <Input
                      type="number"
                      value={expiryForm.shelfLifeDays}
                      onChange={(e) => setExpiryForm({ ...expiryForm, shelfLifeDays: e.target.value })}
                      placeholder="730 (2 years)"
                    />
                  </div>
                  {expiryForm.batchId > 0 && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => autoCalculateMutation.mutate({ batchId: expiryForm.batchId })}
                      disabled={autoCalculateMutation.isPending}
                    >
                      {autoCalculateMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <CalendarDays className="h-4 w-4 mr-2" />
                      )}
                      Auto-Calculate from Harvest Date
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setShowSetExpiryDialog(false)}>
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleSetExpiry}
                    disabled={setExpiryMutation.isPending}
                  >
                    {setExpiryMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Set Expiry
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="container py-6">
        {/* Stats Cards */}
        <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-6 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-500">{stats?.critical || 0}</div>
              <p className="text-sm text-muted-foreground">Critical Alerts</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-500">{stats?.batchesExpiring7Days || 0}</div>
              <p className="text-sm text-muted-foreground">Expiring in 7 Days</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-500">{stats?.batchesExpiring30Days || 0}</div>
              <p className="text-sm text-muted-foreground">Expiring in 30 Days</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">{stats?.expiredBatches || 0}</div>
              <p className="text-sm text-muted-foreground">Expired Batches</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-500">{stats?.quarantined || 0}</div>
              <p className="text-sm text-muted-foreground">Quarantined</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats?.totalAlerts || 0}</div>
              <p className="text-sm text-muted-foreground">Total Alerts</p>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            <TabsTrigger value="batches">All Batches</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Critical Alerts */}
            {activeAlerts && activeAlerts.length > 0 && (
              <Card className="border-red-500/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-500">
                    <AlertTriangle className="h-5 w-5" />
                    Active Expiration Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {activeAlerts.slice(0, 5).map((alert) => (
                      <div
                        key={alert.id}
                        className="flex items-center justify-between p-3 bg-muted rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${getExpiryStatusColor(alert.daysUntilExpiry)}`} />
                          <div>
                            <p className="font-medium">{alert.batch?.batchNumber}</p>
                            <p className="text-sm text-muted-foreground">
                              {alert.batch?.floralType} - {alert.daysUntilExpiry} days remaining
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getPriorityBadge(alert.priority)}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => acknowledgeMutation.mutate({ id: alert.id })}
                          >
                            Acknowledge
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Expiring Soon */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-orange-500" />
                    Expiring Within 7 Days
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!expiring7 || expiring7.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No batches expiring soon</p>
                  ) : (
                    <div className="space-y-2">
                      {expiring7.map((batch) => {
                        const days = getDaysUntilExpiry(batch.expiryDate!);
                        return (
                          <div key={batch.id} className="flex items-center justify-between p-2 bg-muted rounded">
                            <div>
                              <p className="font-medium">{batch.batchNumber}</p>
                              <p className="text-xs text-muted-foreground">{batch.floralType}</p>
                            </div>
                            <div className="text-right">
                              <Badge className={getExpiryStatusColor(days)}>
                                {days <= 0 ? "EXPIRED" : `${days} days`}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-yellow-500" />
                    Expiring Within 30 Days
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!expiring30 || expiring30.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No batches expiring in 30 days</p>
                  ) : (
                    <div className="space-y-2">
                      {expiring30.slice(0, 5).map((batch) => {
                        const days = getDaysUntilExpiry(batch.expiryDate!);
                        return (
                          <div key={batch.id} className="flex items-center justify-between p-2 bg-muted rounded">
                            <div>
                              <p className="font-medium">{batch.batchNumber}</p>
                              <p className="text-xs text-muted-foreground">{batch.floralType}</p>
                            </div>
                            <div className="text-right">
                              <Badge className={getExpiryStatusColor(days)}>
                                {days} days
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Expired Batches */}
            {expired && expired.length > 0 && (
              <Card className="border-red-500">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-500">
                    <XCircle className="h-5 w-5" />
                    Expired Batches - Action Required
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Batch</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Expired On</TableHead>
                        <TableHead>Days Expired</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expired.map((batch) => {
                        const days = Math.abs(getDaysUntilExpiry(batch.expiryDate!));
                        return (
                          <TableRow key={batch.id}>
                            <TableCell className="font-mono">{batch.batchNumber}</TableCell>
                            <TableCell>{batch.floralType}</TableCell>
                            <TableCell>{new Date(batch.expiryDate!).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <Badge variant="destructive">{days} days ago</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm">
                                  <Archive className="h-4 w-4 mr-1" />
                                  Quarantine
                                </Button>
                                <Button variant="destructive" size="sm">
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Dispose
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Alerts Tab */}
          <TabsContent value="alerts">
            <Card>
              <CardHeader>
                <CardTitle>All Expiration Alerts</CardTitle>
                <CardDescription>
                  Manage expiration warnings and take action on expiring batches
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!alerts || alerts.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Timer className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No expiration alerts</p>
                    <p className="text-sm">Click "Check Alerts" to scan for expiring batches</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Alert #</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Expiry Date</TableHead>
                        <TableHead>Days Left</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alerts.map((alert) => (
                        <TableRow key={alert.id}>
                          <TableCell className="font-mono text-sm">{alert.alertNumber}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{alert.batch?.batchNumber}</p>
                              <p className="text-xs text-muted-foreground">{alert.batch?.floralType}</p>
                            </div>
                          </TableCell>
                          <TableCell>{new Date(alert.expiryDate).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${getExpiryStatusColor(alert.daysUntilExpiry)}`} />
                              <span className={alert.daysUntilExpiry <= 0 ? "text-red-500 font-bold" : ""}>
                                {alert.daysUntilExpiry <= 0 ? "EXPIRED" : `${alert.daysUntilExpiry} days`}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{getPriorityBadge(alert.priority)}</TableCell>
                          <TableCell>{getStatusBadge(alert.status)}</TableCell>
                          <TableCell>
                            {alert.status === "PENDING" && (
                              <div className="flex gap-1">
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
                                  onClick={() => quarantineMutation.mutate({ id: alert.id })}
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAlert(alert.id);
                                    setShowDisposeDialog(true);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                            {alert.status === "ACKNOWLEDGED" && (
                              <div className="flex gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => quarantineMutation.mutate({ id: alert.id })}
                                >
                                  <Archive className="h-4 w-4 mr-1" />
                                  Quarantine
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAlert(alert.id);
                                    setShowDisposeDialog(true);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Dispose
                                </Button>
                              </div>
                            )}
                            {(alert.status === "QUARANTINED" || alert.status === "DISPOSED" || alert.status === "DISMISSED") && (
                              <span className="text-sm text-muted-foreground">
                                {alert.actionTakenAt ? new Date(alert.actionTakenAt).toLocaleDateString() : "-"}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* All Batches Tab */}
          <TabsContent value="batches">
            <Card>
              <CardHeader>
                <CardTitle>Batch Expiration Overview</CardTitle>
                <CardDescription>
                  View and manage expiration dates for all honey batches
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch Number</TableHead>
                      <TableHead>Floral Type</TableHead>
                      <TableHead>Harvest Date</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Shelf Life</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batches?.map((batch) => {
                      const days = batch.expiryDate ? getDaysUntilExpiry(batch.expiryDate) : null;
                      return (
                        <TableRow key={batch.id}>
                          <TableCell className="font-mono">{batch.batchNumber}</TableCell>
                          <TableCell>{batch.floralType}</TableCell>
                          <TableCell>{new Date(batch.harvestDate).toLocaleDateString()}</TableCell>
                          <TableCell>
                            {batch.expiryDate ? (
                              new Date(batch.expiryDate).toLocaleDateString()
                            ) : (
                              <span className="text-muted-foreground">Not set</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {days !== null ? (
                              <Badge className={getExpiryStatusColor(days)}>
                                {getExpiryStatusText(days)}
                              </Badge>
                            ) : (
                              <Badge variant="outline">Unknown</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {batch.shelfLifeDays ? `${batch.shelfLifeDays} days` : "730 days"}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setExpiryForm({
                                    batchId: batch.id,
                                    expiryDate: batch.expiryDate 
                                      ? new Date(batch.expiryDate).toISOString().split('T')[0]
                                      : "",
                                    shelfLifeDays: (batch.shelfLifeDays || 730).toString(),
                                  });
                                  setShowSetExpiryDialog(true);
                                }}
                              >
                                <Calendar className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => autoCalculateMutation.mutate({ batchId: batch.id })}
                                disabled={autoCalculateMutation.isPending}
                              >
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dispose Dialog */}
      <Dialog open={showDisposeDialog} onOpenChange={setShowDisposeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dispose Batch</DialogTitle>
            <DialogDescription>
              This will mark the batch as disposed and remove it from active inventory
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Disposal Notes</Label>
              <Textarea
                value={disposeNotes}
                onChange={(e) => setDisposeNotes(e.target.value)}
                placeholder="Reason for disposal, disposal method, etc."
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowDisposeDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => {
                if (selectedAlert) {
                  disposeMutation.mutate({ id: selectedAlert, notes: disposeNotes });
                }
              }}
              disabled={disposeMutation.isPending}
            >
              {disposeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Confirm Disposal
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
