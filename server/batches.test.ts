import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createProducerContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "producer-001",
    email: "producer@veritrace.com",
    name: "Test Producer",
    loginMethod: "manus",
    role: "producer",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("batches.create", () => {
  it("creates a new batch with valid producer credentials", async () => {
    const ctx = createProducerContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.batches.create({
      floralType: "Acacia",
      harvestDate: "2024-03-15",
      beekeeperId: "BK-2024-001",
      beekeeperName: "John Smith",
      beekeeperStory: "Test story",
      location: "Vermont Meadows",
      quantity: 50.5,
    });

    expect(result.success).toBe(true);
    expect(result.batchNumber).toBeDefined();
    expect(result.batchNumber).toMatch(/^VT-\d{4}-[A-Z0-9]+$/);
  });

  it("generates unique batch numbers for multiple batches", async () => {
    const ctx = createProducerContext();
    const caller = appRouter.createCaller(ctx);

    const result1 = await caller.batches.create({
      floralType: "Manuka",
      harvestDate: "2024-03-20",
      beekeeperId: "BK-2024-002",
      location: "New Zealand",
    });

    const result2 = await caller.batches.create({
      floralType: "Wildflower",
      harvestDate: "2024-03-25",
      beekeeperId: "BK-2024-003",
      location: "California",
    });

    expect(result1.batchNumber).not.toBe(result2.batchNumber);
  });
});

describe("batches.generateQR", () => {
  it("generates QR code data URL for a batch", async () => {
    const ctx = createProducerContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.batches.generateQR({
      batchNumber: "VT-2024-TEST01",
    });

    expect(result.success).toBe(true);
    expect(result.qrCodeDataUrl).toBeDefined();
    expect(result.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(result.verifyUrl).toContain("/verify/VT-2024-TEST01");
  });
});

describe("supplyChain.createEvent", () => {
  it("creates a supply chain event for a batch", async () => {
    const ctx = createProducerContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.supplyChain.createEvent({
      batchId: 1,
      eventType: "HARVEST",
      eventDate: "2024-03-15",
      location: {
        lat: 44.5588,
        lng: -72.5778,
        address: "Vermont Meadows",
      },
      description: "Honey harvested from 12 hives",
      performedBy: "John Smith",
    });

    expect(result.success).toBe(true);
  });
});

describe("labReports.create", () => {
  it("creates a lab report with VERIFIED status", async () => {
    const ctx = createProducerContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.labReports.create({
      batchId: 1,
      labName: "Vermont Honey Testing Laboratory",
      testDate: "2024-03-17",
      pollenCount: 45000,
      moistureContent: 17.2,
      verificationStatus: "VERIFIED",
      purityScore: 98,
      authenticityScore: 99,
    });

    expect(result.success).toBe(true);
  });

  it("creates a lab report with FLAGGED status", async () => {
    const ctx = createProducerContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.labReports.create({
      batchId: 2,
      labName: "Test Lab",
      testDate: "2024-03-18",
      pollenCount: 15000,
      moistureContent: 22.5,
      verificationStatus: "FLAGGED",
      flaggedReasons: ["High moisture content", "Low pollen count"],
      purityScore: 65,
      authenticityScore: 70,
    });

    expect(result.success).toBe(true);
  });
});
