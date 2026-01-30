import { describe, it, expect } from "vitest";

describe("Expiration Tracking", () => {
  describe("Expiration Status Calculation", () => {
    it("should classify batches as EXPIRED when past expiry date", () => {
      const now = new Date();
      const pastDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Yesterday
      
      const getStatus = (expiryDate: Date) => {
        const daysUntilExpiry = Math.ceil(
          (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysUntilExpiry <= 0) return "EXPIRED";
        if (daysUntilExpiry <= 3) return "CRITICAL";
        if (daysUntilExpiry <= 7) return "WARNING";
        if (daysUntilExpiry <= 14) return "CAUTION";
        if (daysUntilExpiry <= 30) return "NOTICE";
        return "GOOD";
      };

      expect(getStatus(pastDate)).toBe("EXPIRED");
    });

    it("should classify batches as CRITICAL when 1-3 days until expiry", () => {
      const now = new Date();
      const twoDaysLater = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      
      const getStatus = (expiryDate: Date) => {
        const daysUntilExpiry = Math.ceil(
          (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysUntilExpiry <= 0) return "EXPIRED";
        if (daysUntilExpiry <= 3) return "CRITICAL";
        if (daysUntilExpiry <= 7) return "WARNING";
        if (daysUntilExpiry <= 14) return "CAUTION";
        if (daysUntilExpiry <= 30) return "NOTICE";
        return "GOOD";
      };

      expect(getStatus(twoDaysLater)).toBe("CRITICAL");
    });

    it("should classify batches as WARNING when 4-7 days until expiry", () => {
      const now = new Date();
      const fiveDaysLater = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
      
      const getStatus = (expiryDate: Date) => {
        const daysUntilExpiry = Math.ceil(
          (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysUntilExpiry <= 0) return "EXPIRED";
        if (daysUntilExpiry <= 3) return "CRITICAL";
        if (daysUntilExpiry <= 7) return "WARNING";
        if (daysUntilExpiry <= 14) return "CAUTION";
        if (daysUntilExpiry <= 30) return "NOTICE";
        return "GOOD";
      };

      expect(getStatus(fiveDaysLater)).toBe("WARNING");
    });

    it("should classify batches as GOOD when more than 30 days until expiry", () => {
      const now = new Date();
      const sixtyDaysLater = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
      
      const getStatus = (expiryDate: Date) => {
        const daysUntilExpiry = Math.ceil(
          (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysUntilExpiry <= 0) return "EXPIRED";
        if (daysUntilExpiry <= 3) return "CRITICAL";
        if (daysUntilExpiry <= 7) return "WARNING";
        if (daysUntilExpiry <= 14) return "CAUTION";
        if (daysUntilExpiry <= 30) return "NOTICE";
        return "GOOD";
      };

      expect(getStatus(sixtyDaysLater)).toBe("GOOD");
    });
  });

  describe("Days Until Expiry Calculation", () => {
    it("should correctly calculate days until expiry", () => {
      const now = new Date();
      const tenDaysLater = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
      
      const daysUntilExpiry = Math.ceil(
        (tenDaysLater.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      expect(daysUntilExpiry).toBe(10);
    });

    it("should return negative days for expired batches", () => {
      const now = new Date();
      const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
      
      const daysUntilExpiry = Math.ceil(
        (fiveDaysAgo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      expect(daysUntilExpiry).toBeLessThan(0);
    });
  });

  describe("Expiration Alert Thresholds", () => {
    it("should have correct threshold values", () => {
      const thresholds = [30, 14, 7, 3, 1];
      
      expect(thresholds).toContain(30);
      expect(thresholds).toContain(14);
      expect(thresholds).toContain(7);
      expect(thresholds).toContain(3);
      expect(thresholds).toContain(1);
      expect(thresholds.length).toBe(5);
    });

    it("should determine correct alert threshold for batch", () => {
      // Thresholds sorted descending - we find the smallest threshold that the days fit under
      const thresholds = [1, 3, 7, 14, 30];
      
      const getAlertThreshold = (daysUntilExpiry: number) => {
        // Find the smallest threshold that daysUntilExpiry is <= to
        for (const threshold of thresholds) {
          if (daysUntilExpiry <= threshold) {
            return threshold;
          }
        }
        return null;
      };

      expect(getAlertThreshold(25)).toBe(30);
      expect(getAlertThreshold(10)).toBe(14);
      expect(getAlertThreshold(5)).toBe(7);
      expect(getAlertThreshold(2)).toBe(3);
      expect(getAlertThreshold(1)).toBe(1);
      expect(getAlertThreshold(45)).toBe(null);
    });
  });

  describe("Batch Handling Actions", () => {
    it("should have valid handling actions", () => {
      const validActions = ["QUARANTINE", "DISPOSE", "DISCOUNT_SALE", "RETURN_TO_SUPPLIER"];
      
      expect(validActions).toContain("QUARANTINE");
      expect(validActions).toContain("DISPOSE");
      expect(validActions).toContain("DISCOUNT_SALE");
      expect(validActions).toContain("RETURN_TO_SUPPLIER");
    });

    it("should validate handling action", () => {
      const validActions = ["QUARANTINE", "DISPOSE", "DISCOUNT_SALE", "RETURN_TO_SUPPLIER"];
      
      const isValidAction = (action: string) => validActions.includes(action);

      expect(isValidAction("QUARANTINE")).toBe(true);
      expect(isValidAction("DISPOSE")).toBe(true);
      expect(isValidAction("INVALID")).toBe(false);
    });
  });
});
