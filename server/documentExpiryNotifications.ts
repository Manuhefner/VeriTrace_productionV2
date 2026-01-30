import { notifyOwner } from "./_core/notification";
import { getExpiringDocuments, getExpiredDocuments, getDocumentExpiryStats } from "./db";

export interface ExpiryNotificationResult {
  sent: boolean;
  documentCount: number;
  urgencyLevel: "critical" | "warning" | "notice";
  message: string;
}

/**
 * Get documents expiring within a specific day range
 */
export async function getDocumentsExpiringInDays(minDays: number, maxDays: number) {
  const allExpiring = await getExpiringDocuments(maxDays);
  const now = new Date();
  
  return allExpiring.filter(doc => {
    if (!doc.expiryDate) return false;
    const expiryDate = new Date(doc.expiryDate);
    const diffTime = expiryDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= minDays && diffDays <= maxDays;
  });
}

/**
 * Format document type for display
 */
function formatDocumentType(type: string): string {
  return type.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Format date for display
 */
function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Send notification for documents expiring within 7 days (critical)
 */
export async function sendCriticalExpiryNotification(): Promise<ExpiryNotificationResult> {
  const docs = await getDocumentsExpiringInDays(0, 7);
  
  if (docs.length === 0) {
    return {
      sent: false,
      documentCount: 0,
      urgencyLevel: "critical",
      message: "No documents expiring within 7 days",
    };
  }

  const docList = docs.slice(0, 10).map(doc => 
    `• ${formatDocumentType(doc.documentType)} (${doc.documentNumber}) - Expires: ${doc.expiryDate ? formatDate(doc.expiryDate) : 'Unknown'}`
  ).join("\n");

  const moreText = docs.length > 10 ? `\n\n...and ${docs.length - 10} more documents` : "";

  const title = `🚨 URGENT: ${docs.length} Document(s) Expiring Within 7 Days`;
  const content = `The following cross-border compliance documents require immediate attention:\n\n${docList}${moreText}\n\nPlease renew these documents immediately to avoid shipment delays and compliance issues.\n\nView all expiring documents in your VeriTrace dashboard.`;

  const sent = await notifyOwner({ title, content });

  return {
    sent,
    documentCount: docs.length,
    urgencyLevel: "critical",
    message: sent ? `Sent critical alert for ${docs.length} documents` : "Failed to send notification",
  };
}

/**
 * Send notification for documents expiring within 14 days (warning)
 */
export async function sendWarningExpiryNotification(): Promise<ExpiryNotificationResult> {
  const docs = await getDocumentsExpiringInDays(8, 14);
  
  if (docs.length === 0) {
    return {
      sent: false,
      documentCount: 0,
      urgencyLevel: "warning",
      message: "No documents expiring within 8-14 days",
    };
  }

  const docList = docs.slice(0, 10).map(doc => 
    `• ${formatDocumentType(doc.documentType)} (${doc.documentNumber}) - Expires: ${doc.expiryDate ? formatDate(doc.expiryDate) : 'Unknown'}`
  ).join("\n");

  const moreText = docs.length > 10 ? `\n\n...and ${docs.length - 10} more documents` : "";

  const title = `⚠️ Warning: ${docs.length} Document(s) Expiring Within 2 Weeks`;
  const content = `The following cross-border compliance documents will expire soon:\n\n${docList}${moreText}\n\nPlease plan to renew these documents to maintain compliance.\n\nView all expiring documents in your VeriTrace dashboard.`;

  const sent = await notifyOwner({ title, content });

  return {
    sent,
    documentCount: docs.length,
    urgencyLevel: "warning",
    message: sent ? `Sent warning alert for ${docs.length} documents` : "Failed to send notification",
  };
}

/**
 * Send notification for documents expiring within 30 days (notice)
 */
export async function sendNoticeExpiryNotification(): Promise<ExpiryNotificationResult> {
  const docs = await getDocumentsExpiringInDays(15, 30);
  
  if (docs.length === 0) {
    return {
      sent: false,
      documentCount: 0,
      urgencyLevel: "notice",
      message: "No documents expiring within 15-30 days",
    };
  }

  const docList = docs.slice(0, 10).map(doc => 
    `• ${formatDocumentType(doc.documentType)} (${doc.documentNumber}) - Expires: ${doc.expiryDate ? formatDate(doc.expiryDate) : 'Unknown'}`
  ).join("\n");

  const moreText = docs.length > 10 ? `\n\n...and ${docs.length - 10} more documents` : "";

  const title = `📋 Notice: ${docs.length} Document(s) Expiring Within 30 Days`;
  const content = `The following cross-border compliance documents will expire within the next month:\n\n${docList}${moreText}\n\nConsider scheduling renewals to avoid last-minute rush.\n\nView all expiring documents in your VeriTrace dashboard.`;

  const sent = await notifyOwner({ title, content });

  return {
    sent,
    documentCount: docs.length,
    urgencyLevel: "notice",
    message: sent ? `Sent notice alert for ${docs.length} documents` : "Failed to send notification",
  };
}

/**
 * Send notification for already expired documents
 */
export async function sendExpiredDocumentsNotification(): Promise<ExpiryNotificationResult> {
  const docs = await getExpiredDocuments();
  
  if (docs.length === 0) {
    return {
      sent: false,
      documentCount: 0,
      urgencyLevel: "critical",
      message: "No expired documents",
    };
  }

  const docList = docs.slice(0, 10).map(doc => 
    `• ${formatDocumentType(doc.documentType)} (${doc.documentNumber}) - Expired: ${doc.expiryDate ? formatDate(doc.expiryDate) : 'Unknown'}`
  ).join("\n");

  const moreText = docs.length > 10 ? `\n\n...and ${docs.length - 10} more documents` : "";

  const title = `🛑 ACTION REQUIRED: ${docs.length} Expired Document(s)`;
  const content = `The following cross-border compliance documents have EXPIRED and require immediate renewal:\n\n${docList}${moreText}\n\nShipments using these documents may be blocked at customs. Please renew immediately.\n\nView all expired documents in your VeriTrace dashboard.`;

  const sent = await notifyOwner({ title, content });

  return {
    sent,
    documentCount: docs.length,
    urgencyLevel: "critical",
    message: sent ? `Sent expired alert for ${docs.length} documents` : "Failed to send notification",
  };
}

/**
 * Send a comprehensive expiry summary notification
 */
export async function sendExpiryDailySummary(): Promise<{
  sent: boolean;
  stats: { expired: number; expiringSoon: number; expiringThisMonth: number; valid: number };
  message: string;
}> {
  const stats = await getDocumentExpiryStats();
  
  const totalAlerts = stats.expired + stats.expiringSoon + stats.expiringThisMonth;
  
  if (totalAlerts === 0) {
    return {
      sent: false,
      stats,
      message: "No expiring documents to report",
    };
  }

  const title = `📊 VeriTrace Daily Document Expiry Summary`;
  const content = `**Document Expiry Status Report**

🛑 **Expired:** ${stats.expired} document(s)
🚨 **Expiring within 7 days:** ${stats.expiringSoon} document(s)
⚠️ **Expiring within 30 days:** ${stats.expiringThisMonth} document(s)
✅ **Valid:** ${stats.valid} document(s)

${stats.expired > 0 ? "⚠️ You have expired documents that require immediate attention!\n" : ""}
${stats.expiringSoon > 0 ? "⏰ Documents expiring soon need to be renewed.\n" : ""}

View your complete document status in the VeriTrace Cross-Border Documentation dashboard.`;

  const sent = await notifyOwner({ title, content });

  return {
    sent,
    stats,
    message: sent ? "Daily summary sent successfully" : "Failed to send daily summary",
  };
}

/**
 * Run all expiry checks and send appropriate notifications
 */
export async function runExpiryNotificationCheck(): Promise<{
  results: ExpiryNotificationResult[];
  summary: string;
}> {
  const results: ExpiryNotificationResult[] = [];

  // Check expired documents first
  const expiredResult = await sendExpiredDocumentsNotification();
  if (expiredResult.documentCount > 0) {
    results.push(expiredResult);
  }

  // Check critical (7 days)
  const criticalResult = await sendCriticalExpiryNotification();
  if (criticalResult.documentCount > 0) {
    results.push(criticalResult);
  }

  // Check warning (14 days)
  const warningResult = await sendWarningExpiryNotification();
  if (warningResult.documentCount > 0) {
    results.push(warningResult);
  }

  // Check notice (30 days)
  const noticeResult = await sendNoticeExpiryNotification();
  if (noticeResult.documentCount > 0) {
    results.push(noticeResult);
  }

  const totalDocs = results.reduce((sum, r) => sum + r.documentCount, 0);
  const sentCount = results.filter(r => r.sent).length;

  return {
    results,
    summary: `Processed ${totalDocs} documents, sent ${sentCount} notifications`,
  };
}
