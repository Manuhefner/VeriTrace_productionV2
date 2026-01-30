import { describe, expect, it, vi } from "vitest";
import { geocodeAddress, reverseGeocode, geocodeWithFallback } from "./geocoding";
import * as mapModule from "./_core/map";

// Mock the makeRequest function from map module
vi.mock("./_core/map", () => ({
  makeRequest: vi.fn(),
}));

describe("Geocoding", () => {
  it("should geocode a valid address", async () => {
    const mockResponse = {
      status: "OK",
      results: [
        {
          formatted_address: "1600 Amphitheatre Parkway, Mountain View, CA 94043, USA",
          geometry: {
            location: {
              lat: 37.4224764,
              lng: -122.0842499,
            },
          },
          place_id: "ChIJ2eUgeAK6j4ARbn5u_wAGqWA",
        },
      ],
    };

    vi.mocked(mapModule.makeRequest).mockResolvedValueOnce(mockResponse);

    const result = await geocodeAddress("1600 Amphitheatre Parkway, Mountain View, CA");

    expect(result.lat).toBe(37.4224764);
    expect(result.lng).toBe(-122.0842499);
    expect(result.formattedAddress).toBe("1600 Amphitheatre Parkway, Mountain View, CA 94043, USA");
    expect(result.placeId).toBe("ChIJ2eUgeAK6j4ARbn5u_wAGqWA");
  });

  it("should reverse geocode coordinates", async () => {
    const mockResponse = {
      status: "OK",
      results: [
        {
          formatted_address: "277 Bedford Ave, Brooklyn, NY 11211, USA",
          geometry: {
            location: {
              lat: 40.7142691,
              lng: -73.9614502,
            },
          },
          place_id: "ChIJd8BlQ2BZwokRAFUEcm_qrcA",
        },
      ],
    };

    vi.mocked(mapModule.makeRequest).mockResolvedValueOnce(mockResponse);

    const result = await reverseGeocode(40.7142691, -73.9614502);

    expect(result.lat).toBe(40.7142691);
    expect(result.lng).toBe(-73.9614502);
    expect(result.formattedAddress).toBe("277 Bedford Ave, Brooklyn, NY 11211, USA");
  });

  it("should handle geocoding errors with fallback", async () => {
    vi.mocked(mapModule.makeRequest).mockRejectedValueOnce(new Error("API error"));

    const result = await geocodeWithFallback("Invalid Address", 40.0, -75.0);

    // Should use fallback coordinates
    expect(result.lat).toBe(40.0);
    expect(result.lng).toBe(-75.0);
    expect(result.address).toBe("Invalid Address");
  });

  it("should use default fallback when no coordinates provided", async () => {
    vi.mocked(mapModule.makeRequest).mockRejectedValueOnce(new Error("API error"));

    const result = await geocodeWithFallback("Invalid Address");

    // Should use default center of US
    expect(result.lat).toBe(39.8283);
    expect(result.lng).toBe(-98.5795);
    expect(result.address).toBe("Invalid Address");
  });

  it("should throw error for empty address", async () => {
    await expect(geocodeAddress("")).rejects.toThrow("Address cannot be empty");
  });

  it("should throw error when geocoding returns no results", async () => {
    const mockResponse = {
      status: "ZERO_RESULTS",
      results: [],
    };

    vi.mocked(mapModule.makeRequest).mockResolvedValueOnce(mockResponse);

    await expect(geocodeAddress("Nonexistent Place XYZ")).rejects.toThrow("Geocoding failed");
  });
});
