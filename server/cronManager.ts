/**
 * Cron Job Manager for VeriTrace
 * Handles automated scheduling of notification jobs using node-cron
 */

import cron, { ScheduledTask } from "node-cron";
import { runDailyExpiryCheck, runWeeklySummary, getJobHistory, type JobResult } from "./scheduledJobs";

export interface CronJobConfig {
  id: string;
  name: string;
  description: string;
  cronExpression: string;
  enabled: boolean;
  lastRun?: Date;
  nextRun?: Date;
  status: "running" | "stopped" | "error";
}

interface ActiveJob {
  config: CronJobConfig;
  task: ScheduledTask | null;
}

// Store active cron jobs
const activeJobs: Map<string, ActiveJob> = new Map();

// Job definitions
const jobDefinitions: CronJobConfig[] = [
  {
    id: "daily-expiry-check",
    name: "Daily Document Expiry Check",
    description: "Checks for expiring documents and sends notifications at 8 AM daily",
    cronExpression: "0 8 * * *", // Every day at 8:00 AM
    enabled: true,
    status: "stopped",
  },
  {
    id: "weekly-summary",
    name: "Weekly Compliance Summary",
    description: "Sends comprehensive compliance summary every Monday at 9 AM",
    cronExpression: "0 9 * * 1", // Every Monday at 9:00 AM
    enabled: true,
    status: "stopped",
  },
  {
    id: "critical-expiry-alert",
    name: "Critical Expiry Alert (7 days)",
    description: "Urgent alerts for documents expiring within 7 days, runs at 7 AM",
    cronExpression: "0 7 * * *", // Every day at 7:00 AM
    enabled: true,
    status: "stopped",
  },
];

/**
 * Get the next scheduled run time for a cron expression
 */
function getNextRunTime(cronExpression: string): Date | undefined {
  try {
    // Simple calculation for next run time based on cron expression
    const now = new Date();
    const parts = cronExpression.split(" ");
    if (parts.length !== 5) return undefined;

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
    
    // Calculate next run for simple daily/weekly patterns
    const nextRun = new Date(now);
    
    if (hour !== "*") {
      nextRun.setHours(parseInt(hour), parseInt(minute) || 0, 0, 0);
    }
    
    // If the time has passed today, move to tomorrow
    if (nextRun <= now) {
      nextRun.setDate(nextRun.getDate() + 1);
    }
    
    // Handle weekly jobs (day of week)
    if (dayOfWeek !== "*") {
      const targetDay = parseInt(dayOfWeek);
      const currentDay = nextRun.getDay();
      const daysUntilTarget = (targetDay - currentDay + 7) % 7;
      if (daysUntilTarget > 0 || nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + (daysUntilTarget || 7));
      }
    }
    
    return nextRun;
  } catch {
    return undefined;
  }
}

/**
 * Execute job handler based on job ID
 */
async function executeJob(jobId: string): Promise<JobResult | null> {
  console.log(`[CronManager] Executing job: ${jobId}`);
  
  try {
    let result: JobResult;
    
    switch (jobId) {
      case "daily-expiry-check":
        result = await runDailyExpiryCheck();
        break;
      case "weekly-summary":
        result = await runWeeklySummary();
        break;
      case "critical-expiry-alert":
        result = await runDailyExpiryCheck(); // Uses same logic with critical focus
        break;
      default:
        console.warn(`[CronManager] Unknown job ID: ${jobId}`);
        return null;
    }
    
    // Update job config with last run time
    const job = activeJobs.get(jobId);
    if (job) {
      job.config.lastRun = new Date();
      job.config.nextRun = getNextRunTime(job.config.cronExpression);
    }
    
    console.log(`[CronManager] Job ${jobId} completed with status: ${result.status}`);
    return result;
  } catch (error) {
    console.error(`[CronManager] Job ${jobId} failed:`, error);
    return null;
  }
}

/**
 * Start a specific cron job
 */
export function startJob(jobId: string): boolean {
  const job = activeJobs.get(jobId);
  if (!job) {
    console.warn(`[CronManager] Job not found: ${jobId}`);
    return false;
  }
  
  if (job.task) {
    job.task.stop();
  }
  
  try {
    job.task = cron.schedule(job.config.cronExpression, async () => {
      await executeJob(jobId);
    });
    
    job.config.enabled = true;
    job.config.status = "running";
    job.config.nextRun = getNextRunTime(job.config.cronExpression);
    
    console.log(`[CronManager] Started job: ${jobId}`);
    return true;
  } catch (error) {
    console.error(`[CronManager] Failed to start job ${jobId}:`, error);
    job.config.status = "error";
    return false;
  }
}

