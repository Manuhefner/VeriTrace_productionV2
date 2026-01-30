import { notifyOwner } from "./_core/notification";
import { getExpiringDocuments, getExpiredDocuments, getDocumentExpiryStats, getDb } from "./db";
import { 
  sendCriticalExpiryNotification, 
  sendWarningExpiryNotification, 
  sendNoticeExpiryNotification,
  sendExpiredDocumentsNotification,
  sendExpiryDailySummary 
} from "./documentExpiryNotifications";

export interface JobResult {
  jobName: string;
  status: "success" | "failed" | "skipped";
  executedAt: Date;
  duration: number;
  details: string;
  notificationsSent: number;
}

export interface JobSchedule {
  name: string;
  description: string;
  cronExpression: string;
  lastRun?: Date;
  nextRun?: Date;
  enabled: boolean;
}

// In-memory job history (in production, this would be stored in database)
const jobHistory: JobResult[] = [];
const MAX_HISTORY = 100;

/**
 * Add a job result to history
 */
function addToHistory(result: JobResult) {
  jobHistory.unshift(result);
  if (jobHistory.length > MAX_HISTORY) {
    jobHistory.pop();
  }
}

/**
 * Get job execution history
 */
export function getJobHistory(limit: number = 50): JobResult[] {
  return jobHistory.slice(0, limit);
}

/**
 * Daily expiry check job - runs every morning at 8 AM
 * Sends notifications for documents expiring within different time windows
 */
export async function runDailyExpiryCheck(): Promise<JobResult> {
  const startTime = Date.now();
  const jobName = "daily-expiry-check";
  
  try {
    let notificationsSent = 0;
    const results: string[] = [];
    
    // Send critical alerts (7 days)
    const criticalResult = await sendCriticalExpiryNotification();
    if (criticalResult.sent) {
      notificationsSent++;
      results.push(`Critical: ${criticalResult.documentCount} docs`);
    }
    
    // Send warning alerts (14 days)
    const warningResult = await sendWarningExpiryNotification();
    if (warningResult.sent) {
      notificationsSent++;
      results.push(`Warning: ${warningResult.documentCount} docs`);
    }
    
    // Send notice alerts (30 days)
    const noticeResult = await sendNoticeExpiryNotification();
    if (noticeResult.sent) {
      notificationsSent++;
      results.push(`Notice: ${noticeResult.documentCount} docs`);
    }
    
    // Send expired alerts
    const expiredResult = await sendExpiredDocumentsNotification();
    if (expiredResult.sent) {
      notificationsSent++;
      results.push(`Expired: ${expiredResult.documentCount} docs`);
    }
    
    const duration = Date.now() - startTime;
    const result: JobResult = {
      jobName,
      status: "success",
      executedAt: new Date(),
      duration,
      details: results.length > 0 ? results.join(", ") : "No notifications needed",
      notificationsSent,
    };
    
    addToHistory(result);
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    const result: JobResult = {
      jobName,
      status: "failed",
      executedAt: new Date(),
      duration,
      details: error instanceof Error ? error.message : "Unknown error",
      notificationsSent: 0,
    };
    
    addToHistory(result);
    return result;
  }
}

/**
 * Weekly summary job - runs every Monday at 9 AM
 * Sends a comprehensive summary of all document statuses
 */
export async function runWeeklySummary(): Promise<JobResult> {
  const startTime = Date.now();
  const jobName = "weekly-summary";
  
  try {
    const stats = await getDocumentExpiryStats();
    const expiring = await getExpiringDocuments(30);
    const expired = await getExpiredDocuments();
    
    const title = "📊 Weekly Document Compliance Summary";
    const content = `
**VeriTrace Weekly Compliance Report**

Here's your weekly summary of cross-border document status:

**Document Statistics:**
• Expired Documents: ${stats.expired}
• Expiring This Week (7 days): ${stats.expiringSoon}
• Expiring This Month (30 days): ${stats.expiringThisMonth}
• Valid Documents: ${stats.valid}

**Action Required:**
${stats.expired > 0 ? `⚠️ ${stats.expired} document(s) have expired and need immediate renewal.` : "✅ No expired documents."}
${stats.expiringSoon > 0 ? `⏰ ${stats.expiringSoon} document(s) expiring within 7 days.` : ""}

**Recommendations:**
${expired.length > 0 ? "1. Prioritize renewal of expired documents to avoid shipment delays." : ""}
${expiring.length > 0 ? "2. Schedule renewals for documents expiring this month." : ""}
3. Review compliance status in your VeriTrace dashboard.

---
This is an automated weekly summary from VeriTrace.
    `.trim();
    
    const sent = await notifyOwner({ title, content });
    
    const duration = Date.now() - startTime;
    const result: JobResult = {
      jobName,
      status: "success",
      executedAt: new Date(),
      duration,
      details: `Summary sent: ${stats.expired} expired, ${stats.expiringSoon} expiring soon, ${stats.valid} valid`,
      notificationsSent: sent ? 1 : 0,
    };
    
    addToHistory(result);
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    const result: JobResult = {
      jobName,
      status: "failed",
      executedAt: new Date(),
      duration,
      details: error instanceof Error ? error.message : "Unknown error",
      notificationsSent: 0,
    };
    
    addToHistory(result);
    return result;
  }
}

/**
 * Get all available job schedules
 */
export function getJobSchedules(): JobSchedule[] {
  return [
    {
      name: "daily-expiry-check",
      description: "Checks for expiring documents and sends notifications at 8 AM daily",
      cronExpression: "0 8 * * *",
      enabled: true,
    },
    {
      name: "weekly-summary",
      description: "Sends comprehensive compliance summary every Monday at 9 AM",
      cronExpression: "0 9 * * 1",
      enabled: true,
    },
  ];
}

/**
 * Run a specific job by name
 */
export async function runJob(jobName: string): Promise<JobResult> {
  switch (jobName) {
    case "daily-expiry-check":
      return await runDailyExpiryCheck();
    case "weekly-summary":
      return await runWeeklySummary();
    default:
      return {
        jobName,
        status: "failed",
        executedAt: new Date(),
        duration: 0,
        details: `Unknown job: ${jobName}`,
        notificationsSent: 0,
      };
  }
}

/**
 * Get job statistics
 */
export function getJobStats() {
  const totalRuns = jobHistory.length;
  const successfulRuns = jobHistory.filter(j => j.status === "success").length;
  const failedRuns = jobHistory.filter(j => j.status === "failed").length;
  const totalNotifications = jobHistory.reduce((sum, j) => sum + j.notificationsSent, 0);
  
  const lastDailyCheck = jobHistory.find(j => j.jobName === "daily-expiry-check");
  const lastWeeklySummary = jobHistory.find(j => j.jobName === "weekly-summary");
  
  return {
    totalRuns,
    successfulRuns,
    failedRuns,
    successRate: totalRuns > 0 ? Math.round((successfulRuns / totalRuns) * 100) : 0,
    totalNotifications,
    lastDailyCheck: lastDailyCheck?.executedAt || null,
    lastWeeklySummary: lastWeeklySummary?.executedAt || null,
  };
}
