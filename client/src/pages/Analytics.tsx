import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Package,
  Calendar,
  MapPin,
  Award,
} from "lucide-react";

const COLORS = {
  VERIFIED: "#10b981",
  PENDING: "#f59e0b",
  FLAGGED: "#ef4444",
};

export default function Analytics() {
  const { user } = useAuth();
  const { data: batches, isLoading } = trpc.batches.getByProducer.useQuery(
    undefined,
    { enabled: !!user }
  );

  if (!user) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Please log in to view analytics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate statistics
  const totalBatches = batches?.length || 0;
  const verifiedCount = batches?.filter((b) => b.verificationStatus === "VERIFIED").length || 0;
  const pendingCount = batches?.filter((b) => b.verificationStatus === "PENDING").length || 0;
  const flaggedCount = batches?.filter((b) => b.verificationStatus === "FLAGGED").length || 0;
  const verificationRate = totalBatches > 0 ? ((verifiedCount / totalBatches) * 100).toFixed(1) : "0";

  // Verification status distribution
  const statusData = [
    { name: "Verified", value: verifiedCount, color: COLORS.VERIFIED },
    { name: "Pending", value: pendingCount, color: COLORS.PENDING },
    { name: "Flagged", value: flaggedCount, color: COLORS.FLAGGED },
  ].filter((item) => item.value > 0);

  // Batches by floral type
  const floralTypeData = batches
    ? Object.entries(
        batches.reduce((acc, batch) => {
          acc[batch.floralType] = (acc[batch.floralType] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      ).map(([name, count]) => ({ name, count }))
    : [];

  // Batches over time (by month)
  const batchesOverTime = batches
    ? Object.entries(
        batches.reduce((acc, batch) => {
          const month = new Date(batch.harvestDate).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
          });
          acc[month] = (acc[month] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      )
        .map(([month, count]) => ({ month, count }))
        .slice(-6) // Last 6 months
    : [];

  // Regional distribution
  const regionalData = batches
    ? Object.entries(
        batches.reduce((acc, batch) => {
          const region =
            typeof batch.location === "object" && batch.location.address
              ? batch.location.address.split(",").pop()?.trim() || "Unknown"
              : "Unknown";
          acc[region] = (acc[region] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      ).map(([region, count]) => ({ region, count }))
    : [];

  return (
    <div className="container py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Analytics Dashboard</h1>
        <p className="text-muted-foreground">
          Track your verification rates, batch trends, and performance metrics
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card className="glass-card border-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Batches</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBatches}</div>
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verification Rate</CardTitle>
            <Award className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{verificationRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {verifiedCount} of {totalBatches} verified
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card border-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{pendingCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting verification</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Flagged</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{flaggedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        {/* Verification Status Distribution */}
        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle>Verification Status Distribution</CardTitle>
            <CardDescription>Breakdown of batch verification statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Batches by Floral Type */}
        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle>Batches by Floral Type</CardTitle>
            <CardDescription>Distribution across honey varieties</CardDescription>
          </CardHeader>
          <CardContent>
            {floralTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={floralTypeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trends and Regional */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Batch Trends Over Time */}
        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Batch Creation Trends
            </CardTitle>
            <CardDescription>Monthly batch registrations (last 6 months)</CardDescription>
          </CardHeader>
          <CardContent>
            {batchesOverTime.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={batchesOverTime}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="Batches"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Regional Distribution */}
        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Regional Distribution
            </CardTitle>
            <CardDescription>Batches by geographic region</CardDescription>
          </CardHeader>
          <CardContent>
            {regionalData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={regionalData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="region" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Performance Insights */}
      <Card className="glass-card border-0 mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-accent" />
            Performance Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-accent/10">
              <CheckCircle2 className="h-5 w-5 text-accent mt-0.5" />
              <div>
                <p className="font-medium">Strong Verification Rate</p>
                <p className="text-sm text-muted-foreground">
                  Your verification rate of {verificationRate}% is{" "}
                  {parseFloat(verificationRate) >= 80 ? "excellent" : "good"}. Keep maintaining high
                  quality standards.
                </p>
              </div>
            </div>

            {pendingCount > 0 && (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/10">
                <Clock className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Pending Verifications</p>
                  <p className="text-sm text-muted-foreground">
                    You have {pendingCount} batch{pendingCount > 1 ? "es" : ""} awaiting lab
                    verification. Upload test results to complete verification.
                  </p>
                </div>
              </div>
            )}

            {flaggedCount > 0 && (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
                <div>
                  <p className="font-medium">Flagged Batches</p>
                  <p className="text-sm text-muted-foreground">
                    {flaggedCount} batch{flaggedCount > 1 ? "es" : ""} flagged for review. Please
                    check lab reports and address any quality concerns.
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
