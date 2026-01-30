import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  LayoutDashboard, 
  Package, 
  MapPin, 
  FlaskConical, 
  QrCode,
  Plus,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Droplets,
  LogOut,
  Building2,
  FileText,
  BarChart3,
  Clock,
  Download,
  Printer,
  Warehouse,
  Sparkles,
  BellRing,
  ClipboardList,
  Timer,
  ShoppingCart
} from "lucide-react";
import { Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import CreateBatchWizard from "@/components/CreateBatchWizard";
import BatchList from "@/components/BatchList";
import DocumentExpiryAlerts from "@/components/DocumentExpiryAlerts";

export default function Dashboard() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [showCreateBatch, setShowCreateBatch] = useState(false);

  // Redirect to login if not authenticated
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = getLoginUrl();
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <header className="border-b border-border bg-card">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-gradient-gold">VeriTrace</span>
            <span className="text-sm text-muted-foreground ml-2">Producer Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user?.name || user?.email}</span>
            <Button variant="ghost" size="sm" onClick={() => logout()}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-5xl grid-cols-7">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="batches" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Batches</span>
            </TabsTrigger>
            <TabsTrigger value="supply-chain" className="flex items-center gap-2" onClick={() => setLocation("/supply-chain")}>
              <MapPin className="h-4 w-4" />
              <span className="hidden sm:inline">Supply Chain</span>
            </TabsTrigger>
            <TabsTrigger value="lab-results" className="flex items-center gap-2" onClick={() => setLocation("/lab-results")}>
              <FlaskConical className="h-4 w-4" />
              <span className="hidden sm:inline">Lab Results</span>
            </TabsTrigger>
            <TabsTrigger value="qr-generator" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">QR Codes</span>
            </TabsTrigger>
            <TabsTrigger value="brands" className="flex items-center gap-2" onClick={() => setLocation("/brands")}>
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Brands</span>
            </TabsTrigger>
            <TabsTrigger value="cross-border" className="flex items-center gap-2" onClick={() => setLocation("/cross-border-docs")}>
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Cross-Border</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Dashboard Overview</h1>
                <p className="text-muted-foreground">Monitor your honey batches and verification status</p>
              </div>
              <Button onClick={() => setShowCreateBatch(true)} size="lg">
                <Plus className="h-4 w-4 mr-2" />
                Create New Batch
              </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Batches</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">24</div>
                  <p className="text-xs text-muted-foreground">
                    <TrendingUp className="inline h-3 w-3 mr-1" />
                    +3 this month
                  </p>
                </CardContent>
              </Card>

              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Verified</CardTitle>
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-accent">21</div>
                  <p className="text-xs text-muted-foreground">87.5% verification rate</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">2</div>
                  <p className="text-xs text-muted-foreground">Awaiting lab results</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Flagged</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-destructive">1</div>
                  <p className="text-xs text-muted-foreground">Requires attention</p>
                </CardContent>
              </Card>
            </div>

            {/* Document Expiry Alerts */}
            <DocumentExpiryAlerts compact />

            {/* Recent Batches */}
            <Card className="glass-card border-0">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Recent Batches</CardTitle>
                    <CardDescription>Your latest honey batch registrations</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setLocation("/pdf-export")}>
                      <Download className="h-4 w-4 mr-2" />
                      Export PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/scheduled-jobs")}>
                      <Clock className="h-4 w-4 mr-2" />
                      Scheduled Jobs
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/producer-comparison")}>
                      <Building2 className="h-4 w-4 mr-2" />
                      Compare Producers
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/bulk-qr-print")}>
                      <Printer className="h-4 w-4 mr-2" />
                      Print QR Labels
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/inventory")}>
                      <Warehouse className="h-4 w-4 mr-2" />
                      Inventory
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/forecasting")}>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Forecasting
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/warehouses")}>
                      <Building2 className="h-4 w-4 mr-2" />
                      Warehouses
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/barcode-scanner")}>
                      <QrCode className="h-4 w-4 mr-2" />
                      Scanner
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/reorder-alerts")}>
                      <BellRing className="h-4 w-4 mr-2" />
                      Alerts
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/picking")}>
                      <ClipboardList className="h-4 w-4 mr-2" />
                      Picking
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/expiration-tracking")}>
                      <Timer className="h-4 w-4 mr-2" />
                      Expiration
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/sales-orders")}>
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      Orders
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/analytics")}>
                      <TrendingUp className="h-4 w-4 mr-2" />
                      View Analytics
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <BatchList limit={5} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Batches Tab */}
          <TabsContent value="batches" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Batch Management</h1>
                <p className="text-muted-foreground">Create and manage your honey batches</p>
              </div>
              <Button onClick={() => setShowCreateBatch(true)} size="lg">
                <Plus className="h-4 w-4 mr-2" />
                Create New Batch
              </Button>
            </div>

            <Card className="glass-card border-0">
              <CardContent className="pt-6">
                <BatchList />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Supply Chain Tab */}
          <TabsContent value="supply-chain" className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold">Supply Chain Map</h1>
              <p className="text-muted-foreground">Visualize your honey's journey from hive to distribution</p>
            </div>

            <Card className="glass-card border-0">
              <CardContent className="pt-6">
                <div className="flex items-center justify-center h-96 text-muted-foreground">
                  <div className="text-center">
                    <MapPin className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>Supply chain map visualization will be displayed here</p>
                    <p className="text-sm mt-2">Select a batch to view its complete journey</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Lab Results Tab */}
          <TabsContent value="lab-results" className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold">Lab Results</h1>
              <p className="text-muted-foreground">Upload and manage laboratory test reports</p>
            </div>

            <Card className="glass-card border-0">
              <CardContent className="pt-6">
                <div className="flex items-center justify-center h-96 text-muted-foreground">
                  <div className="text-center">
                    <FlaskConical className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>Lab results management interface</p>
                    <p className="text-sm mt-2">Upload PDF reports and view verification status</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* QR Generator Tab */}
          <TabsContent value="qr-generator" className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold">QR Code Generator</h1>
              <p className="text-muted-foreground">Generate QR codes for your verified batches</p>
            </div>

            <Card className="glass-card border-0">
              <CardContent className="pt-6">
                <div className="flex items-center justify-center h-96 text-muted-foreground">
                  <div className="text-center">
                    <QrCode className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>QR code generation interface</p>
                    <p className="text-sm mt-2">Generate and download QR codes for your batches</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Batch Wizard Dialog */}
      {showCreateBatch && (
        <CreateBatchWizard 
          open={showCreateBatch} 
          onClose={() => setShowCreateBatch(false)} 
        />
      )}
    </div>
  );
}
