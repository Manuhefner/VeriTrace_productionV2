/**
 * PDF Generation Service for VeriTrace
 * Generates batch certificates, comparison reports, and compliance summaries
 */

export interface BatchCertificateData {
  batchNumber: string;
  honeyType: string;
  floralSource: string;
  harvestDate: string;
  location: string;
  beekeeperName: string;
  verificationStatus: "VERIFIED" | "FLAGGED" | "PENDING";
  purityScore?: number;
  labReportDate?: string;
  supplyChainEvents: Array<{
    type: string;
    location: string;
    date: string;
  }>;
  qrCodeUrl?: string;
}

export interface ComparisonReportData {
  generatedAt: string;
  brands: Array<{
    name: string;
    totalBatches: number;
    verifiedBatches: number;
    verificationRate: number;
    complianceScore: number;
    avgPurityScore: number;
  }>;
  summary: {
    totalBrands: number;
    avgVerificationRate: number;
    avgComplianceScore: number;
  };
}

export interface ComplianceSummaryData {
  generatedAt: string;
  period: string;
  documents: {
    total: number;
    valid: number;
    expiringSoon: number;
    expired: number;
  };
  byType: Array<{
    type: string;
    count: number;
    validCount: number;
  }>;
  recommendations: string[];
}

/**
 * Generate HTML for batch certificate
 */
