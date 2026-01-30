import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import FileUpload from "@/components/FileUpload";
import { FlaskConical, Plus, Download, CheckCircle2, AlertTriangle, FileText } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export default function LabResults() {
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: batches, isLoading: batchesLoading } = trpc.batches.getByProducer.useQuery(
    undefined,
    { enabled: !!user }
  );

  const uploadMutation = trpc.labReports.uploadReport.useMutation({
    onSuccess: () => {
      toast.success("Lab report uploaded successfully!");
    },
    onError: (error: { message: string }) => {
      toast.error(`Upload failed: ${error.message}`);
      setIsUploading(false);
    },
  });

  const createReportMutation = trpc.labReports.create.useMutation({
    onSuccess: () => {
      toast.success("Lab report created successfully!");
      setIsCreateOpen(false);
      resetForm();
      setIsUploading(false);
    },
    onError: (error: { message: string }) => {
      toast.error(`Failed to create report: ${error.message}`);
      setIsUploading(false);
    },
  });

  const [reportForm, setReportForm] = useState({
    batchId: "",
    labName: "",
    testDate: new Date().toISOString().split("T")[0],
    pollenCount: "",
    moistureContent: "",
    hmfLevel: "",
    fructose: "",
    glucose: "",
    sucrose: "",
    verificationStatus: "VERIFIED" as "VERIFIED" | "FLAGGED",
    flaggedReasons: [] as string[],
    purityScore: "",
    authenticityScore: "",
    notes: "",
  });

  const resetForm = () => {
    setReportForm({
      batchId: "",
      labName: "",
      testDate: new Date().toISOString().split("T")[0],
      pollenCount: "",
      moistureContent: "",
      hmfLevel: "",
      fructose: "",
      glucose: "",
      sucrose: "",
      verificationStatus: "VERIFIED",
      flaggedReasons: [],
      purityScore: "",
      authenticityScore: "",
      notes: "",
    });
    setSelectedFile(null);
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
  };

  const handleSubmit = async () => {
    if (!reportForm.batchId) {
      toast.error("Please select a batch");
      return;
    }

    setIsUploading(true);

    try {
      let reportUrl: string | undefined;

      // Upload file if selected
      if (selectedFile) {
        const reader = new FileReader();
        reader.readAsDataURL(selectedFile);
        
        await new Promise((resolve, reject) => {
          reader.onload = async () => {
            try {
              const base64Data = (reader.result as string).split(",")[1];
              const result = await uploadMutation.mutateAsync({
                batchId: parseInt(reportForm.batchId),
                fileName: selectedFile.name,
                fileData: base64Data,
                mimeType: selectedFile.type,
              });
              reportUrl = result.url;
              resolve(result);
            } catch (error) {
              reject(error);
            }
          };
          reader.onerror = reject;
        });
      }

      // Create lab report record
      await createReportMutation.mutateAsync({
        batchId: parseInt(reportForm.batchId),
        labName: reportForm.labName,
        testDate: reportForm.testDate,
        reportUrl,
        pollenCount: reportForm.pollenCount ? parseInt(reportForm.pollenCount) : undefined,
        moistureContent: reportForm.moistureContent ? parseFloat(reportForm.moistureContent) : undefined,
        hmfLevel: reportForm.hmfLevel ? parseFloat(reportForm.hmfLevel) : undefined,
        sugarProfile: reportForm.fructose && reportForm.glucose && reportForm.sucrose
          ? {
              fructose: parseFloat(reportForm.fructose),
              glucose: parseFloat(reportForm.glucose),
              sucrose: parseFloat(reportForm.sucrose),
            }
          : undefined,
        verificationStatus: reportForm.verificationStatus,
        flaggedReasons: reportForm.flaggedReasons.length > 0 ? reportForm.flaggedReasons : undefined,
        purityScore: reportForm.purityScore ? parseInt(reportForm.purityScore) : undefined,
        authenticityScore: reportForm.authenticityScore ? parseInt(reportForm.authenticityScore) : undefined,
        notes: reportForm.notes || undefined,
      });
    } catch (error) {
      console.error("Error submitting lab report:", error);
    }
  };

  if (!user) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Please log in to manage lab results</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-7xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Laboratory Test Results</h1>
          <p className="text-muted-foreground">
            Upload and manage laboratory test reports for your honey batches
          </p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="lg">
              <Plus className="h-4 w-4 mr-2" />
              Add Lab Report
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Laboratory Test Report</DialogTitle>
              <DialogDescription>
                Upload test results and verification data for a honey batch
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              {/* Batch Selection */}
              <div>
                <Label htmlFor="batch">Select Batch</Label>
                <Select
                  value={reportForm.batchId}
                  onValueChange={(value) => setReportForm({ ...reportForm, batchId: value })}
                >
                  <SelectTrigger id="batch">
                    <SelectValue placeholder="Choose a batch" />
                  </SelectTrigger>
                  <SelectContent>
                    {batchesLoading && <SelectItem value="loading">Loading...</SelectItem>}
                    {batches?.map((batch) => (
                      <SelectItem key={batch.id} value={batch.id.toString()}>
                        {batch.batchNumber} - {batch.floralType}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* File Upload */}
              <div>
                <Label>Upload PDF Report (Optional)</Label>
                <FileUpload
                  onFileSelect={handleFileSelect}
                  accept=".pdf"
                  maxSize={16}
                  disabled={isUploading}
                />
              </div>

              {/* Lab Information */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="lab-name">Laboratory Name</Label>
                  <Input
                    id="lab-name"
                    placeholder="e.g., Vermont Honey Testing Lab"
                    value={reportForm.labName}
                    onChange={(e) => setReportForm({ ...reportForm, labName: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="test-date">Test Date</Label>
                  <Input
                    id="test-date"
                    type="date"
                    value={reportForm.testDate}
                    onChange={(e) => setReportForm({ ...reportForm, testDate: e.target.value })}
                  />
                </div>
              </div>

              {/* Test Results */}
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="pollen-count">Pollen Count</Label>
                  <Input
                    id="pollen-count"
                    type="number"
                    placeholder="e.g., 45000"
                    value={reportForm.pollenCount}
                    onChange={(e) => setReportForm({ ...reportForm, pollenCount: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="moisture">Moisture Content (%)</Label>
                  <Input
                    id="moisture"
                    type="number"
                    step="0.1"
                    placeholder="e.g., 17.2"
                    value={reportForm.moistureContent}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, moistureContent: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="hmf">HMF Level (mg/kg)</Label>
                  <Input
                    id="hmf"
                    type="number"
                    step="0.1"
                    placeholder="e.g., 12.5"
                    value={reportForm.hmfLevel}
                    onChange={(e) => setReportForm({ ...reportForm, hmfLevel: e.target.value })}
                  />
                </div>
              </div>

              {/* Sugar Profile */}
              <div className="space-y-2">
                <Label>Sugar Profile (%)</Label>
                <div className="grid md:grid-cols-3 gap-4">
                  <Input
                    placeholder="Fructose"
                    type="number"
                    step="0.1"
                    value={reportForm.fructose}
                    onChange={(e) => setReportForm({ ...reportForm, fructose: e.target.value })}
                  />
                  <Input
                    placeholder="Glucose"
                    type="number"
                    step="0.1"
                    value={reportForm.glucose}
                    onChange={(e) => setReportForm({ ...reportForm, glucose: e.target.value })}
                  />
                  <Input
                    placeholder="Sucrose"
                    type="number"
                    step="0.1"
                    value={reportForm.sucrose}
                    onChange={(e) => setReportForm({ ...reportForm, sucrose: e.target.value })}
                  />
                </div>
              </div>

              {/* Verification Status */}
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="verification">Verification Status</Label>
                  <Select
                    value={reportForm.verificationStatus}
                    onValueChange={(value: "VERIFIED" | "FLAGGED") =>
                      setReportForm({ ...reportForm, verificationStatus: value })
                    }
                  >
                    <SelectTrigger id="verification">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VERIFIED">VERIFIED</SelectItem>
                      <SelectItem value="FLAGGED">FLAGGED</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="purity">Purity Score (0-100)</Label>
                  <Input
                    id="purity"
                    type="number"
                    min="0"
                    max="100"
                    placeholder="e.g., 98"
                    value={reportForm.purityScore}
                    onChange={(e) => setReportForm({ ...reportForm, purityScore: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="authenticity">Authenticity Score (0-100)</Label>
                  <Input
                    id="authenticity"
                    type="number"
                    min="0"
                    max="100"
                    placeholder="e.g., 99"
                    value={reportForm.authenticityScore}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, authenticityScore: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional observations or comments..."
                  value={reportForm.notes}
                  onChange={(e) => setReportForm({ ...reportForm, notes: e.target.value })}
                />
              </div>

              <Button onClick={handleSubmit} className="w-full" disabled={isUploading}>
                {isUploading ? "Uploading..." : "Submit Lab Report"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lab Reports List */}
      <div className="grid gap-6">
        {batches?.map((batch) => (
          <Card key={batch.id} className="glass-card border-0">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FlaskConical className="h-5 w-5 text-primary" />
                    {batch.batchNumber}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {batch.floralType} - Harvested {new Date(batch.harvestDate).toLocaleDateString()}
                  </p>
                </div>
                <Badge
                  className={
                    batch.verificationStatus === "VERIFIED"
                      ? "bg-accent text-accent-foreground"
                      : batch.verificationStatus === "FLAGGED"
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-primary text-primary-foreground"
                  }
                >
                  {batch.verificationStatus === "VERIFIED" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                  {batch.verificationStatus === "FLAGGED" && <AlertTriangle className="h-3 w-3 mr-1" />}
                  {batch.verificationStatus}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                No lab reports uploaded yet. Click "Add Lab Report" to upload test results.
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
