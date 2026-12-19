import type { AirQualityData, CityLocation } from '../types/weather';
import { fetchJson } from './apiClient';

interface OpenMeteoAirQualityResponse {
  current?: {
    us_aqi: number | null;
    european_aqi: number | null;
    pm2_5: number | null;
    pm10: number | null;
    ozone: number | null;
    nitrogen_dioxide: number | null;
    sulphur_dioxide: number | null;
    carbon_monoxide: number | null;
    uv_index: number | null;
  };
  hourly?: {
    time: string[];
    us_aqi: Array<number | null>;
    pm2_5: Array<number | null>;
    pm10: Array<number | null>;
    uv_index: Array<number | null>;
  };
}

export async function fetchAirQuality(
  location: CityLocation,
  options: { signal?: AbortSignal; forceRefresh?: boolean } = {}
): Promise<AirQualityData> {
  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    current: [
      'us_aqi',
      'european_aqi',
      'pm2_5',
      'pm10',
      'ozone',
      'nitrogen_dioxide',
      'sulphur_dioxide',
      'carbon_monoxide',
      'uv_index',
    ].join(','),
    hourly: ['us_aqi', 'pm2_5', 'pm10', 'uv_index'].join(','),
    timezone: 'auto',
    forecast_days: '2',
  });

  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
  const data = await fetchJson<OpenMeteoAirQualityResponse>(url, {
    signal: options.signal,
    ttlMs: 10 * 60 * 1000,
    forceRefresh: options.forceRefresh,
  });

  const hourly = (data.hourly?.time ?? []).map((time, i) => ({
    time,
    usAqi: data.hourly?.us_aqi?.[i] ?? null,
    pm25: data.hourly?.pm2_5?.[i] ?? null,
    pm10: data.hourly?.pm10?.[i] ?? null,
    uvIndex: data.hourly?.uv_index?.[i] ?? null,
  }));

  return {
    usAqi: data.current?.us_aqi ?? null,
    europeanAqi: data.current?.european_aqi ?? null,
    pm25: data.current?.pm2_5 ?? null,
    pm10: data.current?.pm10 ?? null,
    ozone: data.current?.ozone ?? null,
    nitrogenDioxide: data.current?.nitrogen_dioxide ?? null,
    sulphurDioxide: data.current?.sulphur_dioxide ?? null,
    carbonMonoxide: data.current?.carbon_monoxide ?? null,
    uvIndex: data.current?.uv_index ?? null,
    hourly,
    fetchedAt: Date.now(),
  };
}
