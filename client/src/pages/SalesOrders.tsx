import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Plus,
  ShoppingCart,
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  ClipboardList,
  Trash2,
  Eye,
  Play,
  RefreshCw
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { Loader2 } from "lucide-react";

interface OrderItem {
  floralType: string;
  quantity: string;
  unitType: "JARS" | "KG" | "LITERS" | "UNITS";
  unitPrice: string;
}

export default function SalesOrders() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showGeneratePickListDialog, setShowGeneratePickListDialog] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  
  const [orderForm, setOrderForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
    priority: "NORMAL" as "LOW" | "NORMAL" | "HIGH" | "URGENT",
    requiredDate: "",
    notes: "",
    specialInstructions: "",
  });
  
  const [orderItems, setOrderItems] = useState<OrderItem[]>([
    { floralType: "", quantity: "", unitType: "JARS", unitPrice: "" }
  ]);

  // Queries
  const { data: orders, refetch: refetchOrders } = trpc.salesOrders.getAll.useQuery();
  const { data: stats } = trpc.salesOrders.getStats.useQuery();
  const { data: pendingOrders } = trpc.salesOrders.getPending.useQuery();
  const { data: selectedOrder, refetch: refetchSelectedOrder } = trpc.salesOrders.getWithItems.useQuery(
    { id: selectedOrderId! },
    { enabled: !!selectedOrderId }
  );
  const { data: warehouses } = trpc.warehouses.getAll.useQuery();
  const { data: batches } = trpc.batches.getAll.useQuery();

  // Get unique floral types from batches
  const floralTypes = Array.from(new Set(batches?.map(b => b.floralType) || []));

  // Mutations
  const createOrderMutation = trpc.salesOrders.create.useMutation({
    onSuccess: (data) => {
      toast.success(`Order ${data.orderNumber} created successfully`);
      setShowCreateDialog(false);
      resetForm();
      refetchOrders();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const confirmOrderMutation = trpc.salesOrders.confirm.useMutation({
    onSuccess: () => {
      toast.success("Order confirmed and ready for picking");
      refetchOrders();
      refetchSelectedOrder();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateStatusMutation = trpc.salesOrders.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Order status updated");
      refetchOrders();
      refetchSelectedOrder();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const generatePickListMutation = trpc.salesOrders.generatePickList.useMutation({
    onSuccess: (data) => {
      toast.success(`Pick list ${data.pickListNumber} generated`);
      setShowGeneratePickListDialog(false);
      setSelectedWarehouseId(null);
      refetchOrders();
      refetchSelectedOrder();
      // Navigate to picking page
      setLocation(`/picking/${data.pickListId}`);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteOrderMutation = trpc.salesOrders.delete.useMutation({
    onSuccess: () => {
      toast.success("Order deleted");
      refetchOrders();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setOrderForm({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      street: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      priority: "NORMAL",
      requiredDate: "",
      notes: "",
      specialInstructions: "",
    });
    setOrderItems([{ floralType: "", quantity: "", unitType: "JARS", unitPrice: "" }]);
  };

  const addOrderItem = () => {
    setOrderItems([...orderItems, { floralType: "", quantity: "", unitType: "JARS", unitPrice: "" }]);
  };

  const removeOrderItem = (index: number) => {
    if (orderItems.length > 1) {
      setOrderItems(orderItems.filter((_, i) => i !== index));
    }
  };

  const updateOrderItem = (index: number, field: keyof OrderItem, value: string) => {
    const updated = [...orderItems];
    updated[index] = { ...updated[index], [field]: value };
    setOrderItems(updated);
  };

  const handleCreateOrder = () => {
    if (!orderForm.customerName) {
      toast.error("Customer name is required");
      return;
    }
    if (orderItems.some(item => !item.floralType || !item.quantity)) {
      toast.error("All items must have a floral type and quantity");
      return;
    }

    createOrderMutation.mutate({
      customerName: orderForm.customerName,
      customerEmail: orderForm.customerEmail || undefined,
      customerPhone: orderForm.customerPhone || undefined,
      shippingAddress: orderForm.street ? {
        street: orderForm.street,
        city: orderForm.city,
        state: orderForm.state,
        postalCode: orderForm.postalCode,
        country: orderForm.country,
      } : undefined,
      priority: orderForm.priority,
      requiredDate: orderForm.requiredDate ? new Date(orderForm.requiredDate) : undefined,
      notes: orderForm.notes || undefined,
      specialInstructions: orderForm.specialInstructions || undefined,
      items: orderItems.map(item => ({
        floralType: item.floralType,
        quantity: item.quantity,
        unitType: item.unitType,
        unitPrice: item.unitPrice || undefined,
      })),
    });
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode; className?: string }> = {
      DRAFT: { variant: "outline", icon: <Clock className="h-3 w-3 mr-1" /> },
      PENDING: { variant: "secondary", icon: <Clock className="h-3 w-3 mr-1" /> },
      CONFIRMED: { variant: "default", icon: <CheckCircle className="h-3 w-3 mr-1" />, className: "bg-blue-500" },
      PICKING: { variant: "default", icon: <ClipboardList className="h-3 w-3 mr-1" />, className: "bg-yellow-500 text-black" },
      PACKED: { variant: "default", icon: <Package className="h-3 w-3 mr-1" />, className: "bg-orange-500" },
      SHIPPED: { variant: "default", icon: <Truck className="h-3 w-3 mr-1" />, className: "bg-purple-500" },
      DELIVERED: { variant: "default", icon: <CheckCircle className="h-3 w-3 mr-1" />, className: "bg-green-500" },
      CANCELLED: { variant: "destructive", icon: <XCircle className="h-3 w-3 mr-1" /> },
    };
    const c = config[status] || config.DRAFT;
    return (
      <Badge variant={c.variant} className={`flex items-center ${c.className || ""}`}>
        {c.icon}
        {status}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className?: string }> = {
      URGENT: { variant: "destructive" },
      HIGH: { variant: "default", className: "bg-orange-500" },
      NORMAL: { variant: "secondary" },
      LOW: { variant: "outline" },
    };
    const c = config[priority] || config.NORMAL;
    return <Badge variant={c.variant} className={c.className}>{priority}</Badge>;
  };

  const filteredOrders = orders?.filter(order => {
    if (activeTab === "all") return true;
    if (activeTab === "pending") return order.status === "CONFIRMED";
    if (activeTab === "picking") return order.status === "PICKING";
    if (activeTab === "completed") return ["PACKED", "SHIPPED", "DELIVERED"].includes(order.status);
    return true;
  });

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
              <ShoppingCart className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-gradient-gold">Sales Orders</span>
            </div>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                New Order
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Sales Order</DialogTitle>
                <DialogDescription>
                  Create a new order that can be converted to a pick list
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 py-4">
                {/* Customer Info */}
                <div className="space-y-4">
                  <h4 className="font-medium">Customer Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Customer Name *</Label>
                      <Input
                        value={orderForm.customerName}
                        onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                        placeholder="Enter customer name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={orderForm.customerEmail}
                        onChange={(e) => setOrderForm({ ...orderForm, customerEmail: e.target.value })}
                        placeholder="customer@example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input
                        value={orderForm.customerPhone}
                        onChange={(e) => setOrderForm({ ...orderForm, customerPhone: e.target.value })}
                        placeholder="+1 234 567 8900"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Priority</Label>
                      <Select
                        value={orderForm.priority}
                        onValueChange={(v) => setOrderForm({ ...orderForm, priority: v as "LOW" | "NORMAL" | "HIGH" | "URGENT" })}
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
                </div>

                {/* Shipping Address */}
                <div className="space-y-4">
                  <h4 className="font-medium">Shipping Address</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-2">
                      <Label>Street</Label>
                      <Input
                        value={orderForm.street}
                        onChange={(e) => setOrderForm({ ...orderForm, street: e.target.value })}
                        placeholder="123 Main St"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>City</Label>
                      <Input
                        value={orderForm.city}
                        onChange={(e) => setOrderForm({ ...orderForm, city: e.target.value })}
                        placeholder="City"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>State/Province</Label>
                      <Input
                        value={orderForm.state}
                        onChange={(e) => setOrderForm({ ...orderForm, state: e.target.value })}
                        placeholder="State"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Postal Code</Label>
                      <Input
                        value={orderForm.postalCode}
                        onChange={(e) => setOrderForm({ ...orderForm, postalCode: e.target.value })}
                        placeholder="12345"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Country</Label>
                      <Input
                        value={orderForm.country}
                        onChange={(e) => setOrderForm({ ...orderForm, country: e.target.value })}
                        placeholder="Country"
                      />
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Order Items</h4>
                    <Button variant="outline" size="sm" onClick={addOrderItem}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Item
                    </Button>
                  </div>
                  {orderItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-end">
                      <div className="flex-1 space-y-2">
                        <Label>Honey Type</Label>
                        <Select
                          value={item.floralType}
                          onValueChange={(v) => updateOrderItem(index, "floralType", v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {floralTypes.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-24 space-y-2">
                        <Label>Qty</Label>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateOrderItem(index, "quantity", e.target.value)}
                          placeholder="0"
                        />
                      </div>
                      <div className="w-28 space-y-2">
                        <Label>Unit</Label>
                        <Select
                          value={item.unitType}
                          onValueChange={(v) => updateOrderItem(index, "unitType", v)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="JARS">Jars</SelectItem>
                            <SelectItem value="KG">KG</SelectItem>
                            <SelectItem value="LITERS">Liters</SelectItem>
                            <SelectItem value="UNITS">Units</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-28 space-y-2">
                        <Label>Price</Label>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateOrderItem(index, "unitPrice", e.target.value)}
                          placeholder="0.00"
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOrderItem(index)}
                        disabled={orderItems.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Notes */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Required Date</Label>
                    <Input
                      type="date"
                      value={orderForm.requiredDate}
                      onChange={(e) => setOrderForm({ ...orderForm, requiredDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <Textarea
                      value={orderForm.notes}
                      onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                      placeholder="Order notes..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Special Instructions</Label>
                    <Textarea
                      value={orderForm.specialInstructions}
                      onChange={(e) => setOrderForm({ ...orderForm, specialInstructions: e.target.value })}
                      placeholder="Packing or shipping instructions..."
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleCreateOrder}
                  disabled={createOrderMutation.isPending}
                >
                  {createOrderMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create Order
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="container py-6">
        {/* Stats Cards */}
        <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-6 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats?.total || 0}</div>
              <p className="text-sm text-muted-foreground">Total Orders</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-500">{stats?.confirmed || 0}</div>
              <p className="text-sm text-muted-foreground">Ready to Pick</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-500">{stats?.picking || 0}</div>
              <p className="text-sm text-muted-foreground">Picking</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-500">{stats?.packed || 0}</div>
              <p className="text-sm text-muted-foreground">Packed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-500">{stats?.shipped || 0}</div>
              <p className="text-sm text-muted-foreground">Shipped</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-500">{stats?.delivered || 0}</div>
              <p className="text-sm text-muted-foreground">Delivered</p>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="all">All Orders</TabsTrigger>
            <TabsTrigger value="pending">Ready to Pick ({stats?.confirmed || 0})</TabsTrigger>
            <TabsTrigger value="picking">In Progress ({stats?.picking || 0})</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            <Card>
              <CardHeader>
                <CardTitle>Orders</CardTitle>
                <CardDescription>
                  Manage sales orders and generate pick lists
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!filteredOrders || filteredOrders.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No orders found</p>
                    <Button variant="outline" className="mt-4" onClick={() => setShowCreateDialog(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Order
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order #</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Required Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono">{order.orderNumber}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{order.customerName}</p>
                              {order.customerEmail && (
                                <p className="text-xs text-muted-foreground">{order.customerEmail}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {order.totalItems} items ({order.totalQuantity} units)
                          </TableCell>
                          <TableCell>{getPriorityBadge(order.priority)}</TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell>
                            {order.requiredDate 
                              ? new Date(order.requiredDate).toLocaleDateString()
                              : "-"
                            }
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedOrderId(order.id);
                                  setShowDetailsDialog(true);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {order.status === "DRAFT" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => confirmOrderMutation.mutate({ id: order.id })}
                                >
                                  Confirm
                                </Button>
                              )}
                              {order.status === "CONFIRMED" && (
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedOrderId(order.id);
                                    setShowGeneratePickListDialog(true);
                                  }}
                                >
                                  <ClipboardList className="h-4 w-4 mr-1" />
                                  Pick
                                </Button>
                              )}
                              {order.status === "PICKING" && order.pickListId && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setLocation(`/picking/${order.pickListId}`)}
                                >
                                  <Play className="h-4 w-4 mr-1" />
                                  Continue
                                </Button>
                              )}
                              {["DRAFT", "PENDING"].includes(order.status) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => deleteOrderMutation.mutate({ id: order.id })}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Order Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Order Number</p>
                  <p className="font-mono font-medium">{selectedOrder.orderNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  {getStatusBadge(selectedOrder.status)}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Customer</p>
                  <p className="font-medium">{selectedOrder.customerName}</p>
                  {selectedOrder.customerEmail && (
                    <p className="text-sm text-muted-foreground">{selectedOrder.customerEmail}</p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Priority</p>
                  {getPriorityBadge(selectedOrder.priority)}
                </div>
              </div>

              {selectedOrder.shippingAddress && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Shipping Address</p>
                  <p>{selectedOrder.shippingAddress.street}</p>
                  <p>{selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.postalCode}</p>
                  <p>{selectedOrder.shippingAddress.country}</p>
                </div>
              )}

              <div>
                <p className="text-sm text-muted-foreground mb-2">Order Items</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items?.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.floralType}</TableCell>
                        <TableCell>{item.quantity} {item.unitType}</TableCell>
                        <TableCell>${item.unitPrice || "0.00"}</TableCell>
                        <TableCell>${item.totalPrice || "0.00"}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex justify-between items-center pt-4 border-t">
                <div>
                  <p className="text-sm text-muted-foreground">Total Value</p>
                  <p className="text-xl font-bold">${selectedOrder.totalValue || "0.00"}</p>
                </div>
                <div className="flex gap-2">
                  {selectedOrder.status === "DRAFT" && (
                    <Button onClick={() => confirmOrderMutation.mutate({ id: selectedOrder.id })}>
                      Confirm Order
                    </Button>
                  )}
                  {selectedOrder.status === "CONFIRMED" && (
                    <Button onClick={() => {
                      setShowDetailsDialog(false);
                      setShowGeneratePickListDialog(true);
                    }}>
                      <ClipboardList className="h-4 w-4 mr-2" />
                      Generate Pick List
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Generate Pick List Dialog */}
      <Dialog open={showGeneratePickListDialog} onOpenChange={setShowGeneratePickListDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Pick List</DialogTitle>
            <DialogDescription>
              Select a warehouse to generate a pick list for this order
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select Warehouse</Label>
              <Select
                value={selectedWarehouseId?.toString() || ""}
                onValueChange={(v) => setSelectedWarehouseId(parseInt(v))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses?.map((wh) => (
                    <SelectItem key={wh.id} value={wh.id.toString()}>
                      {wh.name} ({wh.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground">
              The system will automatically select inventory using FIFO (First In, First Out) 
              based on expiration dates to minimize waste.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowGeneratePickListDialog(false)}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                if (!selectedOrderId || !selectedWarehouseId) {
                  toast.error("Please select a warehouse");
                  return;
                }
                generatePickListMutation.mutate({
                  orderId: selectedOrderId,
                  warehouseId: selectedWarehouseId,
                });
              }}
              disabled={generatePickListMutation.isPending || !selectedWarehouseId}
            >
              {generatePickListMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Generate Pick List
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