/**
 * Stop a specific cron job
 */
export function stopJob(jobId: string): boolean {
  const job = activeJobs.get(jobId);
  if (!job) {
    console.warn(`[CronManager] Job not found: ${jobId}`);
    return false;
  }
  
  if (job.task) {
    job.task.stop();
    job.task = null;
  }
  
  job.config.enabled = false;
  job.config.status = "stopped";
  job.config.nextRun = undefined;
  
  console.log(`[CronManager] Stopped job: ${jobId}`);
  return true;
}

/**
 * Toggle job enabled state
 */
export function toggleJob(jobId: string, enabled: boolean): CronJobConfig | null {
  if (enabled) {
    startJob(jobId);
  } else {
    stopJob(jobId);
  }
  
  const job = activeJobs.get(jobId);
  return job?.config || null;
}

/**
 * Get all cron job configurations
 */
export function getAllJobs(): CronJobConfig[] {
  return Array.from(activeJobs.values()).map(job => ({
    ...job.config,
    nextRun: job.config.enabled ? getNextRunTime(job.config.cronExpression) : undefined,
  }));
}

/**
 * Get a specific job configuration
 */
export function getJob(jobId: string): CronJobConfig | null {
  const job = activeJobs.get(jobId);
  return job?.config || null;
}

/**
 * Manually trigger a job execution
 */
export async function triggerJob(jobId: string): Promise<JobResult | null> {
  const job = activeJobs.get(jobId);
  if (!job) {
    console.warn(`[CronManager] Job not found: ${jobId}`);
    return null;
  }
  
  return executeJob(jobId);
}

/**
 * Update job cron expression
 */
export function updateJobSchedule(jobId: string, cronExpression: string): CronJobConfig | null {
  const job = activeJobs.get(jobId);
  if (!job) {
    return null;
  }
  
  // Validate cron expression
  if (!cron.validate(cronExpression)) {
    console.error(`[CronManager] Invalid cron expression: ${cronExpression}`);
    return null;
  }
  
  const wasEnabled = job.config.enabled;
  
  // Stop current job if running
  if (job.task) {
    job.task.stop();
    job.task = null;
  }
  
  // Update expression
  job.config.cronExpression = cronExpression;
  job.config.nextRun = getNextRunTime(cronExpression);
  
  // Restart if was enabled
  if (wasEnabled) {
    startJob(jobId);
  }
  
  return job.config;
}

/**
 * Initialize the cron manager with all job definitions
 */
export function initializeCronManager(): void {
  console.log("[CronManager] Initializing cron job manager...");
  
  // Register all job definitions
  for (const jobDef of jobDefinitions) {
    activeJobs.set(jobDef.id, {
      config: { ...jobDef },
      task: null,
    });
  }
  
  // Start enabled jobs
  for (const [jobId, job] of Array.from(activeJobs.entries())) {
    if (job.config.enabled) {
      startJob(jobId);
    }
  }
  
  console.log(`[CronManager] Initialized ${activeJobs.size} cron jobs`);
}

/**
 * Shutdown all cron jobs
 */
export function shutdownCronManager(): void {
  console.log("[CronManager] Shutting down cron job manager...");
  
  for (const [jobId, job] of Array.from(activeJobs.entries())) {
    if (job.task) {
      job.task.stop();
      job.task = null;
    }
    job.config.status = "stopped";
  }
  
  console.log("[CronManager] All cron jobs stopped");
}

/**
 * Get cron manager status summary
 */
export function getCronManagerStatus(): {
  totalJobs: number;
  runningJobs: number;
  stoppedJobs: number;
  jobs: CronJobConfig[];
} {
  const jobs = getAllJobs();
  return {
    totalJobs: jobs.length,
    runningJobs: jobs.filter(j => j.status === "running").length,
    stoppedJobs: jobs.filter(j => j.status === "stopped").length,
    jobs,
  };
}

// Export job history from scheduledJobs
export { getJobHistory };
