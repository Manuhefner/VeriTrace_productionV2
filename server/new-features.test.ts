import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock storage module
vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ url: "https://storage.example.com/test-logo.png", key: "brand-logos/1/test.png" }),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-producer",
    email: "producer@example.com",
    name: "Test Producer",
    loginMethod: "manus",
    role: "producer",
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
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };

  return { ctx };
}

function createPublicContext(): { ctx: TrpcContext } {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };

  return { ctx };
}

describe("Brand Logo Upload", () => {
  it("validates image type for brand logo upload", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Test with invalid file type
    await expect(
      caller.brands.uploadLogo({
        brandId: 1,
        fileName: "logo.exe",
        fileData: "dGVzdA==", // base64 "test"
        mimeType: "application/x-msdownload",
      })
    ).rejects.toThrow("Invalid image type");
  });

  it("validates file size for brand logo upload", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a large base64 string (> 2MB)
    const largeData = Buffer.alloc(3 * 1024 * 1024).toString("base64");

    await expect(
      caller.brands.uploadLogo({
        brandId: 1,
        fileName: "logo.png",
        fileData: largeData,
        mimeType: "image/png",
      })
    ).rejects.toThrow("Image too large");
  });

  it("accepts valid image uploads", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Small valid PNG data
    const smallImageData = Buffer.from("test-image-data").toString("base64");

    const result = await caller.brands.uploadLogo({
      brandId: 1,
      fileName: "logo.png",
      fileData: smallImageData,
      mimeType: "image/png",
    });

    expect(result.success).toBe(true);
    expect(result.url).toBeDefined();
  });
});

describe("Document Expiry Tracking", () => {
  it("returns expiry statistics", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const stats = await caller.crossBorderDocs.getExpiryStats();

    expect(stats).toHaveProperty("expired");
    expect(stats).toHaveProperty("expiringSoon");
    expect(stats).toHaveProperty("expiringThisMonth");
    expect(stats).toHaveProperty("valid");
    expect(typeof stats.expired).toBe("number");
    expect(typeof stats.expiringSoon).toBe("number");
    expect(typeof stats.expiringThisMonth).toBe("number");
    expect(typeof stats.valid).toBe("number");
  });

  it("returns expiring documents with default 30 day window", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const expiringDocs = await caller.crossBorderDocs.getExpiring({});

    expect(Array.isArray(expiringDocs)).toBe(true);
  });

  it("returns expiring documents with custom day window", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const expiringDocs = await caller.crossBorderDocs.getExpiring({ daysAhead: 7 });

    expect(Array.isArray(expiringDocs)).toBe(true);
  });

  it("returns expired documents", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const expiredDocs = await caller.crossBorderDocs.getExpired();

    expect(Array.isArray(expiredDocs)).toBe(true);
  });
});

describe("Brand Management", () => {
  it("returns all brands", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const brands = await caller.brands.getAll();

    expect(Array.isArray(brands)).toBe(true);
  });

  it("returns brand by code", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    // This may return undefined if no brand exists, which is valid
    const brand = await caller.brands.getByCode({ code: "DETRAAY" });

    // Brand can be undefined or an object
    expect(brand === undefined || typeof brand === "object").toBe(true);
  });
});

describe("Cross-Border Documents", () => {
  it("returns all cross-border documents", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const docs = await caller.crossBorderDocs.getAll();

    expect(Array.isArray(docs)).toBe(true);
  });

  it("returns documents by batch ID", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const docs = await caller.crossBorderDocs.getByBatch({ batchId: 1 });

    expect(Array.isArray(docs)).toBe(true);
  });
});
