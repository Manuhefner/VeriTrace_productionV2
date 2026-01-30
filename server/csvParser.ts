import { z } from "zod";

// CSV document row schema
export const csvDocumentRowSchema = z.object({
  batchNumber: z.string().min(1, "Batch number is required"),
  documentType: z.enum([
    "CUSTOMS_DECLARATION",
    "PHYTOSANITARY_CERTIFICATE",
    "CERTIFICATE_OF_ORIGIN",
    "HEALTH_CERTIFICATE",
    "ORGANIC_CERTIFICATION",
    "IMPORT_PERMIT",
    "EXPORT_LICENSE",
    "CITES_PERMIT",
    "EU_ENTRY_DOCUMENT",
    "QUALITY_CERTIFICATE"
  ]),
  documentNumber: z.string().min(1, "Document number is required"),
  issuingAuthority: z.string().min(1, "Issuing authority is required"),
  issuingCountry: z.string().min(1, "Issuing country is required"),
  issueDate: z.string().min(1, "Issue date is required"),
  expiryDate: z.string().optional(),
  originCountry: z.string().min(1, "Origin country is required"),
  destinationCountry: z.string().min(1, "Destination country is required"),
  portOfEntry: z.string().optional(),
  portOfExit: z.string().optional(),
  complianceStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "EXPIRED"]).optional(),
  verificationNotes: z.string().optional(),
  hsCode: z.string().optional(),
  declaredValue: z.string().optional(),
  currency: z.string().optional(),
  declaredWeight: z.string().optional(),
});

export type CsvDocumentRow = z.infer<typeof csvDocumentRowSchema>;

export interface ParsedCsvResult {
  success: boolean;
  validRows: CsvDocumentRow[];
  errors: {
    row: number;
    field: string;
    message: string;
    rawData: Record<string, string>;
  }[];
  totalRows: number;
  validCount: number;
  errorCount: number;
}

/**
 * Parse CSV content into document rows
 */
export function parseCsvContent(csvContent: string): ParsedCsvResult {
  const lines = csvContent.trim().split("\n");
  
  if (lines.length < 2) {
    return {
      success: false,
      validRows: [],
      errors: [{ row: 0, field: "file", message: "CSV must have a header row and at least one data row", rawData: {} }],
      totalRows: 0,
      validCount: 0,
      errorCount: 1,
    };
  }

  // Parse header row
  const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase().replace(/\s+/g, ""));
  
  // Map common header variations to expected field names
  const headerMap: Record<string, string> = {
    "batchnumber": "batchNumber",
    "batch_number": "batchNumber",
    "batch": "batchNumber",
    "documenttype": "documentType",
    "document_type": "documentType",
    "type": "documentType",
    "documentnumber": "documentNumber",
    "document_number": "documentNumber",
    "docnumber": "documentNumber",
    "issuingauthority": "issuingAuthority",
    "issuing_authority": "issuingAuthority",
    "authority": "issuingAuthority",
    "issuingcountry": "issuingCountry",
    "issuing_country": "issuingCountry",
    "issuedate": "issueDate",
    "issue_date": "issueDate",
    "issued": "issueDate",
    "expirydate": "expiryDate",
    "expiry_date": "expiryDate",
    "expires": "expiryDate",
    "expiration": "expiryDate",
    "origincountry": "originCountry",
    "origin_country": "originCountry",
    "origin": "originCountry",
    "destinationcountry": "destinationCountry",
    "destination_country": "destinationCountry",
    "destination": "destinationCountry",
    "portofentry": "portOfEntry",
    "port_of_entry": "portOfEntry",
    "entry_port": "portOfEntry",
    "portofexit": "portOfExit",
    "port_of_exit": "portOfExit",
    "exit_port": "portOfExit",
    "compliancestatus": "complianceStatus",
    "compliance_status": "complianceStatus",
    "status": "complianceStatus",
    "verificationnotes": "verificationNotes",
    "verification_notes": "verificationNotes",
    "notes": "verificationNotes",
    "hscode": "hsCode",
    "hs_code": "hsCode",
    "declaredvalue": "declaredValue",
    "declared_value": "declaredValue",
    "value": "declaredValue",
    "currency": "currency",
    "declaredweight": "declaredWeight",
    "declared_weight": "declaredWeight",
    "weight": "declaredWeight",
  };

  const normalizedHeaders = headers.map(h => headerMap[h] || h);

  const validRows: CsvDocumentRow[] = [];
  const errors: ParsedCsvResult["errors"][number][] = [];

  // Parse data rows
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue; // Skip empty lines

    const values = parseCSVLine(line);
    const rawData: Record<string, string> = {};
    
    // Build row object from CSV values
    normalizedHeaders.forEach((header, index) => {
      rawData[header] = values[index]?.trim() || "";
    });

    // Validate row against schema
    const result = csvDocumentRowSchema.safeParse(rawData);
    
    if (result.success) {
      validRows.push(result.data);
    } else {
      const zodError = result.error;
      zodError.issues.forEach((issue) => {
        errors.push({
          row: i + 1,
          field: issue.path.join("."),
          message: issue.message,
          rawData,
        });
      });
    }
  }

  return {
    success: errors.length === 0,
    validRows,
    errors,
    totalRows: lines.length - 1,
    validCount: validRows.length,
    errorCount: errors.length,
  };
}

/**
 * Parse a single CSV line, handling quoted values
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i++;
      } else {
        // Toggle quote mode
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  
  result.push(current);
  return result;
}

/**
 * Generate CSV template for bulk upload
 */
export function generateCsvTemplate(): string {
  const headers = [
    "batchNumber",
    "documentType",
    "documentNumber",
    "issuingAuthority",
    "issuingCountry",
    "issueDate",
    "expiryDate",
    "originCountry",
    "destinationCountry",
    "portOfEntry",
    "portOfExit",
    "complianceStatus",
    "verificationNotes",
    "hsCode",
    "declaredValue",
    "currency",
    "declaredWeight",
  ];

  const exampleRow = [
    "VT-2024-001",
    "CERTIFICATE_OF_ORIGIN",
    "BE-2024-123456",
    "FASFC Belgium",
    "Belgium",
    "2024-01-15",
    "2025-01-15",
    "Belgium",
    "Germany",
    "Hamburg",
    "Antwerp",
    "APPROVED",
    "Verified by customs",
    "0409.00",
    "5000",
    "EUR",
    "250",
  ];

  return [
    headers.join(","),
    exampleRow.join(","),
  ].join("\n");
}

/**
 * Get list of valid document types for reference
 */
export function getValidDocumentTypes(): string[] {
  return [
    "CUSTOMS_DECLARATION",
    "PHYTOSANITARY_CERTIFICATE",
    "CERTIFICATE_OF_ORIGIN",
    "HEALTH_CERTIFICATE",
    "ORGANIC_CERTIFICATION",
    "IMPORT_PERMIT",
    "EXPORT_LICENSE",
    "CITES_PERMIT",
    "EU_ENTRY_DOCUMENT",
    "QUALITY_CERTIFICATE",
  ];
}
