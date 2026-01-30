import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  FileText,
  Info,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface BulkDocumentUploadProps {
  onSuccess?: () => void;
}

export default function BulkDocumentUpload({ onSuccess }: BulkDocumentUploadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [csvContent, setCsvContent] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<string[][]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: templateData } = trpc.crossBorderDocs.getCsvTemplate.useQuery();
  
  const bulkImport = trpc.crossBorderDocs.bulkImport.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("Import completed!", {
          description: data.message,
        });
        onSuccess?.();
        resetForm();
        setIsOpen(false);
      } else {
        toast.error("Import failed", {
          description: data.message,
        });
      }
    },
    onError: (error) => {
      toast.error("Import failed", {
        description: error.message,
      });
    },
  });

  const resetForm = () => {
    setCsvContent(null);
    setFileName(null);
    setPreviewData([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      toast.error("Invalid file type", {
        description: "Please upload a CSV file",
      });
      return;
    }

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setCsvContent(content);

      // Parse preview (first 6 rows)
      const lines = content.trim().split("\n").slice(0, 6);
      const preview = lines.map(line => parseCSVLine(line));
      setPreviewData(preview);
    };
    reader.readAsText(file);
  };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const downloadTemplate = () => {
    if (!templateData) return;

    const blob = new Blob([templateData.template], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cross_border_documents_template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Template downloaded");
  };

  const handleImport = () => {
    if (!csvContent) {
      toast.error("No file selected");
      return;
    }
    bulkImport.mutate({ csvContent });
  };

  const importResult = bulkImport.data;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Upload className="h-4 w-4" />
          Bulk Import
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-amber-500" />
            Bulk Import Cross-Border Documents
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple documents at once. Download the template for the correct format.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-4">
          {/* Template Download */}
          <Card className="border-dashed">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-100">
                    <Download className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium">CSV Template</p>
                    <p className="text-sm text-muted-foreground">
                      Download the template with all required columns
                    </p>
                  </div>
                </div>
                <Button variant="outline" onClick={downloadTemplate} disabled={!templateData}>
                  <Download className="h-4 w-4 mr-2" />
                  Download Template
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Valid Document Types */}
          {templateData && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Valid Document Types
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1">
                  {templateData.validDocumentTypes.map((type) => (
                    <Badge key={type} variant="secondary" className="text-xs">
                      {type}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* File Upload */}
          <Card>
            <CardContent className="pt-4">
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  csvContent ? "border-green-300 bg-green-50" : "border-gray-300 hover:border-amber-400"
                }`}
                onClick={() => fileInputRef.current?.click()}
                style={{ cursor: "pointer" }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {csvContent ? (
                  <div className="space-y-2">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                    <p className="font-medium text-green-700">{fileName}</p>
                    <p className="text-sm text-green-600">
                      {previewData.length - 1} rows detected (click to change file)
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                    <p className="font-medium">Click to upload CSV file</p>
                    <p className="text-sm text-muted-foreground">
                      or drag and drop your file here
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Preview */}
          {previewData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Preview (First 5 rows)</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="w-full">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {previewData[0]?.slice(0, 6).map((header, i) => (
                          <TableHead key={i} className="text-xs whitespace-nowrap">
                            {header}
                          </TableHead>
                        ))}
                        {previewData[0]?.length > 6 && (
                          <TableHead className="text-xs">...</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.slice(1).map((row, rowIndex) => (
                        <TableRow key={rowIndex}>
                          {row.slice(0, 6).map((cell, cellIndex) => (
                            <TableCell key={cellIndex} className="text-xs whitespace-nowrap">
                              {cell || "-"}
                            </TableCell>
                          ))}
                          {row.length > 6 && (
                            <TableCell className="text-xs">...</TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Import Result */}
          {importResult && (
            <Card className={importResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  {importResult.success ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  Import Results
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="bg-green-500">
                      {importResult.imported} Imported
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive">
                      {importResult.failed} Failed
                    </Badge>
                  </div>
                </div>

                {importResult.parseErrors && importResult.parseErrors.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-red-700">Parse Errors:</p>
                    <ScrollArea className="h-32">
                      {importResult.parseErrors.slice(0, 10).map((error, i) => (
                        <p key={i} className="text-xs text-red-600">
                          Row {error.row}: {error.field} - {error.message}
                        </p>
                      ))}
                    </ScrollArea>
                  </div>
                )}

                {importResult.importErrors && importResult.importErrors.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-red-700">Import Errors:</p>
                    <ScrollArea className="h-32">
                      {importResult.importErrors.slice(0, 10).map((error, i) => (
                        <p key={i} className="text-xs text-red-600">
                          Row {error.row}: {error.message}
                        </p>
                      ))}
                    </ScrollArea>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => { resetForm(); setIsOpen(false); }}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={!csvContent || bulkImport.isPending}
            className="bg-amber-500 hover:bg-amber-600"
          >
            {bulkImport.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Import Documents
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
