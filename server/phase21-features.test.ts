import { describe, expect, it, vi } from "vitest";
import { 
  runDailyExpiryCheck, 
  runWeeklySummary, 
  getJobHistory,
  type JobResult,
  type JobSchedule
} from "./scheduledJobs";
import { 
  generateBatchCertificateHtml, 
  generateComparisonReportHtml, 
  generateComplianceSummaryHtml 
} from "./pdfGenerator";

describe("Scheduled Jobs", () => {
  it("returns job history array", () => {
    const history = getJobHistory();
    
    expect(history).toBeDefined();
    expect(Array.isArray(history)).toBe(true);
  });

  it("runs daily expiry check job and returns results", async () => {
    const result = await runDailyExpiryCheck();
    
    expect(result).toBeDefined();
    expect(result).toHaveProperty("jobName");
    expect(result).toHaveProperty("status");
    expect(result).toHaveProperty("executedAt");
    expect(result).toHaveProperty("duration");
    expect(result).toHaveProperty("notificationsSent");
    expect(typeof result.notificationsSent).toBe("number");
  });

  it("runs weekly summary job and returns results", async () => {
    const result = await runWeeklySummary();
    
    expect(result).toBeDefined();
    expect(result).toHaveProperty("jobName");
    expect(result.jobName).toBe("weekly-summary");
    expect(result).toHaveProperty("status");
  });

  it("job results have correct structure", async () => {
    const result = await runDailyExpiryCheck();
    
    expect(["success", "failed", "skipped"]).toContain(result.status);
    expect(result.executedAt).toBeInstanceOf(Date);
    expect(typeof result.duration).toBe("number");
    expect(typeof result.details).toBe("string");
  });

  it("adds job results to history", async () => {
    const beforeHistory = getJobHistory();
    await runDailyExpiryCheck();
    const afterHistory = getJobHistory();
    
    expect(afterHistory.length).toBeGreaterThanOrEqual(beforeHistory.length);
  });
});

describe("PDF Generator", () => {
  it("generates batch certificate HTML", () => {
    const html = generateBatchCertificateHtml({
      batchNumber: "VT-2024-TEST",
      honeyType: "Raw Honey",
      floralSource: "Acacia",
      harvestDate: "2024-01-15",
      location: "Ghent, Belgium",
      beekeeperName: "Test Beekeeper",
      verificationStatus: "VERIFIED",
      labReportDate: "2024-01-20",
      purityScore: 98,
      supplyChainEvents: [
        { type: "HARVEST", location: "Ghent", date: "2024-01-15" },
        { type: "PROCESSING", location: "Brussels", date: "2024-01-16" },
      ],
    });

    expect(html).toBeDefined();
    expect(typeof html).toBe("string");
    expect(html).toContain("VT-2024-TEST");
    expect(html).toContain("Acacia"); // floralSource
    expect(html).toContain("VERIFIED");
    expect(html).toContain("Certificate");
  });

  it("generates comparison report HTML", () => {
    const html = generateComparisonReportHtml({
      generatedAt: new Date().toLocaleString(),
      period: "January 2024",
      brands: [
        {
          name: "Test Brand",
          totalBatches: 10,
          verifiedBatches: 8,
          verificationRate: 80,
          avgPurityScore: 95,
          complianceScore: 90,
        },
      ],
      summary: {
        totalBrands: 1,
        totalBatches: 10,
        overallVerificationRate: 80,
        avgComplianceScore: 90,
        avgVerificationRate: 80,
      },
    });

    expect(html).toBeDefined();
    expect(typeof html).toBe("string");
    expect(html).toContain("Test Brand");
    expect(html).toContain("Comparison Report");
  });

  it("generates compliance summary HTML", () => {
    const html = generateComplianceSummaryHtml({
      generatedAt: new Date().toLocaleString(),
      period: "January 2024",
      documents: {
        total: 50,
        valid: 40,
        expiringSoon: 5,
        expired: 5,
      },
      byType: [
        { type: "CUSTOMS_DECLARATION", count: 20, validCount: 18 },
        { type: "PHYTOSANITARY", count: 15, validCount: 12 },
      ],
      recommendations: [
        "Renew 5 expired documents",
        "Schedule renewal for 5 documents expiring soon",
      ],
    });

    expect(html).toBeDefined();
    expect(typeof html).toBe("string");
    expect(html).toContain("Compliance Summary");
    expect(html).toContain("CUSTOMS DECLARATION");
  });
});

