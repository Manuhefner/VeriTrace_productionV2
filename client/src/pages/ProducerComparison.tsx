import { useState, useMemo } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Building2,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle,
  AlertTriangle,
  Package,
  FileText,
  Award,
  Download,
  Loader2,
  BarChart3,
  PieChart as PieChartIcon,
  Radar as RadarIcon,
} from "lucide-react";
import { Link } from "wouter";

const COLORS = ["#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6"];

interface BrandMetrics {
  brandId: number;
  brandName: string;
  brandCode: string;
  country: string;
  logoUrl?: string;
  totalBatches: number;
  verifiedBatches: number;
  flaggedBatches: number;
  pendingBatches: number;
  verificationRate: number;
  totalDocuments: number;
  approvedDocuments: number;
  pendingDocuments: number;
  rejectedDocuments: number;
  expiredDocuments: number;
  complianceScore: number;
  avgPurityScore: number;
  avgAuthenticityScore: number;
}

export default function ProducerComparison() {
  const { user, loading: authLoading } = useAuth();
  const [selectedBrands, setSelectedBrands] = useState<number[]>([]);
  const [chartType, setChartType] = useState<"bar" | "radar" | "pie">("bar");
  const [timeRange, setTimeRange] = useState<"all" | "month" | "quarter" | "year">("all");

  const { data: brands, isLoading: brandsLoading } = trpc.brands.getAll.useQuery();
  const { data: batches, isLoading: batchesLoading } = trpc.batches.getAll.useQuery();
  const { data: labReports, isLoading: reportsLoading } = trpc.labReports.getAll.useQuery();
  const { data: documents, isLoading: docsLoading } = trpc.crossBorderDocs.getAll.useQuery();

  const isLoading = authLoading || brandsLoading || batchesLoading || reportsLoading || docsLoading;

  // Calculate metrics for each brand
  const brandMetrics: BrandMetrics[] = useMemo(() => {
    if (!brands || !batches || !labReports || !documents) return [];

    return brands.map((brand: typeof brands[0]) => {
      // Get batches for this brand (simplified - in real app would use batch-brand association)
      const brandBatches = batches.filter((b: typeof batches[0]) => 
        b.producerId === brand.id || b.beekeeperId?.includes(brand.code)
      );
      
      // Get lab reports for brand's batches
      const brandReports = labReports.filter((r: typeof labReports[0]) =>
        brandBatches.some((b: typeof brandBatches[0]) => b.id === r.batchId)
      );

      // Get documents for brand's batches
      const brandDocs = documents.filter((d: typeof documents[0]) =>
        brandBatches.some((b: typeof brandBatches[0]) => b.id === d.batchId)
      );

      const verifiedBatches = brandReports.filter((r: typeof brandReports[0]) => r.verificationStatus === "VERIFIED").length;
      const flaggedBatches = brandReports.filter((r: typeof brandReports[0]) => r.verificationStatus === "FLAGGED").length;
      const pendingBatches = brandBatches.length - verifiedBatches - flaggedBatches;

      const approvedDocs = brandDocs.filter((d: typeof brandDocs[0]) => d.complianceStatus === "APPROVED").length;
      const pendingDocs = brandDocs.filter((d: typeof brandDocs[0]) => d.complianceStatus === "PENDING").length;
      const rejectedDocs = brandDocs.filter((d: typeof brandDocs[0]) => d.complianceStatus === "REJECTED").length;
      const expiredDocs = brandDocs.filter((d: typeof brandDocs[0]) => d.complianceStatus === "EXPIRED").length;

      const verificationRate = brandBatches.length > 0 
        ? Math.round((verifiedBatches / brandBatches.length) * 100) 
        : 0;

      const complianceScore = brandDocs.length > 0
        ? Math.round((approvedDocs / brandDocs.length) * 100)
        : 100;

      const avgPurityScore = brandReports.length > 0
        ? Math.round(brandReports.reduce((sum: number, r: typeof brandReports[0]) => sum + (r.purityScore || 0), 0) / brandReports.length)
        : 0;

      const avgAuthenticityScore = brandReports.length > 0
        ? Math.round(brandReports.reduce((sum: number, r: typeof brandReports[0]) => sum + (r.authenticityScore || 0), 0) / brandReports.length)
        : 0;

      return {
        brandId: brand.id,
        brandName: brand.name,
        brandCode: brand.code,
        country: brand.country,
        logoUrl: brand.logo || undefined,
        totalBatches: brandBatches.length,
        verifiedBatches,
        flaggedBatches,
        pendingBatches,
        verificationRate,
        totalDocuments: brandDocs.length,
        approvedDocuments: approvedDocs,
        pendingDocuments: pendingDocs,
        rejectedDocuments: rejectedDocs,
        expiredDocuments: expiredDocs,
        complianceScore,
        avgPurityScore,
        avgAuthenticityScore,
      };
    });
  }, [brands, batches, labReports, documents]);

  // Filter to selected brands for comparison
  const comparisonData = useMemo(() => {
    if (selectedBrands.length === 0) return brandMetrics.slice(0, 5);
    return brandMetrics.filter((m) => selectedBrands.includes(m.brandId));
  }, [brandMetrics, selectedBrands]);

  const toggleBrand = (brandId: number) => {
    setSelectedBrands((prev) =>
      prev.includes(brandId)
        ? prev.filter((id) => id !== brandId)
        : [...prev, brandId]
    );
  };

  const selectAllBrands = () => {
    if (selectedBrands.length === brandMetrics.length) {
      setSelectedBrands([]);
    } else {
      setSelectedBrands(brandMetrics.map((m) => m.brandId));
    }
  };

  // Chart data transformations
  const barChartData = comparisonData.map((m) => ({
    name: m.brandCode,
    "Verification Rate": m.verificationRate,
    "Compliance Score": m.complianceScore,
    "Purity Score": m.avgPurityScore,
    "Authenticity": m.avgAuthenticityScore,
  }));

  const radarChartData = [
    { metric: "Verification", fullMark: 100 },
    { metric: "Compliance", fullMark: 100 },
    { metric: "Purity", fullMark: 100 },
    { metric: "Authenticity", fullMark: 100 },
    { metric: "Documentation", fullMark: 100 },
  ].map((item) => {
    const result: Record<string, number | string> = { metric: item.metric, fullMark: item.fullMark };
    comparisonData.forEach((m) => {
      switch (item.metric) {
        case "Verification":
          result[m.brandCode] = m.verificationRate;
          break;
        case "Compliance":
          result[m.brandCode] = m.complianceScore;
          break;
        case "Purity":
          result[m.brandCode] = m.avgPurityScore;
          break;
        case "Authenticity":
          result[m.brandCode] = m.avgAuthenticityScore;
          break;
        case "Documentation":
          result[m.brandCode] = m.totalDocuments > 0 
            ? Math.round((m.approvedDocuments / m.totalDocuments) * 100) 
            : 0;
          break;
      }
    });
    return result;
  });

  const pieChartData = comparisonData.map((m, i) => ({
    name: m.brandName,
    value: m.totalBatches,
    color: COLORS[i % COLORS.length],
  }));

  const getTrendIcon = (value: number) => {
    if (value >= 80) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (value >= 50) return <Minus className="h-4 w-4 text-amber-500" />;
    return <TrendingDown className="h-4 w-4 text-red-500" />;
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-amber-600";
    return "text-red-600";
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground mb-4">Please log in to access the comparison dashboard</p>
          <Button asChild>
            <Link href="/">Go to Home</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-50 to-amber-50">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <span className="text-amber-600 hover:text-amber-700 cursor-pointer">
                ← Back to Dashboard
              </span>
            </Link>
            <h1 className="text-xl font-bold text-forest-800">Producer Comparison Dashboard</h1>
          </div>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </header>

      <main className="container py-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Brand Selection */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-amber-500" />
                  Select Brands to Compare
                </CardTitle>
                <CardDescription>
                  Choose up to 6 brands for side-by-side comparison
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllBrands}
                    className="mb-2"
                  >
                    {selectedBrands.length === brandMetrics.length ? "Deselect All" : "Select All"}
                  </Button>
                  {brandMetrics.map((brand) => (
                    <div
                      key={brand.brandId}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                        selectedBrands.includes(brand.brandId)
                          ? "border-amber-500 bg-amber-50"
                          : "border-gray-200 hover:border-amber-300"
                      }`}
                      onClick={() => toggleBrand(brand.brandId)}
                    >
                      <Checkbox
                        checked={selectedBrands.includes(brand.brandId)}
                        onCheckedChange={() => toggleBrand(brand.brandId)}
                      />
                      {brand.logoUrl && (
                        <img
                          src={brand.logoUrl}
                          alt={brand.brandName}
                          className="h-6 w-6 rounded object-cover"
                        />
                      )}
                      <span className="font-medium">{brand.brandName}</span>
                      <Badge variant="secondary" className="text-xs">
                        {brand.country}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Summary Stats */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="glass-card">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Verification Rate</p>
                      <p className={`text-2xl font-bold ${getScoreColor(
                        comparisonData.reduce((sum, m) => sum + m.verificationRate, 0) / (comparisonData.length || 1)
                      )}`}>
                        {Math.round(comparisonData.reduce((sum, m) => sum + m.verificationRate, 0) / (comparisonData.length || 1))}%
                      </p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Compliance Score</p>
                      <p className={`text-2xl font-bold ${getScoreColor(
                        comparisonData.reduce((sum, m) => sum + m.complianceScore, 0) / (comparisonData.length || 1)
                      )}`}>
                        {Math.round(comparisonData.reduce((sum, m) => sum + m.complianceScore, 0) / (comparisonData.length || 1))}%
                      </p>
                    </div>
                    <FileText className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Batches</p>
                      <p className="text-2xl font-bold text-forest-700">
                        {comparisonData.reduce((sum, m) => sum + m.totalBatches, 0)}
                      </p>
                    </div>
                    <Package className="h-8 w-8 text-amber-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Purity Score</p>
                      <p className={`text-2xl font-bold ${getScoreColor(
                        comparisonData.reduce((sum, m) => sum + m.avgPurityScore, 0) / (comparisonData.length || 1)
                      )}`}>
                        {Math.round(comparisonData.reduce((sum, m) => sum + m.avgPurityScore, 0) / (comparisonData.length || 1))}
                      </p>
                    </div>
                    <Award className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Chart Controls */}
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Button
                  variant={chartType === "bar" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setChartType("bar")}
                  className={chartType === "bar" ? "bg-amber-500 hover:bg-amber-600" : ""}
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Bar Chart
                </Button>
                <Button
                  variant={chartType === "radar" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setChartType("radar")}
                  className={chartType === "radar" ? "bg-amber-500 hover:bg-amber-600" : ""}
                >
                  <RadarIcon className="h-4 w-4 mr-2" />
                  Radar Chart
                </Button>
                <Button
                  variant={chartType === "pie" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setChartType("pie")}
                  className={chartType === "pie" ? "bg-amber-500 hover:bg-amber-600" : ""}
                >
                  <PieChartIcon className="h-4 w-4 mr-2" />
                  Pie Chart
                </Button>
              </div>
              <Select value={timeRange} onValueChange={(v: typeof timeRange) => setTimeRange(v)}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Time Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="quarter">Last Quarter</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Charts */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Performance Comparison</CardTitle>
                <CardDescription>
                  Compare key metrics across selected producers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
                  {chartType === "bar" && (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Verification Rate" fill="#F59E0B" />
                        <Bar dataKey="Compliance Score" fill="#10B981" />
                        <Bar dataKey="Purity Score" fill="#3B82F6" />
                        <Bar dataKey="Authenticity" fill="#8B5CF6" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                  {chartType === "radar" && (
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarChartData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="metric" />
                        <PolarRadiusAxis domain={[0, 100]} />
                        {comparisonData.map((m, i) => (
                          <Radar
                            key={m.brandId}
                            name={m.brandName}
                            dataKey={m.brandCode}
                            stroke={COLORS[i % COLORS.length]}
                            fill={COLORS[i % COLORS.length]}
                            fillOpacity={0.2}
                          />
                        ))}
                        <Legend />
                        <Tooltip />
                      </RadarChart>
                    </ResponsiveContainer>
                  )}
                  {chartType === "pie" && (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieChartData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={150}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Detailed Comparison Table */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Detailed Metrics</CardTitle>
                <CardDescription>
                  Complete breakdown of each producer's performance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4">Producer</th>
                        <th className="text-center py-3 px-4">Batches</th>
                        <th className="text-center py-3 px-4">Verified</th>
                        <th className="text-center py-3 px-4">Flagged</th>
                        <th className="text-center py-3 px-4">Verification Rate</th>
                        <th className="text-center py-3 px-4">Documents</th>
                        <th className="text-center py-3 px-4">Compliance</th>
                        <th className="text-center py-3 px-4">Purity</th>
                        <th className="text-center py-3 px-4">Authenticity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonData.map((m) => (
                        <tr key={m.brandId} className="border-b hover:bg-amber-50/50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {m.logoUrl && (
                                <img
                                  src={m.logoUrl}
                                  alt={m.brandName}
                                  className="h-8 w-8 rounded object-cover"
                                />
                              )}
                              <div>
                                <p className="font-medium">{m.brandName}</p>
                                <p className="text-xs text-muted-foreground">{m.country}</p>
                              </div>
                            </div>
                          </td>
                          <td className="text-center py-3 px-4">{m.totalBatches}</td>
                          <td className="text-center py-3 px-4">
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              {m.verifiedBatches}
                            </Badge>
                          </td>
                          <td className="text-center py-3 px-4">
                            <Badge variant="secondary" className="bg-red-100 text-red-800">
                              {m.flaggedBatches}
                            </Badge>
                          </td>
                          <td className="text-center py-3 px-4">
                            <div className="flex items-center justify-center gap-1">
                              <span className={`font-bold ${getScoreColor(m.verificationRate)}`}>
                                {m.verificationRate}%
                              </span>
                              {getTrendIcon(m.verificationRate)}
                            </div>
                          </td>
                          <td className="text-center py-3 px-4">{m.totalDocuments}</td>
                          <td className="text-center py-3 px-4">
                            <div className="flex items-center justify-center gap-1">
                              <span className={`font-bold ${getScoreColor(m.complianceScore)}`}>
                                {m.complianceScore}%
                              </span>
                              {getTrendIcon(m.complianceScore)}
                            </div>
                          </td>
                          <td className="text-center py-3 px-4">
                            <span className={`font-bold ${getScoreColor(m.avgPurityScore)}`}>
                              {m.avgPurityScore}
                            </span>
                          </td>
                          <td className="text-center py-3 px-4">
                            <span className={`font-bold ${getScoreColor(m.avgAuthenticityScore)}`}>
                              {m.avgAuthenticityScore}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
