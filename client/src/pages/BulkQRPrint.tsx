import { useState, useRef } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ArrowLeft, 
  Printer, 
  QrCode, 
  Download,
  CheckCircle2,
  Grid3X3,
  LayoutGrid,
  Search,
  Hexagon,
  Package
} from "lucide-react";
import QRCode from "qrcode";

interface Batch {
  id: number;
  batchNumber: string;
  floralType: string;
  harvestDate: Date;
  verificationStatus: string;
  beekeeperId: string;
  location: { lat: number; lng: number; address: string };
}

type LabelSize = "small" | "medium" | "large";
type LayoutType = "grid" | "sheet";

interface PrintSettings {
  labelSize: LabelSize;
  layout: LayoutType;
  showBatchNumber: boolean;
  showFloralType: boolean;
  showHarvestDate: boolean;
  showVerifyUrl: boolean;
  labelsPerRow: number;
}

const LABEL_SIZES: Record<LabelSize, { width: number; height: number; qrSize: number }> = {
  small: { width: 50, height: 50, qrSize: 35 },
  medium: { width: 75, height: 75, qrSize: 55 },
  large: { width: 100, height: 100, qrSize: 80 },
};

export default function BulkQRPrint() {
  const [selectedBatches, setSelectedBatches] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [qrCodes, setQrCodes] = useState<Map<number, string>>(new Map());
  const [isGenerating, setIsGenerating] = useState(false);
  const [settings, setSettings] = useState<PrintSettings>({
    labelSize: "medium",
    layout: "grid",
    showBatchNumber: true,
    showFloralType: true,
    showHarvestDate: false,
    showVerifyUrl: true,
    labelsPerRow: 4,
  });
  const printRef = useRef<HTMLDivElement>(null);

  const { data: batches, isLoading } = trpc.batches.getAll.useQuery();

  // Filter batches
  const filteredBatches = batches?.filter((batch) => {
    const b = batch as Batch;
    return b.batchNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.floralType?.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  // Toggle batch selection
  const toggleBatch = (batchId: number) => {
    setSelectedBatches(prev => 
      prev.includes(batchId) 
        ? prev.filter(id => id !== batchId)
        : [...prev, batchId]
    );
  };

  // Select all filtered batches
  const selectAll = () => {
    const allIds = filteredBatches.map((b) => (b as Batch).id);
    setSelectedBatches(allIds);
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedBatches([]);
    setQrCodes(new Map());
  };

  // Generate QR codes for selected batches
  const generateQRCodes = async () => {
    setIsGenerating(true);
    const newQrCodes = new Map<number, string>();
    
    for (const batchId of selectedBatches) {
      const batch = batches?.find((b) => (b as Batch).id === batchId) as Batch | undefined;
      if (batch) {
        const verifyUrl = `${window.location.origin}/verify/${batch.batchNumber}`;
        try {
          const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
            width: LABEL_SIZES[settings.labelSize].qrSize * 3,
            margin: 1,
            color: {
              dark: "#1a1a1a",
              light: "#ffffff",
            },
          });
          newQrCodes.set(batchId, qrDataUrl);
        } catch (err) {
          console.error(`Failed to generate QR for batch ${batch.batchNumber}:`, err);
        }
      }
    }
    
    setQrCodes(newQrCodes);
    setIsGenerating(false);
  };

  // Print labels
  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const labelSize = LABEL_SIZES[settings.labelSize];
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>VeriTrace QR Labels</title>
          <style>
            @page {
              size: A4;
              margin: 10mm;
            }
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 0;
            }
            .print-container {
              display: flex;
              flex-wrap: wrap;
              gap: 5mm;
              justify-content: flex-start;
            }
            .label {
              width: ${labelSize.width}mm;
              height: ${labelSize.height}mm;
              border: 1px dashed #ccc;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              padding: 2mm;
              box-sizing: border-box;
              page-break-inside: avoid;
            }
            .label img {
              width: ${labelSize.qrSize}mm;
              height: ${labelSize.qrSize}mm;
            }
            .label-text {
              font-size: ${settings.labelSize === "small" ? "6pt" : settings.labelSize === "medium" ? "8pt" : "10pt"};
              text-align: center;
              margin-top: 1mm;
              line-height: 1.2;
            }
            .batch-number {
              font-weight: bold;
              color: #d97706;
            }
            .floral-type {
              color: #166534;
            }
            .verify-url {
              font-size: ${settings.labelSize === "small" ? "5pt" : "6pt"};
              color: #666;
            }
            @media print {
              .label {
                border: 1px dashed #ddd;
              }
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            ${printContent.innerHTML}
          </div>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  // Download as PDF (using print to PDF)
  const handleDownload = () => {
    handlePrint();
  };

  const selectedBatchData = selectedBatches
    .map(id => batches?.find((b) => (b as unknown as Batch).id === id) as unknown as Batch | undefined)
    .filter(Boolean) as Batch[];

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Hexagon className="h-6 w-6 text-amber-500 fill-amber-100" />
              <span className="text-xl font-bold text-amber-600">VeriTrace</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="bg-amber-50">
              <QrCode className="h-3 w-3 mr-1" />
              {selectedBatches.length} selected
            </Badge>
            {qrCodes.size > 0 && (
              <>
                <Button variant="outline" onClick={handleDownload}>
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
                <Button onClick={handlePrint} className="bg-amber-500 hover:bg-amber-600">
                  <Printer className="h-4 w-4 mr-2" />
                  Print Labels
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel - Batch Selection */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-amber-500" />
                  Select Batches for QR Labels
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Search and Actions */}
                <div className="flex gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search batches..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button variant="outline" onClick={selectAll}>
                    Select All
                  </Button>
                  <Button variant="outline" onClick={clearSelection}>
                    Clear
                  </Button>
                </div>

                {/* Batch List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {isLoading ? (
                    <div className="text-center py-8 text-gray-500">Loading batches...</div>
                  ) : filteredBatches.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">No batches found</div>
                  ) : (
                    filteredBatches.map((batchData) => {
                      const batch = batchData as unknown as Batch;
                      const isSelected = selectedBatches.includes(batch.id);
                      return (
                        <div
                          key={batch.id}
                          className={`flex items-center gap-4 p-4 rounded-lg border transition-colors cursor-pointer ${
                            isSelected 
                              ? "bg-amber-50 border-amber-300" 
                              : "bg-white border-gray-200 hover:border-amber-200"
                          }`}
                          onClick={() => toggleBatch(batch.id)}
                        >
                          <Checkbox 
                            checked={isSelected}
                            onCheckedChange={() => toggleBatch(batch.id)}
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-amber-600">
                                {batch.batchNumber}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {batch.verificationStatus}
                              </Badge>
                            </div>
                            <div className="text-sm text-gray-500 flex items-center gap-4 mt-1">
                              {batch.floralType && (
                                <span className="text-green-600">{batch.floralType}</span>
                              )}
                              <span>
                                Harvested: {new Date(batch.harvestDate).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="h-5 w-5 text-amber-500" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Generate Button */}
            {selectedBatches.length > 0 && qrCodes.size === 0 && (
              <Button 
                size="lg" 
                className="w-full bg-amber-500 hover:bg-amber-600"
                onClick={generateQRCodes}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>Generating QR Codes...</>
                ) : (
                  <>
                    <QrCode className="h-5 w-5 mr-2" />
                    Generate {selectedBatches.length} QR Code{selectedBatches.length > 1 ? "s" : ""}
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Right Panel - Settings & Preview */}
          <div className="space-y-6">
            {/* Print Settings */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg">Label Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Label Size</Label>
                  <Select 
                    value={settings.labelSize} 
                    onValueChange={(v: LabelSize) => setSettings(s => ({ ...s, labelSize: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small (50mm x 50mm)</SelectItem>
                      <SelectItem value="medium">Medium (75mm x 75mm)</SelectItem>
                      <SelectItem value="large">Large (100mm x 100mm)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Layout</Label>
                  <div className="flex gap-2 mt-2">
                    <Button
                      variant={settings.layout === "grid" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSettings(s => ({ ...s, layout: "grid" }))}
                    >
                      <Grid3X3 className="h-4 w-4 mr-2" />
                      Grid
                    </Button>
                    <Button
                      variant={settings.layout === "sheet" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSettings(s => ({ ...s, layout: "sheet" }))}
                    >
                      <LayoutGrid className="h-4 w-4 mr-2" />
                      Sheet
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Label>Label Content</Label>
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="showBatchNumber"
                      checked={settings.showBatchNumber}
                      onCheckedChange={(c) => setSettings(s => ({ ...s, showBatchNumber: !!c }))}
                    />
                    <label htmlFor="showBatchNumber" className="text-sm">Batch Number</label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="showFloralType"
                      checked={settings.showFloralType}
                      onCheckedChange={(c) => setSettings(s => ({ ...s, showFloralType: !!c }))}
                    />
                    <label htmlFor="showFloralType" className="text-sm">Floral Type</label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="showHarvestDate"
                      checked={settings.showHarvestDate}
                      onCheckedChange={(c) => setSettings(s => ({ ...s, showHarvestDate: !!c }))}
                    />
                    <label htmlFor="showHarvestDate" className="text-sm">Harvest Date</label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="showVerifyUrl"
                      checked={settings.showVerifyUrl}
                      onCheckedChange={(c) => setSettings(s => ({ ...s, showVerifyUrl: !!c }))}
                    />
                    <label htmlFor="showVerifyUrl" className="text-sm">Verify URL</label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Preview */}
            {qrCodes.size > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-white border rounded-lg p-4 max-h-80 overflow-y-auto">
                    <div 
                      ref={printRef}
                      className="flex flex-wrap gap-2 justify-center"
                    >
                      {selectedBatchData.map((batch) => {
                        const qrDataUrl = qrCodes.get(batch.id);
                        if (!qrDataUrl) return null;
                        
                        return (
                          <div 
                            key={batch.id} 
                            className="label flex flex-col items-center p-2 border border-dashed border-gray-300 rounded"
                            style={{ 
                              width: `${LABEL_SIZES[settings.labelSize].width * 0.8}px`,
                              minHeight: `${LABEL_SIZES[settings.labelSize].height * 0.8}px`
                            }}
                          >
                            <img 
                              src={qrDataUrl} 
                              alt={`QR for ${batch.batchNumber}`}
                              style={{ 
                                width: `${LABEL_SIZES[settings.labelSize].qrSize * 0.8}px`,
                                height: `${LABEL_SIZES[settings.labelSize].qrSize * 0.8}px`
                              }}
                            />
                            <div className="label-text text-center mt-1">
                              {settings.showBatchNumber && (
                                <div className="batch-number text-xs font-bold text-amber-600">
                                  {batch.batchNumber}
                                </div>
                              )}
                              {settings.showFloralType && batch.floralType && (
                                <div className="floral-type text-xs text-green-600">
                                  {batch.floralType}
                                </div>
                              )}
                              {settings.showHarvestDate && (
                                <div className="text-xs text-gray-500">
                                  {new Date(batch.harvestDate).toLocaleDateString()}
                                </div>
                              )}
                              {settings.showVerifyUrl && (
                                <div className="verify-url text-xs text-gray-400 truncate max-w-full">
                                  veritrace.io/verify
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    {qrCodes.size} labels ready for printing
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