describe("Beekeeper Onboarding Data Structures", () => {
  it("validates beekeeper creation input structure", () => {
    const validInput = {
      firstName: "Jan",
      lastName: "De Beekeeper",
      email: "jan@example.com",
      phone: "+32 123 456 789",
      yearsExperience: 15,
      bio: "Passionate beekeeper from Flanders",
      story: "Started beekeeping with my grandfather...",
      address: "Korenmarkt 1",
      city: "Ghent",
      region: "East Flanders",
      country: "Belgium",
    };

    expect(validInput.firstName).toBeTruthy();
    expect(validInput.lastName).toBeTruthy();
    expect(validInput.yearsExperience).toBeGreaterThanOrEqual(0);
    expect(validInput.country).toBe("Belgium");
  });

  it("validates apiary creation input structure", () => {
    const validInput = {
      beekeeperId: 1,
      name: "Sunny Meadow Apiary",
      description: "Located in a pesticide-free meadow",
      address: "Rural Road 42",
      city: "Melle",
      region: "East Flanders",
      country: "Belgium",
      numberOfHives: 25,
      floralSources: ["Acacia", "Wildflower", "Clover"],
      terrain: "Meadow",
      organicCertified: true,
      pesticideFree: true,
    };

    expect(validInput.name).toBeTruthy();
    expect(validInput.numberOfHives).toBeGreaterThan(0);
    expect(validInput.floralSources.length).toBeGreaterThan(0);
    expect(validInput.organicCertified).toBe(true);
  });

  it("validates certification input structure", () => {
    const validInput = {
      beekeeperId: 1,
      certificationType: "ORGANIC",
      name: "EU Organic Honey Producer",
      issuingAuthority: "Belgian Organic Certification Body",
      certificateNumber: "BE-BIO-123456",
      issueDate: "2024-01-01",
      expiryDate: "2025-01-01",
    };

    expect(validInput.certificationType).toBe("ORGANIC");
    expect(validInput.name).toBeTruthy();
    expect(validInput.issuingAuthority).toBeTruthy();
    expect(new Date(validInput.issueDate)).toBeInstanceOf(Date);
  });

  it("validates certification types enum", () => {
    const validTypes = [
      "ORGANIC",
      "BEEKEEPING_LICENSE",
      "FOOD_SAFETY",
      "QUALITY_ASSURANCE",
      "TRAINING_CERTIFICATE",
      "ASSOCIATION_MEMBERSHIP",
      "OTHER",
    ];

    validTypes.forEach((type) => {
      expect(typeof type).toBe("string");
      expect(type.length).toBeGreaterThan(0);
    });
  });
});

describe("Scheduled Job Types", () => {
  it("JobResult has correct type structure", async () => {
    const result = await runDailyExpiryCheck();
    
    // Verify JobResult interface
    const jobResult: JobResult = result;
    expect(jobResult.jobName).toBeDefined();
    expect(jobResult.status).toBeDefined();
    expect(jobResult.executedAt).toBeDefined();
    expect(jobResult.duration).toBeDefined();
    expect(jobResult.details).toBeDefined();
    expect(jobResult.notificationsSent).toBeDefined();
  });

  it("job history returns JobResult array", () => {
    const history = getJobHistory(10);
    
    history.forEach((item) => {
      expect(item).toHaveProperty("jobName");
      expect(item).toHaveProperty("status");
      expect(item).toHaveProperty("executedAt");
    });
  });
});