export function generateBatchCertificateHtml(data: BatchCertificateData): string {
  const statusColor = data.verificationStatus === "VERIFIED" ? "#22c55e" : 
                      data.verificationStatus === "FLAGGED" ? "#ef4444" : "#f59e0b";
  const statusText = data.verificationStatus === "VERIFIED" ? "✓ VERIFIED" :
                     data.verificationStatus === "FLAGGED" ? "⚠ FLAGGED" : "⏳ PENDING";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>VeriTrace Certificate - ${data.batchNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #fefce8; padding: 40px; }
    .certificate { max-width: 800px; margin: 0 auto; background: white; border: 3px solid #f59e0b; border-radius: 16px; padding: 40px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
    .header { text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 32px; font-weight: bold; color: #f59e0b; margin-bottom: 10px; }
    .title { font-size: 24px; color: #1a1a1a; margin-bottom: 5px; }
    .subtitle { color: #666; font-size: 14px; }
    .status-badge { display: inline-block; padding: 8px 24px; background: ${statusColor}; color: white; border-radius: 20px; font-weight: bold; font-size: 18px; margin: 20px 0; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 14px; color: #f59e0b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; font-weight: 600; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
    .info-item { background: #fefce8; padding: 15px; border-radius: 8px; }
    .info-label { font-size: 12px; color: #666; margin-bottom: 4px; }
    .info-value { font-size: 16px; color: #1a1a1a; font-weight: 500; }
    .timeline { border-left: 3px solid #f59e0b; padding-left: 20px; margin-left: 10px; }
    .timeline-item { margin-bottom: 15px; position: relative; }
    .timeline-item::before { content: ''; position: absolute; left: -26px; top: 5px; width: 12px; height: 12px; background: #f59e0b; border-radius: 50%; }
    .timeline-type { font-weight: 600; color: #1a1a1a; }
    .timeline-details { font-size: 14px; color: #666; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e5e5; }
    .footer-text { font-size: 12px; color: #999; }
    .qr-section { text-align: center; margin: 20px 0; }
    .batch-number { font-size: 28px; font-weight: bold; color: #1a1a1a; letter-spacing: 2px; }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="header">
      <div class="logo">🍯 VeriTrace</div>
      <div class="title">Certificate of Authenticity</div>
      <div class="subtitle">Blockchain-Verified Honey Traceability</div>
      <div class="status-badge">${statusText}</div>
      <div class="batch-number">${data.batchNumber}</div>
    </div>

    <div class="section">
      <div class="section-title">Honey Details</div>
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">Honey Type</div>
          <div class="info-value">${data.honeyType}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Floral Source</div>
          <div class="info-value">${data.floralSource}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Harvest Date</div>
          <div class="info-value">${data.harvestDate}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Origin Location</div>
          <div class="info-value">${data.location}</div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Producer Information</div>
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">Beekeeper</div>
          <div class="info-value">${data.beekeeperName}</div>
        </div>
        ${data.purityScore ? `
        <div class="info-item">
          <div class="info-label">Purity Score</div>
          <div class="info-value">${data.purityScore}%</div>
        </div>
        ` : ''}
      </div>
    </div>

    ${data.supplyChainEvents.length > 0 ? `
    <div class="section">
      <div class="section-title">Supply Chain Journey</div>
      <div class="timeline">
        ${data.supplyChainEvents.map(event => `
        <div class="timeline-item">
          <div class="timeline-type">${event.type}</div>
          <div class="timeline-details">${event.location} • ${event.date}</div>
        </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <div class="footer">
      <div class="footer-text">
        This certificate was generated by VeriTrace on ${new Date().toLocaleDateString()}<br>
        Verify authenticity at veritrace.io/verify/${data.batchNumber}
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate HTML for comparison report
 */
export function generateComparisonReportHtml(data: ComparisonReportData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>VeriTrace Producer Comparison Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; padding: 40px; }
    .report { max-width: 900px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
    .header { text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 28px; font-weight: bold; color: #f59e0b; margin-bottom: 10px; }
    .title { font-size: 22px; color: #1a1a1a; margin-bottom: 5px; }
    .date { color: #666; font-size: 14px; }
    .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
    .summary-card { background: linear-gradient(135deg, #fef3c7, #fde68a); padding: 20px; border-radius: 12px; text-align: center; }
    .summary-value { font-size: 32px; font-weight: bold; color: #1a1a1a; }
    .summary-label { font-size: 14px; color: #666; margin-top: 5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #f59e0b; color: white; padding: 12px; text-align: left; font-weight: 600; }
    td { padding: 12px; border-bottom: 1px solid #e5e5e5; }
    tr:hover { background: #fefce8; }
    .score-bar { height: 8px; background: #e5e5e5; border-radius: 4px; overflow: hidden; }
    .score-fill { height: 100%; background: linear-gradient(90deg, #f59e0b, #22c55e); border-radius: 4px; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #999; }
  </style>
</head>
<body>
  <div class="report">
    <div class="header">
      <div class="logo">🍯 VeriTrace</div>
      <div class="title">Producer Comparison Report</div>
      <div class="date">Generated: ${data.generatedAt}</div>
    </div>

    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-value">${data.summary.totalBrands}</div>
        <div class="summary-label">Total Brands</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">${data.summary.avgVerificationRate.toFixed(1)}%</div>
        <div class="summary-label">Avg Verification Rate</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">${data.summary.avgComplianceScore.toFixed(1)}</div>
        <div class="summary-label">Avg Compliance Score</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Brand</th>
          <th>Total Batches</th>
          <th>Verified</th>
          <th>Verification Rate</th>
          <th>Compliance Score</th>
        </tr>
      </thead>
      <tbody>
        ${data.brands.map(brand => `
        <tr>
          <td><strong>${brand.name}</strong></td>
          <td>${brand.totalBatches}</td>
          <td>${brand.verifiedBatches}</td>
          <td>
            <div>${brand.verificationRate.toFixed(1)}%</div>
            <div class="score-bar"><div class="score-fill" style="width: ${brand.verificationRate}%"></div></div>
          </td>
          <td>
            <div>${brand.complianceScore.toFixed(1)}/100</div>
            <div class="score-bar"><div class="score-fill" style="width: ${brand.complianceScore}%"></div></div>
          </td>
        </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="footer">
      VeriTrace Producer Comparison Report • Confidential
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate HTML for compliance summary
 */
export function generateComplianceSummaryHtml(data: ComplianceSummaryData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>VeriTrace Compliance Summary</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; padding: 40px; }
    .report { max-width: 900px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
    .header { text-align: center; border-bottom: 2px solid #166534; padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 28px; font-weight: bold; color: #166534; margin-bottom: 10px; }
    .title { font-size: 22px; color: #1a1a1a; margin-bottom: 5px; }
    .period { color: #666; font-size: 14px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; }
    .stat-card { padding: 20px; border-radius: 12px; text-align: center; }
    .stat-card.total { background: #f3f4f6; }
    .stat-card.valid { background: #dcfce7; }
    .stat-card.expiring { background: #fef3c7; }
    .stat-card.expired { background: #fee2e2; }
    .stat-value { font-size: 28px; font-weight: bold; color: #1a1a1a; }
    .stat-label { font-size: 12px; color: #666; margin-top: 5px; text-transform: uppercase; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 16px; font-weight: 600; color: #166534; margin-bottom: 15px; border-bottom: 2px solid #166534; padding-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #166534; color: white; padding: 12px; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #e5e5e5; }
    .recommendations { background: #fefce8; padding: 20px; border-radius: 12px; border-left: 4px solid #f59e0b; }
    .recommendation-item { margin-bottom: 10px; padding-left: 20px; position: relative; }
    .recommendation-item::before { content: '→'; position: absolute; left: 0; color: #f59e0b; font-weight: bold; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #999; }
  </style>
</head>
<body>
  <div class="report">
    <div class="header">
      <div class="logo">🍯 VeriTrace</div>
      <div class="title">Compliance Summary Report</div>
      <div class="period">${data.period} • Generated: ${data.generatedAt}</div>
    </div>

    <div class="stats-grid">
      <div class="stat-card total">
        <div class="stat-value">${data.documents.total}</div>
        <div class="stat-label">Total Documents</div>
      </div>
      <div class="stat-card valid">
        <div class="stat-value">${data.documents.valid}</div>
        <div class="stat-label">Valid</div>
      </div>
      <div class="stat-card expiring">
        <div class="stat-value">${data.documents.expiringSoon}</div>
        <div class="stat-label">Expiring Soon</div>
      </div>
      <div class="stat-card expired">
        <div class="stat-value">${data.documents.expired}</div>
        <div class="stat-label">Expired</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Documents by Type</div>
      <table>
        <thead>
          <tr>
            <th>Document Type</th>
            <th>Total Count</th>
            <th>Valid Count</th>
            <th>Compliance Rate</th>
          </tr>
        </thead>
        <tbody>
          ${data.byType.map(item => `
          <tr>
            <td>${item.type.replace(/_/g, ' ')}</td>
            <td>${item.count}</td>
            <td>${item.validCount}</td>
            <td>${item.count > 0 ? ((item.validCount / item.count) * 100).toFixed(1) : 0}%</td>
          </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    ${data.recommendations.length > 0 ? `
    <div class="section">
      <div class="section-title">Recommendations</div>
      <div class="recommendations">
        ${data.recommendations.map(rec => `
        <div class="recommendation-item">${rec}</div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <div class="footer">
      VeriTrace Compliance Summary • For Internal Use Only
    </div>
  </div>
</body>
</html>
  `.trim();
}
