import type { AlertsResponse, CityLocation, WeatherAlert } from '../types/weather';
import { fetchJson } from './apiClient';

interface NwsFeature {
  id: string;
  properties: {
    event?: string;
    severity?: string;
    urgency?: string;
    headline?: string;
    description?: string;
    instruction?: string;
    areaDesc?: string;
    effective?: string;
    expires?: string;
    senderName?: string;
  };
}

interface NwsAlertsResponse {
  features?: NwsFeature[];
}

function normalizeSeverity(raw?: string): WeatherAlert['severity'] {
  switch (raw) {
    case 'Extreme':
      return 'Extreme';
    case 'Severe':
      return 'Severe';
    case 'Moderate':
      return 'Moderate';
    case 'Minor':
      return 'Minor';
    default:
      return 'Unknown';
  }
}

/**
 * Fetches official active weather alerts strictly from verified public sources.
 * Currently supported: US National Weather Service (api.weather.gov) for US locations.
 * Never fabricates alerts for unsupported regions.
 */
export async function fetchWeatherAlerts(
  location: CityLocation,
  options: { signal?: AbortSignal; forceRefresh?: boolean } = {}
): Promise<AlertsResponse> {
  const isUs =
    location.countryCode?.toUpperCase() === 'US' ||
    location.country.toLowerCase().includes('united states');

  if (!isUs) {
    return {
      supported: false,
      provider: 'No official public feed integrated for this country',
      reason: `Official real-time government weather alerts are currently connected for the United States (via NOAA / National Weather Service). Alert feeds for ${location.country} are unavailable from the active provider, so AERIS will never fabricate or simulate alerts.`,
      alerts: [],
      fetchedAt: Date.now(),
    };
  }

  const url = `https://api.weather.gov/alerts/active?point=${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`;
  const data = await fetchJson<NwsAlertsResponse>(url, {
    signal: options.signal,
    ttlMs: 5 * 60 * 1000,
    forceRefresh: options.forceRefresh,
    headers: {
      Accept: 'application/geo+json',
    },
  });

  const alerts: WeatherAlert[] = (data.features ?? []).map((f) => ({
    id: f.id,
    event: f.properties.event ?? 'Weather Advisory',
    severity: normalizeSeverity(f.properties.severity),
    urgency: f.properties.urgency ?? 'Unknown',
    headline: f.properties.headline ?? f.properties.event ?? 'Active weather alert',
    description: f.properties.description ?? '',
    instruction: f.properties.instruction,
    areaDesc: f.properties.areaDesc ?? location.name,
    effective: f.properties.effective,
    expires: f.properties.expires,
    senderName: f.properties.senderName ?? 'National Weather Service',
  }));

  return {
    supported: true,
    provider: 'NOAA / National Weather Service (api.weather.gov)',
    alerts,
    fetchedAt: Date.now(),
  };
}
