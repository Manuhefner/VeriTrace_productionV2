import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  Package,
  Plus,
  Play,
  Pause,
  CheckCircle,
  XCircle,
  AlertTriangle,
  MapPin,
  Scan,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  SkipForward,
  ClipboardList,
  Timer,
  Target,
  Truck
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";

// Text-to-speech helper
const speak = (text: string, enabled: boolean) => {
  if (enabled && 'speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
};

// Haptic feedback helper
const vibrate = (pattern: number | number[]) => {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
};

export default function Picking() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams<{ id?: string }>();
  const [, setLocation] = useLocation();
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [showQuantityDialog, setShowQuantityDialog] = useState(false);
  const [showPartialDialog, setShowPartialDialog] = useState(false);
  const [showUnavailableDialog, setShowUnavailableDialog] = useState(false);
  const [showSkipDialog, setShowSkipDialog] = useState(false);
  const [pickedQuantity, setPickedQuantity] = useState("");
  const [partialQuantity, setPartialQuantity] = useState("");
  const [partialNotes, setPartialNotes] = useState("");
  const [unavailableReason, setUnavailableReason] = useState("");
  const [skipNotes, setSkipNotes] = useState("");
  const [scannedBarcode, setScannedBarcode] = useState("");
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Queries
  const { data: pickListData, refetch: refetchPickList, isLoading } = trpc.pickLists.getWithItems.useQuery(
    { id: parseInt(params.id || "0") },
    { enabled: !!params.id }
  );

  const { data: allPickLists } = trpc.pickLists.getAll.useQuery();
  const { data: myPickLists } = trpc.pickLists.getMyAssigned.useQuery();
  const { data: pickStats } = trpc.pickLists.getStats.useQuery();

  // Mutations
  const startMutation = trpc.pickLists.start.useMutation({
    onSuccess: () => {
      setStartTime(new Date());
      toast.success("Picking started");
      speak("Picking started. Navigate to the first item.", voiceEnabled);
      refetchPickList();
    },
  });

  const completeMutation = trpc.pickLists.complete.useMutation({
    onSuccess: () => {
      toast.success("Pick list completed!");
      speak("Pick list completed. Great job!", voiceEnabled);
      vibrate([100, 50, 100, 50, 100]);
      setLocation("/picking");
    },
  });

  const markPickedMutation = trpc.pickListItems.markPicked.useMutation({
    onSuccess: () => {
      toast.success("Item picked successfully");
      speak("Item confirmed. Moving to next.", voiceEnabled);
      vibrate(100);
      refetchPickList();
      moveToNextItem();
    },
  });

  const markPartialMutation = trpc.pickListItems.markPartial.useMutation({
    onSuccess: () => {
      toast.success("Partial pick recorded");
      speak("Partial pick recorded. Moving to next.", voiceEnabled);
      refetchPickList();
      moveToNextItem();
    },
  });

  const markUnavailableMutation = trpc.pickListItems.markUnavailable.useMutation({
    onSuccess: () => {
      toast.warning("Item marked unavailable");
      speak("Item unavailable. Moving to next.", voiceEnabled);
      refetchPickList();
      moveToNextItem();
    },
  });

  const skipMutation = trpc.pickListItems.skip.useMutation({
    onSuccess: () => {
      toast.info("Item skipped");
      speak("Item skipped. Moving to next.", voiceEnabled);
      refetchPickList();
      moveToNextItem();
    },
  });

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (startTime && pickListData?.status === "IN_PROGRESS") {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime.getTime()) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [startTime, pickListData?.status]);

  // Auto-focus scan input
  useEffect(() => {
    if (scanInputRef.current && pickListData?.status === "IN_PROGRESS") {
      scanInputRef.current.focus();
    }
  }, [currentItemIndex, pickListData?.status]);

  const moveToNextItem = () => {
    if (!pickListData?.items) return;
    const pendingItems = pickListData.items.filter(i => i.status === "PENDING" || i.status === "PICKING");
    if (pendingItems.length > 0) {
      const nextIndex = pickListData.items.findIndex(i => i.id === pendingItems[0].id);
      setCurrentItemIndex(nextIndex);
    }
    setShowQuantityDialog(false);
    setShowPartialDialog(false);
    setShowUnavailableDialog(false);
    setShowSkipDialog(false);
    setPickedQuantity("");
    setPartialQuantity("");
    setPartialNotes("");
    setUnavailableReason("");
    setSkipNotes("");
    setScannedBarcode("");
  };

  const handleScan = (barcode: string) => {
    if (!currentItem) return;
    
    // Verify barcode matches batch
    if (barcode.includes(currentItem.batchNumber)) {
      setScannedBarcode(barcode);
      setPickedQuantity(currentItem.requestedQuantity?.toString() || "0");
      setShowQuantityDialog(true);
      speak(`Barcode verified. Confirm quantity ${currentItem.requestedQuantity}.`, voiceEnabled);
      vibrate(50);
    } else {
      toast.error("Barcode does not match expected item");
      speak("Wrong item. Please scan the correct barcode.", voiceEnabled);
      vibrate([200, 100, 200]);
    }
  };

  const handleConfirmPick = () => {
    if (!currentItem) return;
    markPickedMutation.mutate({
      id: currentItem.id,
      pickedQuantity,
      scannedBarcode: scannedBarcode || undefined,
    });
  };

  const handlePartialPick = () => {
    if (!currentItem) return;
    markPartialMutation.mutate({
      id: currentItem.id,
      pickedQuantity: partialQuantity,
      notes: partialNotes || undefined,
    });
  };

  const handleMarkUnavailable = () => {
    if (!currentItem) return;
    markUnavailableMutation.mutate({
      id: currentItem.id,
      reason: unavailableReason,
    });
  };

  const handleSkip = () => {
    if (!currentItem) return;
    skipMutation.mutate({
      id: currentItem.id,
      notes: skipNotes || undefined,
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT": return "bg-red-500";
      case "HIGH": return "bg-orange-500";
      case "NORMAL": return "bg-blue-500";
      case "LOW": return "bg-gray-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className?: string }> = {
      PENDING: { variant: "outline" },
      ASSIGNED: { variant: "secondary" },
      IN_PROGRESS: { variant: "default", className: "bg-blue-500" },
      COMPLETED: { variant: "default", className: "bg-green-500" },
      PARTIAL: { variant: "secondary", className: "bg-yellow-500 text-black" },
      CANCELLED: { variant: "destructive" },
    };
    const c = config[status] || config.PENDING;
    return <Badge variant={c.variant} className={c.className}>{status}</Badge>;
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

  // Pick List Selection View
  if (!params.id) {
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
                <ClipboardList className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold text-gradient-gold">Warehouse Picking</span>
              </div>
            </div>
          </div>
        </header>

        <div className="container py-6">
          {/* Stats */}
          <div className="grid gap-4 grid-cols-2 md:grid-cols-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{pickStats?.pending || 0}</div>
                <p className="text-sm text-muted-foreground">Pending</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-blue-500">{pickStats?.inProgress || 0}</div>
                <p className="text-sm text-muted-foreground">In Progress</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-green-500">{pickStats?.completed || 0}</div>
                <p className="text-sm text-muted-foreground">Completed</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-red-500">{pickStats?.urgent || 0}</div>
                <p className="text-sm text-muted-foreground">Urgent</p>
              </CardContent>
            </Card>
          </div>

          {/* My Assigned Pick Lists */}
          {myPickLists && myPickLists.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  My Assigned Pick Lists
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {myPickLists.map((pl) => (
                    <Card 
                      key={pl.id} 
                      className="cursor-pointer hover:border-primary transition-colors"
                      onClick={() => setLocation(`/picking/${pl.id}`)}
                    >
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono text-sm">{pl.pickListNumber}</span>
                          {getStatusBadge(pl.status)}
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getPriorityColor(pl.priority)}>{pl.priority}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {pl.totalItems} items
                          </span>
                        </div>
                        <Progress value={(pl.pickedItems || 0) / (pl.totalItems || 1) * 100} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-2">
                          {pl.pickedItems || 0} / {pl.totalItems} picked
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* All Pick Lists */}
          <Card>
            <CardHeader>
              <CardTitle>All Pick Lists</CardTitle>
              <CardDescription>Select a pick list to start picking</CardDescription>
            </CardHeader>
            <CardContent>
              {!allPickLists || allPickLists.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pick lists available</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Pick List #</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Progress</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Assigned To</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allPickLists.map((pl) => (
                        <TableRow key={pl.id}>
                          <TableCell className="font-mono">{pl.pickListNumber}</TableCell>
                          <TableCell>
                            <Badge className={getPriorityColor(pl.priority)}>{pl.priority}</Badge>
                          </TableCell>
                          <TableCell>{pl.totalItems}</TableCell>
                          <TableCell>
                            <div className="w-24">
                              <Progress value={(pl.pickedItems || 0) / (pl.totalItems || 1) * 100} className="h-2" />
                              <span className="text-xs text-muted-foreground">
                                {pl.pickedItems || 0}/{pl.totalItems}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(pl.status)}</TableCell>
                          <TableCell>{pl.assignedToName || "-"}</TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setLocation(`/picking/${pl.id}`)}
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Pick list not found
  if (!pickListData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
            <p>Pick list not found</p>
            <Button className="mt-4" onClick={() => setLocation("/picking")}>
              Back to Pick Lists
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const items = pickListData.items || [];
  const currentItem = items[currentItemIndex];
  const pendingItems = items.filter(i => i.status === "PENDING" || i.status === "PICKING");
  const pickedItems = items.filter(i => i.status === "PICKED" || i.status === "PARTIAL");
  const progress = items.length > 0 ? (pickedItems.length / items.length) * 100 : 0;

  // Active Picking View
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Mobile-optimized header */}
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="container flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Link href="/picking">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <span className="font-mono text-sm">{pickListData.pickListNumber}</span>
              <div className="flex items-center gap-2">
                <Badge className={getPriorityColor(pickListData.priority)}>{pickListData.priority}</Badge>
                {getStatusBadge(pickListData.status)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setVoiceEnabled(!voiceEnabled)}
            >
              {voiceEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </Button>
            {pickListData.status === "IN_PROGRESS" && (
              <div className="flex items-center gap-1 text-sm font-mono bg-muted px-2 py-1 rounded">
                <Timer className="h-4 w-4" />
                {formatTime(elapsedTime)}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Progress bar */}
      <div className="bg-card border-b px-4 py-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-muted-foreground">Progress</span>
          <span className="text-sm font-medium">{pickedItems.length} / {items.length}</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Main content */}
      <div className="flex-1 container px-4 py-4 overflow-auto">
        {pickListData.status === "PENDING" || pickListData.status === "ASSIGNED" ? (
          // Start picking view
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <CardTitle>Ready to Start Picking</CardTitle>
              <CardDescription>
                {items.length} items to pick from warehouse
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pickListData.specialInstructions && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                    Special Instructions:
                  </p>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    {pickListData.specialInstructions}
                  </p>
                </div>
              )}
              <Button
                className="w-full h-16 text-lg"
                onClick={() => startMutation.mutate({ id: pickListData.id })}
                disabled={startMutation.isPending}
              >
                {startMutation.isPending ? (
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                ) : (
                  <Play className="h-6 w-6 mr-2" />
                )}
                Start Picking
              </Button>
            </CardContent>
          </Card>
        ) : pickListData.status === "COMPLETED" ? (
          // Completed view
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
              <CardTitle>Pick List Completed</CardTitle>
              <CardDescription>
                All {items.length} items have been processed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => setLocation("/picking")}>
                Back to Pick Lists
              </Button>
            </CardContent>
          </Card>
        ) : currentItem ? (
          // Active picking item view
          <div className="space-y-4 max-w-lg mx-auto">
            {/* Current item card */}
            <Card className="border-2 border-primary">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">Item {currentItemIndex + 1} of {items.length}</Badge>
                  <Badge 
                    variant={currentItem.status === "PENDING" ? "secondary" : "default"}
                  >
                    {currentItem.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Batch info */}
                <div className="bg-muted p-4 rounded-lg">
                  <h3 className="text-2xl font-bold mb-1">{currentItem.batchNumber}</h3>
                  <p className="text-muted-foreground">Batch Number</p>
                </div>

                {/* Location */}
                <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <MapPin className="h-8 w-8 text-blue-500" />
                  <div>
                    <p className="text-lg font-bold text-blue-700 dark:text-blue-300">
                      {currentItem.locationCode || "No location specified"}
                    </p>
                    <p className="text-sm text-blue-600 dark:text-blue-400">Location</p>
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <Package className="h-8 w-8 text-green-500" />
                  <div>
                    <p className="text-3xl font-bold text-green-700 dark:text-green-300">
                      {currentItem.requestedQuantity} {currentItem.unitType}
                    </p>
                    <p className="text-sm text-green-600 dark:text-green-400">Quantity to Pick</p>
                  </div>
                </div>

                {/* Barcode scan input */}
                <div className="space-y-2">
                  <Label>Scan Barcode</Label>
                  <Input
                    ref={scanInputRef}
                    placeholder="Scan or enter barcode..."
                    value={scannedBarcode}
                    onChange={(e) => setScannedBarcode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && scannedBarcode) {
                        handleScan(scannedBarcode);
                      }
                    }}
                    className="h-14 text-lg"
                  />
                </div>

                {/* Action buttons - large touch targets */}
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    className="h-16 text-lg"
                    onClick={() => {
                      setPickedQuantity(currentItem.requestedQuantity?.toString() || "0");
                      setShowQuantityDialog(true);
                    }}
                  >
                    <CheckCircle className="h-6 w-6 mr-2" />
                    Confirm Pick
                  </Button>
                  <Button
                    variant="outline"
                    className="h-16 text-lg"
                    onClick={() => setShowPartialDialog(true)}
                  >
                    <AlertTriangle className="h-6 w-6 mr-2" />
                    Partial
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="destructive"
                    className="h-14"
                    onClick={() => setShowUnavailableDialog(true)}
                  >
                    <XCircle className="h-5 w-5 mr-2" />
                    Unavailable
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-14"
                    onClick={() => setShowSkipDialog(true)}
                  >
                    <SkipForward className="h-5 w-5 mr-2" />
                    Skip
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                disabled={currentItemIndex === 0}
                onClick={() => setCurrentItemIndex(Math.max(0, currentItemIndex - 1))}
              >
                <ChevronLeft className="h-5 w-5 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={currentItemIndex >= items.length - 1}
                onClick={() => setCurrentItemIndex(Math.min(items.length - 1, currentItemIndex + 1))}
              >
                Next
                <ChevronRight className="h-5 w-5 ml-1" />
              </Button>
            </div>

            {/* Complete button */}
            {pendingItems.length === 0 && (
              <Button
                className="w-full h-16 text-lg bg-green-600 hover:bg-green-700"
                onClick={() => completeMutation.mutate({ id: pickListData.id })}
                disabled={completeMutation.isPending}
              >
                {completeMutation.isPending ? (
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                ) : (
                  <Truck className="h-6 w-6 mr-2" />
                )}
                Complete Pick List
              </Button>
            )}
          </div>
        ) : (
          // No more items
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
              <CardTitle>All Items Processed</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full h-14"
                onClick={() => completeMutation.mutate({ id: pickListData.id })}
                disabled={completeMutation.isPending}
              >
                Complete Pick List
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Confirm Pick Dialog */}
      <Dialog open={showQuantityDialog} onOpenChange={setShowQuantityDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Pick Quantity</DialogTitle>
            <DialogDescription>
              Verify the quantity picked for {currentItem?.batchNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Picked Quantity</Label>
              <Input
                type="number"
                value={pickedQuantity}
                onChange={(e) => setPickedQuantity(e.target.value)}
                className="h-14 text-2xl text-center"
              />
              <p className="text-sm text-muted-foreground text-center">
                Requested: {currentItem?.requestedQuantity} {currentItem?.unitType}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowQuantityDialog(false)}>
              Cancel
            </Button>
            <Button 
              className="flex-1 h-12" 
              onClick={handleConfirmPick}
              disabled={markPickedMutation.isPending}
            >
              {markPickedMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Partial Pick Dialog */}
      <Dialog open={showPartialDialog} onOpenChange={setShowPartialDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Partial Pick</DialogTitle>
            <DialogDescription>
              Record a partial pick when full quantity is not available
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Available Quantity</Label>
              <Input
                type="number"
                value={partialQuantity}
                onChange={(e) => setPartialQuantity(e.target.value)}
                placeholder="Enter available quantity"
                className="h-12"
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={partialNotes}
                onChange={(e) => setPartialNotes(e.target.value)}
                placeholder="Why is the full quantity not available?"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowPartialDialog(false)}>
              Cancel
            </Button>
            <Button 
              className="flex-1" 
              onClick={handlePartialPick}
              disabled={markPartialMutation.isPending || !partialQuantity}
            >
              {markPartialMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Partial
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Unavailable Dialog */}
      <Dialog open={showUnavailableDialog} onOpenChange={setShowUnavailableDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Item Unavailable</DialogTitle>
            <DialogDescription>
              Mark this item as unavailable for picking
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Reason</Label>
              <Select value={unavailableReason} onValueChange={setUnavailableReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
                  <SelectItem value="DAMAGED">Damaged</SelectItem>
                  <SelectItem value="WRONG_LOCATION">Wrong Location</SelectItem>
                  <SelectItem value="RESERVED">Reserved for Other Order</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowUnavailableDialog(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              className="flex-1" 
              onClick={handleMarkUnavailable}
              disabled={markUnavailableMutation.isPending || !unavailableReason}
            >
              {markUnavailableMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Mark Unavailable
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Skip Dialog */}
      <Dialog open={showSkipDialog} onOpenChange={setShowSkipDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skip Item</DialogTitle>
            <DialogDescription>
              Skip this item and come back to it later
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={skipNotes}
                onChange={(e) => setSkipNotes(e.target.value)}
                placeholder="Why are you skipping this item?"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowSkipDialog(false)}>
              Cancel
            </Button>
            <Button 
              className="flex-1" 
              onClick={handleSkip}
              disabled={skipMutation.isPending}
            >
              {skipMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Skip Item
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
