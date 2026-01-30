import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-producer",
    email: "producer@veritrace.com",
    name: "Test Producer",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("Supply Chain Events", () => {
  it("should create a supply chain event with location data", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // First create a batch
    const batchResult = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Wildflower",
      location: "Vermont, USA",
      beekeeperId: "BK-001",
      quantity: 500,
    });

    // Get the created batch
    const batch = await caller.batches.getByNumber({ batchNumber: batchResult.batchNumber });
    if (!batch) throw new Error("Batch not found");

    // Create supply chain event - mutation returns success, need to query to get event
    await caller.supplyChain.createEvent({
      batchId: batch.id,
      eventType: "HARVEST",
      eventDate: "2024-01-15",
      location: {
        lat: 44.5588,
        lng: -72.5778,
        address: "Wildflower Meadows, Vermont, USA",
      },
      description: "Initial harvest from wildflower meadows",
      performedBy: "John Beekeeper",
      temperature: 22.5,
      humidity: 65.0,
    });

    // Query to get the created events
    const events = await caller.supplyChain.getByBatch({ batchId: batch.id });
    
    expect(events).toBeDefined();
    expect(events.length).toBeGreaterThan(0);
    expect(events[0].eventType).toBe("HARVEST");
    expect(events[0].location).toMatchObject({
      lat: 44.5588,
      lng: -72.5778,
      address: "Wildflower Meadows, Vermont, USA",
    });
  });

  it("should retrieve supply chain events for a batch", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create batch
    const batchResult = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Acacia",
      location: "Quebec, Canada",
      beekeeperId: "BK-002",
      quantity: 300,
    });

    const batch = await caller.batches.getByNumber({ batchNumber: batchResult.batchNumber });
    if (!batch) throw new Error("Batch not found");

    // Create multiple events
    await caller.supplyChain.createEvent({
      batchId: batch.id,
      eventType: "HARVEST",
      eventDate: "2024-01-15",
      location: { lat: 45.0, lng: -73.0, address: "Quebec, Canada" },
    });

    await caller.supplyChain.createEvent({
      batchId: batch.id,
      eventType: "PROCESSING",
      eventDate: "2024-01-16",
      location: { lat: 45.1, lng: -73.1, address: "Processing Facility, Quebec" },
    });

    // Retrieve events
    const events = await caller.supplyChain.getByBatch({ batchId: batch.id });

    expect(events).toHaveLength(2);
    expect(events[0].eventType).toBe("HARVEST");
    expect(events[1].eventType).toBe("PROCESSING");
  });
});

