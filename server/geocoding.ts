import { makeRequest, GeocodingResult } from "./_core/map";

export type GeocodedLocation = {
  lat: number;
  lng: number;
  address: string;
  formattedAddress: string;
  placeId: string;
};

/**
 * Geocode an address string to GPS coordinates using Google Maps Geocoding API
 * @param address - The address to geocode (e.g., "1600 Amphitheatre Parkway, Mountain View, CA")
 * @returns Geocoded location with lat/lng coordinates and formatted address
 * @throws Error if geocoding fails or no results found
 */
export async function geocodeAddress(address: string): Promise<GeocodedLocation> {
  if (!address || address.trim().length === 0) {
    throw new Error("Address cannot be empty");
  }

  try {
    const result = await makeRequest<GeocodingResult>("/maps/api/geocode/json", {
      address: address.trim(),
    });

    if (result.status !== "OK" || !result.results || result.results.length === 0) {
      throw new Error(`Geocoding failed: ${result.status}`);
    }

    const firstResult = result.results[0];
    
    return {
      lat: firstResult.geometry.location.lat,
      lng: firstResult.geometry.location.lng,
      address: address.trim(),
      formattedAddress: firstResult.formatted_address,
      placeId: firstResult.place_id,
    };
  } catch (error) {
    console.error("[Geocoding] Failed to geocode address:", address, error);
    throw new Error(`Failed to geocode address: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Reverse geocode GPS coordinates to an address
 * @param lat - Latitude
 * @param lng - Longitude
 * @returns Geocoded location with formatted address
 * @throws Error if reverse geocoding fails
 */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodedLocation> {
  if (!lat || !lng) {
    throw new Error("Latitude and longitude are required");
  }

  try {
    const result = await makeRequest<GeocodingResult>("/maps/api/geocode/json", {
      latlng: `${lat},${lng}`,
    });

    if (result.status !== "OK" || !result.results || result.results.length === 0) {
      throw new Error(`Reverse geocoding failed: ${result.status}`);
    }

    const firstResult = result.results[0];
    
    return {
      lat,
      lng,
      address: firstResult.formatted_address,
      formattedAddress: firstResult.formatted_address,
      placeId: firstResult.place_id,
    };
  } catch (error) {
    console.error("[Geocoding] Failed to reverse geocode coordinates:", { lat, lng }, error);
    throw new Error(`Failed to reverse geocode: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Validate and geocode an address, with fallback to original if geocoding fails
 * @param address - The address to geocode
 * @param fallbackLat - Optional fallback latitude if geocoding fails
 * @param fallbackLng - Optional fallback longitude if geocoding fails
 * @returns Geocoded location or fallback location
 */
export async function geocodeWithFallback(
  address: string,
  fallbackLat?: number,
  fallbackLng?: number
): Promise<GeocodedLocation> {
  try {
    return await geocodeAddress(address);
  } catch (error) {
    console.warn("[Geocoding] Using fallback location for address:", address);
    
    // If fallback coordinates provided, use them
    if (fallbackLat !== undefined && fallbackLng !== undefined) {
      return {
        lat: fallbackLat,
        lng: fallbackLng,
        address,
        formattedAddress: address,
        placeId: "",
      };
    }
    
    // Otherwise, use a default approximate location (center of US)
    return {
      lat: 39.8283,
      lng: -98.5795,
      address,
      formattedAddress: address,
      placeId: "",
    };
  }
}
