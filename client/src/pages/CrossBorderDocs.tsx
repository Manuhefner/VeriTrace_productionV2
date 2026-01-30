import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FileText,
  Plus,
  Globe,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  Download,
  Ship,
  Plane,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";
import DocumentExpiryAlerts from "@/components/DocumentExpiryAlerts";
import BulkDocumentUpload from "@/components/BulkDocumentUpload";

const DOCUMENT_TYPES = [
  { value: "CUSTOMS_DECLARATION", label: "Customs Declaration" },
  { value: "PHYTOSANITARY_CERTIFICATE", label: "Phytosanitary Certificate" },
  { value: "CERTIFICATE_OF_ORIGIN", label: "Certificate of Origin" },
  { value: "HEALTH_CERTIFICATE", label: "Health Certificate" },
  { value: "ORGANIC_CERTIFICATION", label: "Organic Certification" },
  { value: "IMPORT_PERMIT", label: "Import Permit" },
  { value: "EXPORT_LICENSE", label: "Export License" },
  { value: "CITES_PERMIT", label: "CITES Permit" },
  { value: "EU_ENTRY_DOCUMENT", label: "EU Entry Document" },
  { value: "QUALITY_CERTIFICATE", label: "Quality Certificate" },
];

const COMMON_COUNTRIES = [
  "Belgium", "Netherlands", "Germany", "France", "United Kingdom",
  "Spain", "Italy", "Poland", "Austria", "Switzerland",
  "New Zealand", "Australia", "Argentina", "China", "USA",
];

