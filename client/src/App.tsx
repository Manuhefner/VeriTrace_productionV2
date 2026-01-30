import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import VerifyBatch from "./pages/VerifyBatch";
import SupplyChain from "./pages/SupplyChain";
import LabResults from "./pages/LabResults";
import Explorer from "./pages/Explorer";
import Analytics from "./pages/Analytics";
import Brands from "./pages/Brands";
import CrossBorderDocs from "./pages/CrossBorderDocs";
import ProducerComparison from "./pages/ProducerComparison";
import ScheduledJobs from "./pages/ScheduledJobs";
import PdfExport from "./pages/PdfExport";
import BeekeeperOnboarding from "./pages/BeekeeperOnboarding";
import BeekeeperGallery from "./pages/BeekeeperGallery";
import BulkQRPrint from "./pages/BulkQRPrint";
import Inventory from "./pages/Inventory";
import Forecasting from "./pages/dashboard/Forecasting";
import Warehouses from "./pages/Warehouses";
import BarcodeScanning from "./pages/BarcodeScanning";
import ReorderAlerts from "./pages/ReorderAlerts";
import Picking from "./pages/Picking";
import ExpirationTracking from "./pages/ExpirationTracking";
import SalesOrders from "./pages/SalesOrders";
import NotificationSettings from "./pages/NotificationSettings";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/supply-chain"} component={SupplyChain} />
      <Route path={"/lab-results"} component={LabResults} />
      <Route path={"/explorer"} component={Explorer} />
      <Route path={"/analytics"} component={Analytics} />
      <Route path={"/brands"} component={Brands} />
      <Route path={"/cross-border-docs"} component={CrossBorderDocs} />
      <Route path={"/producer-comparison"} component={ProducerComparison} />
      <Route path={"/scheduled-jobs"} component={ScheduledJobs} />
      <Route path={"/pdf-export"} component={PdfExport} />
      <Route path={"/beekeeper-onboarding"} component={BeekeeperOnboarding} />
      <Route path={"/beekeepers"} component={BeekeeperGallery} />
      <Route path={"/beekeeper/:id"} component={BeekeeperGallery} />
      <Route path={"/bulk-qr-print"} component={BulkQRPrint} />
      <Route path={"/inventory"} component={Inventory} />
      <Route path={"/forecasting"} component={Forecasting} />
      <Route path={"/warehouses"} component={Warehouses} />
      <Route path={"/barcode-scanner"} component={BarcodeScanning} />
      <Route path={"/reorder-alerts"} component={ReorderAlerts} />
      <Route path={"/picking"} component={Picking} />
      <Route path={"/picking/:id"} component={Picking} />
      <Route path={"/expiration-tracking"} component={ExpirationTracking} />
      <Route path={"/sales-orders"} component={SalesOrders} />
      <Route path={"/notification-settings"} component={NotificationSettings} />
      <Route path={"/verify/:batchNumber"} component={VerifyBatch} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
