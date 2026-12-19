import type { CityLocation } from '../types/weather';
import { makeCityId } from '../utils/storage';
import { fetchJson } from './apiClient';

interface OpenMeteoGeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

interface OpenMeteoGeoResponse {
  results?: OpenMeteoGeoResult[];
}

export async function searchCities(
  query: string,
  signal?: AbortSignal
): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`;
  const data = await fetchJson<OpenMeteoGeoResponse>(url, {
    signal,
    ttlMs: 30 * 60 * 1000,
  });

  if (!Array.isArray(data.results)) return [];

  return data.results.map((r) => ({
    id: makeCityId(r.latitude, r.longitude),
    name: r.name,
    admin1: r.admin1,
    country: r.country ?? r.country_code ?? 'Unknown',
    countryCode: r.country_code,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone ?? 'auto',
    population: r.population,
  }));
}

interface NominatimReverseResponse {
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

/**
 * Resolves browser coordinates into a human-friendly city label.
 * Uses OpenStreetMap Nominatim when available, with graceful coordinate fallback.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<CityLocation> {
  const fallback: CityLocation = {
    id: makeCityId(latitude, longitude),
    name: 'Current Location',
    country: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    latitude,
    longitude,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    isCurrentLocation: true,
  };

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${latitude.toFixed(4)}&lon=${longitude.toFixed(4)}&format=jsonv2&accept-language=en`;
    const data = await fetchJson<NominatimReverseResponse>(url, {
      signal,
      ttlMs: 60 * 60 * 1000,
    });
    const addr = data.address;
    if (!addr) return fallback;
    const cityName =
      addr.city || addr.town || addr.village || addr.municipality || addr.county || 'Current Location';
    return {
      id: makeCityId(latitude, longitude),
      name: cityName,
      admin1: addr.state,
      country: addr.country ?? fallback.country,
      countryCode: addr.country_code?.toUpperCase(),
      latitude,
      longitude,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      isCurrentLocation: true,
    };
  } catch {
    return fallback;
  }
}
