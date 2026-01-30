import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  FileText, 
  Download, 
  Award,
  BarChart3,
  Shield,
  Loader2,
  Search
} from "lucide-react";

export default function PdfExport() {
  const [batchNumber, setBatchNumber] = useState("");
  const [searchedBatch, setSearchedBatch] = useState("");

  const { data: certificateData, isLoading: certificateLoading, refetch: refetchCertificate } = 
    trpc.pdfExport.generateBatchCertificate.useQuery(
      { batchNumber: searchedBatch },
      { enabled: !!searchedBatch }
    );

  const { data: comparisonData, isLoading: comparisonLoading, refetch: refetchComparison } = 
    trpc.pdfExport.generateComparisonReport.useQuery(undefined, { enabled: false });

  const { data: complianceData, isLoading: complianceLoading, refetch: refetchCompliance } = 
    trpc.pdfExport.generateComplianceSummary.useQuery(undefined, { enabled: false });

  const handleSearchBatch = () => {
    if (!batchNumber.trim()) {
      toast.error("Please enter a batch number");
      return;
    }
    setSearchedBatch(batchNumber.trim());
  };

  const downloadHtml = (html: string, filename: string) => {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${filename}`);
  };

  const openPreview = (html: string) => {
    const newWindow = window.open("", "_blank");
    if (newWindow) {
      newWindow.document.write(html);
      newWindow.document.close();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <div className="h-6 w-px bg-amber-200" />
            <h1 className="text-xl font-semibold text-forest-800">PDF Export Center</h1>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-forest-800 mb-2">Export Reports & Certificates</h2>
          <p className="text-muted-foreground">Generate downloadable PDF documents for compliance and regulatory submissions</p>
        </div>

        <Tabs defaultValue="certificate" className="space-y-6">
          <TabsList className="bg-white/50 border border-amber-100">
            <TabsTrigger value="certificate" className="data-[state=active]:bg-amber-500 data-[state=active]:text-white">
              <Award className="h-4 w-4 mr-2" />
              Batch Certificate
            </TabsTrigger>
            <TabsTrigger value="comparison" className="data-[state=active]:bg-amber-500 data-[state=active]:text-white">
              <BarChart3 className="h-4 w-4 mr-2" />
              Comparison Report
            </TabsTrigger>
            <TabsTrigger value="compliance" className="data-[state=active]:bg-amber-500 data-[state=active]:text-white">
              <Shield className="h-4 w-4 mr-2" />
              Compliance Summary
            </TabsTrigger>
          </TabsList>

          {/* Batch Certificate Tab */}
          <TabsContent value="certificate">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    Certificate of Authenticity
                  </CardTitle>
                  <CardDescription>
                    Generate a printable certificate for any verified honey batch
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="batchNumber">Batch Number</Label>
                    <div className="flex gap-2">
                      <Input
                        id="batchNumber"
                        placeholder="e.g., VT-2024-001"
                        value={batchNumber}
                        onChange={(e) => setBatchNumber(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearchBatch()}
                      />
                      <Button onClick={handleSearchBatch} disabled={certificateLoading}>
                        {certificateLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Search className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {certificateData && (
                    <div className="pt-4 space-y-3">
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm text-green-700 font-medium">✓ Certificate generated successfully</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => openPreview(certificateData.html)}
                          variant="outline"
                          className="flex-1"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Preview
                        </Button>
                        <Button 
                          onClick={() => downloadHtml(certificateData.html, certificateData.filename)}
                          className="flex-1 bg-amber-500 hover:bg-amber-600"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800">Certificate Features</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Complete batch details including honey type and floral source</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Verification status badge (Verified/Flagged/Pending)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Full supply chain journey timeline</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Beekeeper and producer information</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Purity score from lab analysis</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Print-ready format with professional styling</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Comparison Report Tab */}
          <TabsContent value="comparison">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-amber-500" />
                    Producer Comparison Report
                  </CardTitle>
                  <CardDescription>
                    Generate a comprehensive comparison of all brands and producers
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    This report includes verification rates, compliance scores, and batch statistics for all registered brands.
                  </p>

                  <Button 
                    onClick={() => refetchComparison()}
                    disabled={comparisonLoading}
                    className="w-full bg-amber-500 hover:bg-amber-600"
                  >
                    {comparisonLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Generate Report
                      </>
                    )}
                  </Button>

                  {comparisonData && (
                    <div className="pt-4 space-y-3">
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm text-green-700 font-medium">✓ Report generated successfully</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => openPreview(comparisonData.html)}
                          variant="outline"
                          className="flex-1"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Preview
                        </Button>
                        <Button 
                          onClick={() => downloadHtml(comparisonData.html, comparisonData.filename)}
                          className="flex-1 bg-amber-500 hover:bg-amber-600"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800">Report Contents</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Side-by-side brand comparison table</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Verification rate metrics per brand</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Compliance score calculations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Total and verified batch counts</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Average purity scores</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5" />
                      <span>Summary statistics and insights</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Compliance Summary Tab */}
          <TabsContent value="compliance">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <Shield className="h-5 w-5 text-green-600" />
                    Compliance Summary Report
                  </CardTitle>
                  <CardDescription>
                    Generate a summary of all cross-border compliance documents
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    This report provides an overview of document status, expiry tracking, and compliance recommendations.
                  </p>

                  <Button 
                    onClick={() => refetchCompliance()}
                    disabled={complianceLoading}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {complianceLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Generate Summary
                      </>
                    )}
                  </Button>

                  {complianceData && (
                    <div className="pt-4 space-y-3">
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm text-green-700 font-medium">✓ Summary generated successfully</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => openPreview(complianceData.html)}
                          variant="outline"
                          className="flex-1"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Preview
                        </Button>
                        <Button 
                          onClick={() => downloadHtml(complianceData.html, complianceData.filename)}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800">Summary Contents</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5" />
                      <span>Document status overview (valid, expiring, expired)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5" />
                      <span>Breakdown by document type</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5" />
                      <span>Compliance rate calculations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5" />
                      <span>Actionable recommendations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5" />
                      <span>Period-specific reporting</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5" />
                      <span>Regulatory submission ready format</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