describe("Lab Reports with File Upload", () => {
  it("should upload a lab report file to S3", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a batch first
    const batchResult = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Manuka",
      location: "Melbourne, Australia",
      beekeeperId: "BK-003",
      quantity: 200,
    });

    const batch = await caller.batches.getByNumber({ batchNumber: batchResult.batchNumber });
    if (!batch) throw new Error("Batch not found");

    // Simulate PDF file upload (base64 encoded)
    const mockPdfData = Buffer.from("Mock PDF content for testing").toString("base64");

    const uploadResult = await caller.labReports.uploadReport({
      batchId: batch.id,
      fileName: "lab-report-test.pdf",
      fileData: mockPdfData,
      mimeType: "application/pdf",
    });

    expect(uploadResult.success).toBe(true);
    expect(uploadResult.url).toBeDefined();
    expect(uploadResult.fileKey).toContain("lab-reports");
    expect(uploadResult.fileKey).toContain(batch.id.toString());
  });

  it("should create a lab report with verification status", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create batch
    const batchResult = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Clover",
      location: "New York, USA",
      beekeeperId: "BK-004",
      quantity: 400,
    });

    const batch = await caller.batches.getByNumber({ batchNumber: batchResult.batchNumber });
    if (!batch) throw new Error("Batch not found");

    // Create lab report with VERIFIED status - mutation returns success
    await caller.labReports.create({
      batchId: batch.id,
      labName: "Honey Testing Laboratory Inc.",
      testDate: "2024-01-20",
      reportUrl: "https://example.com/reports/test.pdf",
      pollenCount: 45000,
      moistureContent: 17.2,
      hmfLevel: 12.5,
      sugarProfile: {
        fructose: 38.5,
        glucose: 31.2,
        sucrose: 1.5,
      },
      verificationStatus: "VERIFIED",
      purityScore: 98,
      authenticityScore: 99,
      notes: "Excellent quality honey, meets all standards",
    });

    // Query to get the created report
    const reports = await caller.labReports.getByBatch({ batchId: batch.id });
    
    expect(reports).toBeDefined();
    expect(reports.length).toBeGreaterThan(0);
    const report = reports[0];
    expect(report.verificationStatus).toBe("VERIFIED");
    expect(report.purityScore).toBe(98);
    expect(report.authenticityScore).toBe(99);
  });

  it("should create a lab report with FLAGGED status", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create batch
    const batchResult = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Mixed",
      location: "London, UK",
      beekeeperId: "BK-005",
      quantity: 250,
    });

    const batch = await caller.batches.getByNumber({ batchNumber: batchResult.batchNumber });
    if (!batch) throw new Error("Batch not found");

    // Create lab report with FLAGGED status - mutation returns success
    await caller.labReports.create({
      batchId: batch.id,
      labName: "UK Honey Analysis Lab",
      testDate: "2024-01-20",
      pollenCount: 15000, // Low pollen count
      moistureContent: 19.5, // High moisture
      hmfLevel: 45.0, // High HMF level
      verificationStatus: "FLAGGED",
      flaggedReasons: ["Low pollen count", "High moisture content", "Elevated HMF levels"],
      purityScore: 65,
      authenticityScore: 70,
      notes: "Sample shows signs of adulteration or improper storage",
    });

    // Query to get the created report
    const reports = await caller.labReports.getByBatch({ batchId: batch.id });
    
    expect(reports).toBeDefined();
    expect(reports.length).toBeGreaterThan(0);
    const report = reports[0];
    expect(report.verificationStatus).toBe("FLAGGED");
    expect(report.flaggedReasons).toContain("Low pollen count");
    expect(report.purityScore).toBeLessThan(80);
  });
});

describe("Batch Queries", () => {
  it("should retrieve all batches for public explorer", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create multiple batches
    const batch1 = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Lavender",
      location: "Provence, France",
      beekeeperId: "BK-006",
      quantity: 150,
    });

    const batch2 = await caller.batches.create({
      harvestDate: "2024-01-16",
      floralType: "Orange Blossom",
      location: "Florida, USA",
      beekeeperId: "BK-007",
      quantity: 350,
    });

    // Retrieve all batches
    const batches = await caller.batches.getAll();

    expect(batches.length).toBeGreaterThanOrEqual(2);
    expect(batches.some((b) => b.batchNumber === batch1.batchNumber)).toBe(true);
    expect(batches.some((b) => b.batchNumber === batch2.batchNumber)).toBe(true);
  });

  it("should retrieve batches by producer", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create batches for this producer
    await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Eucalyptus",
      location: "Sydney, Australia",
      beekeeperId: "BK-008",
      quantity: 500,
    });

    // Get producer's batches
    const producerBatches = await caller.batches.getByProducer();

    expect(producerBatches.length).toBeGreaterThan(0);
    expect(producerBatches.every((b) => b.producerId === ctx.user?.id)).toBe(true);
  });
});

describe("QR Code Generation", () => {
  it("should generate QR code for a batch", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create batch
    const batchResult = await caller.batches.create({
      harvestDate: "2024-01-15",
      floralType: "Buckwheat",
      location: "Boston, USA",
      beekeeperId: "BK-009",
      quantity: 300,
    });

    const batch = await caller.batches.getByNumber({ batchNumber: batchResult.batchNumber });
    if (!batch) throw new Error("Batch not found");

    // Generate QR code
    const qrCode = await caller.batches.generateQR({ batchNumber: batch.batchNumber });

    expect(qrCode.qrCodeDataUrl).toBeDefined();
    expect(qrCode.qrCodeDataUrl).toContain("data:image/png;base64");
    expect(qrCode.verifyUrl).toContain(batch.batchNumber);
  });
});