export default function CrossBorderDocs() {
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  const { data: documents, isLoading, refetch } = trpc.crossBorderDocs.getAll.useQuery();
  const { data: batches } = trpc.batches.getAll.useQuery();

  const createDocMutation = trpc.crossBorderDocs.create.useMutation({
    onSuccess: () => {
      toast.success("Document created successfully!");
      setIsCreateOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to create document: ${error.message}`);
    },
  });

  const updateStatusMutation = trpc.crossBorderDocs.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated!");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update status: ${error.message}`);
    },
  });

  const [docForm, setDocForm] = useState({
    documentType: "" as string,
    documentNumber: "",
    issuingAuthority: "",
    issuingCountry: "",
    issueDate: "",
    expiryDate: "",
    originCountry: "",
    destinationCountry: "",
    portOfEntry: "",
    portOfExit: "",
    hsCode: "0409.00", // Default HS code for natural honey
    declaredValue: "",
    currency: "EUR",
    declaredWeight: "",
  });

  const handleCreateDoc = () => {
    if (!selectedBatchId || !docForm.documentType || !docForm.documentNumber) {
      toast.error("Please fill in required fields");
      return;
    }

    createDocMutation.mutate({
      batchId: selectedBatchId,
      documentType: docForm.documentType as any,
      documentNumber: docForm.documentNumber,
      issuingAuthority: docForm.issuingAuthority,
      issuingCountry: docForm.issuingCountry,
      issueDate: docForm.issueDate,
      expiryDate: docForm.expiryDate || undefined,
      originCountry: docForm.originCountry,
      destinationCountry: docForm.destinationCountry,
      portOfEntry: docForm.portOfEntry || undefined,
      portOfExit: docForm.portOfExit || undefined,
      hsCode: docForm.hsCode || undefined,
      declaredValue: docForm.declaredValue ? parseFloat(docForm.declaredValue) : undefined,
      currency: docForm.currency,
      declaredWeight: docForm.declaredWeight ? parseFloat(docForm.declaredWeight) : undefined,
    });
  };

  const resetForm = () => {
    setDocForm({
      documentType: "",
      documentNumber: "",
      issuingAuthority: "",
      issuingCountry: "",
      issueDate: "",
      expiryDate: "",
      originCountry: "",
      destinationCountry: "",
      portOfEntry: "",
      portOfExit: "",
      hsCode: "0409.00",
      declaredValue: "",
      currency: "EUR",
      declaredWeight: "",
    });
    setSelectedBatchId(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "REJECTED":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "EXPIRED":
        return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      default:
        return <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "REJECTED":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "EXPIRED":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    }
  };

  const getDocTypeLabel = (type: string) => {
    return DOCUMENT_TYPES.find((d) => d.value === type)?.label || type;
  };

  // Group documents by status
  const pendingDocs = documents?.filter((d) => d.complianceStatus === "PENDING") || [];
  const approvedDocs = documents?.filter((d) => d.complianceStatus === "APPROVED") || [];
  const flaggedDocs = documents?.filter((d) => ["REJECTED", "EXPIRED"].includes(d.complianceStatus)) || [];

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Please log in to manage documents.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <span className="text-amber-600 hover:text-amber-700 cursor-pointer">
                ← Back to Dashboard
              </span>
            </Link>
            <h1 className="text-xl font-bold text-forest-800">Cross-Border Documentation</h1>
          </div>
          <div className="flex gap-2">
            <BulkDocumentUpload onSuccess={() => refetch()} />
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="bg-amber-500 hover:bg-amber-600" onClick={resetForm}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Document
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Cross-Border Document</DialogTitle>
                <DialogDescription>
                  Register customs, phytosanitary, or compliance documents for international shipments.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="batch">Batch *</Label>
                    <Select
                      value={selectedBatchId?.toString() || ""}
                      onValueChange={(v) => setSelectedBatchId(parseInt(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select batch" />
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
                  <div>
                    <Label htmlFor="documentType">Document Type *</Label>
                    <Select
                      value={docForm.documentType}
                      onValueChange={(v) => setDocForm({ ...docForm, documentType: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="documentNumber">Document Number *</Label>
                    <Input
                      id="documentNumber"
                      placeholder="e.g., BE-2024-001234"
                      value={docForm.documentNumber}
                      onChange={(e) => setDocForm({ ...docForm, documentNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="issuingAuthority">Issuing Authority *</Label>
                    <Input
                      id="issuingAuthority"
                      placeholder="e.g., FASFC Belgium"
                      value={docForm.issuingAuthority}
                      onChange={(e) => setDocForm({ ...docForm, issuingAuthority: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="issuingCountry">Issuing Country *</Label>
                    <Select
                      value={docForm.issuingCountry}
                      onValueChange={(v) => setDocForm({ ...docForm, issuingCountry: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_COUNTRIES.map((country) => (
                          <SelectItem key={country} value={country}>
                            {country}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="issueDate">Issue Date *</Label>
                    <Input
                      id="issueDate"
                      type="date"
                      value={docForm.issueDate}
                      onChange={(e) => setDocForm({ ...docForm, issueDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="border-t pt-4 mt-2">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <Ship className="h-4 w-4" />
                    Shipment Details
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="originCountry">Origin Country *</Label>
                      <Select
                        value={docForm.originCountry}
                        onValueChange={(v) => setDocForm({ ...docForm, originCountry: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMMON_COUNTRIES.map((country) => (
                            <SelectItem key={country} value={country}>
                              {country}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="destinationCountry">Destination Country *</Label>
                      <Select
                        value={docForm.destinationCountry}
                        onValueChange={(v) => setDocForm({ ...docForm, destinationCountry: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMMON_COUNTRIES.map((country) => (
                            <SelectItem key={country} value={country}>
                              {country}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div>
                      <Label htmlFor="portOfExit">Port of Exit</Label>
                      <Input
                        id="portOfExit"
                        placeholder="e.g., Port of Antwerp"
                        value={docForm.portOfExit}
                        onChange={(e) => setDocForm({ ...docForm, portOfExit: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="portOfEntry">Port of Entry</Label>
                      <Input
                        id="portOfEntry"
                        placeholder="e.g., Port of Rotterdam"
                        value={docForm.portOfEntry}
                        onChange={(e) => setDocForm({ ...docForm, portOfEntry: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4 mt-2">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Customs Information
                  </h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="hsCode">HS Code</Label>
                      <Input
                        id="hsCode"
                        placeholder="0409.00"
                        value={docForm.hsCode}
                        onChange={(e) => setDocForm({ ...docForm, hsCode: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        0409.00 = Natural honey
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="declaredValue">Declared Value</Label>
                      <div className="flex gap-2">
                        <Input
                          id="declaredValue"
                          type="number"
                          placeholder="0.00"
                          value={docForm.declaredValue}
                          onChange={(e) => setDocForm({ ...docForm, declaredValue: e.target.value })}
                        />
                        <Select
                          value={docForm.currency}
                          onValueChange={(v) => setDocForm({ ...docForm, currency: v })}
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EUR">EUR</SelectItem>
                            <SelectItem value="USD">USD</SelectItem>
                            <SelectItem value="GBP">GBP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="declaredWeight">Weight (kg)</Label>
                      <Input
                        id="declaredWeight"
                        type="number"
                        placeholder="0.00"
                        value={docForm.declaredWeight}
                        onChange={(e) => setDocForm({ ...docForm, declaredWeight: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleCreateDoc}
                  disabled={createDocMutation.isPending}
                  className="w-full bg-amber-500 hover:bg-amber-600"
                >
                  {createDocMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Document"
                  )}
                </Button>
              </div>
            </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        {/* Expiry Alerts */}
        <div className="mb-8">
          <DocumentExpiryAlerts compact />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Documents</p>
                  <p className="text-2xl font-bold">{documents?.length || 0}</p>
                </div>
                <FileText className="h-8 w-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Review</p>
                  <p className="text-2xl font-bold text-blue-600">{pendingDocs.length}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Approved</p>
                  <p className="text-2xl font-bold text-green-600">{approvedDocs.length}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Flagged</p>
                  <p className="text-2xl font-bold text-red-600">{flaggedDocs.length}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="glass-card">
            <TabsTrigger value="all">All Documents</TabsTrigger>
            <TabsTrigger value="pending">Pending ({pendingDocs.length})</TabsTrigger>
            <TabsTrigger value="approved">Approved ({approvedDocs.length})</TabsTrigger>
            <TabsTrigger value="flagged">Flagged ({flaggedDocs.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
              </div>
            ) : documents?.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Documents Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start by adding cross-border documentation for your honey shipments.
                  </p>
                  <Button
                    onClick={() => setIsCreateOpen(true)}
                    className="bg-amber-500 hover:bg-amber-600"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add First Document
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {documents?.map((doc) => (
                  <Card key={doc.id} className="glass-card">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            {getStatusIcon(doc.complianceStatus)}
                            <h3 className="font-semibold">{getDocTypeLabel(doc.documentType)}</h3>
                            <Badge variant="outline">{doc.documentNumber}</Badge>
                            <Badge className={getStatusColor(doc.complianceStatus)}>
                              {doc.complianceStatus}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-4 gap-4 text-sm text-muted-foreground">
                            <div>
                              <p className="font-medium text-foreground">Route</p>
                              <p className="flex items-center gap-1">
                                {doc.originCountry}
                                <Plane className="h-3 w-3 mx-1" />
                                {doc.destinationCountry}
                              </p>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">Issuing Authority</p>
                              <p>{doc.issuingAuthority}</p>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">Issue Date</p>
                              <p>{new Date(doc.issueDate).toLocaleDateString()}</p>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">Value</p>
                              <p>
                                {doc.declaredValue
                                  ? `${doc.currency} ${parseFloat(doc.declaredValue).toLocaleString()}`
                                  : "-"}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {doc.complianceStatus === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-green-600 border-green-600"
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: doc.id,
                                    complianceStatus: "APPROVED",
                                  })
                                }
                              >
                                <CheckCircle className="mr-1 h-3 w-3" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 border-red-600"
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: doc.id,
                                    complianceStatus: "REJECTED",
                                  })
                                }
                              >
                                <XCircle className="mr-1 h-3 w-3" />
                                Reject
                              </Button>
                            </>
                          )}
                          {doc.documentUrl && (
                            <Button size="sm" variant="outline" asChild>
                              <a href={doc.documentUrl} target="_blank" rel="noopener noreferrer">
                                <Download className="mr-1 h-3 w-3" />
                                View
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pending">
            <div className="space-y-4">
              {pendingDocs.map((doc) => (
                <Card key={doc.id} className="glass-card border-blue-200">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <Clock className="h-4 w-4 text-blue-600" />
                          <h3 className="font-semibold">{getDocTypeLabel(doc.documentType)}</h3>
                          <Badge variant="outline">{doc.documentNumber}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {doc.originCountry} → {doc.destinationCountry} | {doc.issuingAuthority}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: doc.id,
                              complianceStatus: "APPROVED",
                            })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: doc.id,
                              complianceStatus: "REJECTED",
                            })
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {pendingDocs.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  No pending documents to review.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="approved">
            <div className="space-y-4">
              {approvedDocs.map((doc) => (
                <Card key={doc.id} className="glass-card border-green-200">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <h3 className="font-semibold">{getDocTypeLabel(doc.documentType)}</h3>
                      <Badge variant="outline">{doc.documentNumber}</Badge>
                      <span className="text-sm text-muted-foreground ml-auto">
                        {doc.originCountry} → {doc.destinationCountry}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {approvedDocs.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  No approved documents yet.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="flagged">
            <div className="space-y-4">
              {flaggedDocs.map((doc) => (
                <Card key={doc.id} className="glass-card border-red-200">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      {doc.complianceStatus === "EXPIRED" ? (
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      <h3 className="font-semibold">{getDocTypeLabel(doc.documentType)}</h3>
                      <Badge variant="outline">{doc.documentNumber}</Badge>
                      <Badge className={getStatusColor(doc.complianceStatus)}>
                        {doc.complianceStatus}
                      </Badge>
                      <span className="text-sm text-muted-foreground ml-auto">
                        {doc.originCountry} → {doc.destinationCountry}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {flaggedDocs.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  No flagged documents.
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
