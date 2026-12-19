import type {
  CityLocation,
  CityQuickSummary,
  DailyForecastItem,
  HourlyForecastItem,
  WeatherForecast,
} from '../types/weather';
import { ApiError, fetchJson } from './apiClient';

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    surface_pressure: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    weather_code: number[];
    cloud_cover: number[];
    visibility: number[];
    pressure_msl: number[];
    wind_speed_10m: number[];
    wind_direction_10m: number[];
    uv_index: number[];
    is_day: number[];
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    apparent_temperature_max: number[];
    apparent_temperature_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
    wind_direction_10m_dominant: number[];
  };
}

export async function fetchWeatherForecast(
  location: CityLocation,
  options: { signal?: AbortSignal; forceRefresh?: boolean } = {}
): Promise<WeatherForecast> {
  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(','),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'visibility',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
      'uv_index',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'apparent_temperature_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
      'wind_direction_10m_dominant',
    ].join(','),
    timezone: 'auto',
    forecast_days: '7',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const data = await fetchJson<OpenMeteoForecastResponse>(url, {
    signal: options.signal,
    ttlMs: 5 * 60 * 1000,
    forceRefresh: options.forceRefresh,
  });

  if (!data.current || !data.hourly || !data.daily) {
    throw new ApiError('Incomplete forecast payload received from Open-Meteo.', url);
  }

  const hourly: HourlyForecastItem[] = data.hourly.time.map((time, i) => ({
    time,
    temperature: data.hourly!.temperature_2m[i] ?? 0,
    apparentTemperature: data.hourly!.apparent_temperature[i] ?? 0,
    precipitationProbability: data.hourly!.precipitation_probability[i] ?? 0,
    precipitation: data.hourly!.precipitation[i] ?? 0,
    weatherCode: data.hourly!.weather_code[i] ?? 0,
    cloudCover: data.hourly!.cloud_cover[i] ?? 0,
    windSpeed: data.hourly!.wind_speed_10m[i] ?? 0,
    windDirection: data.hourly!.wind_direction_10m[i] ?? 0,
    humidity: data.hourly!.relative_humidity_2m[i] ?? 0,
    uvIndex: data.hourly!.uv_index[i] ?? 0,
    visibility: data.hourly!.visibility[i] ?? 10000,
    pressure: data.hourly!.pressure_msl[i] ?? data.current!.pressure_msl,
    isDay: data.hourly!.is_day[i] === 1,
  }));

  const currentHourPrefix = data.current.time.slice(0, 13);
  const currentHourMatch = hourly.find((h) => h.time.slice(0, 13) === currentHourPrefix);

  const daily: DailyForecastItem[] = data.daily.time.map((date, i) => ({
    date,
    weatherCode: data.daily!.weather_code[i] ?? 0,
    tempMax: data.daily!.temperature_2m_max[i] ?? 0,
    tempMin: data.daily!.temperature_2m_min[i] ?? 0,
    apparentTempMax: data.daily!.apparent_temperature_max[i] ?? 0,
    apparentTempMin: data.daily!.apparent_temperature_min[i] ?? 0,
    sunrise: data.daily!.sunrise[i] ?? '',
    sunset: data.daily!.sunset[i] ?? '',
    uvIndexMax: data.daily!.uv_index_max[i] ?? 0,
    precipitationSum: data.daily!.precipitation_sum[i] ?? 0,
    precipitationProbabilityMax: data.daily!.precipitation_probability_max[i] ?? 0,
    windSpeedMax: data.daily!.wind_speed_10m_max[i] ?? 0,
    windGustsMax: data.daily!.wind_gusts_10m_max[i] ?? 0,
    windDirectionDominant: data.daily!.wind_direction_10m_dominant[i] ?? 0,
  }));

  const resolvedTimezone = data.timezone || location.timezone || 'UTC';

  return {
    location: {
      ...location,
      timezone: resolvedTimezone,
    },
    timezone: resolvedTimezone,
    utcOffsetSeconds: data.utc_offset_seconds ?? 0,
    current: {
      time: data.current.time,
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      precipitation: data.current.precipitation,
      weatherCode: data.current.weather_code,
      cloudCover: data.current.cloud_cover,
      pressure: data.current.pressure_msl,
      surfacePressure: data.current.surface_pressure,
      windSpeed: data.current.wind_speed_10m,
      windDirection: data.current.wind_direction_10m,
      windGusts: data.current.wind_gusts_10m,
      isDay: data.current.is_day === 1,
      visibility: currentHourMatch?.visibility ?? 10000,
      uvIndex: currentHourMatch?.uvIndex ?? 0,
    },
    hourly,
    daily,
    fetchedAt: Date.now(),
  };
}

/**
 * Fetches lightweight current summaries for batches of cities in chunked requests
 * (keeping URL lengths safe and avoiding unnecessary API calls).
 */
export async function fetchBatchCitySummaries(
  cities: CityLocation[],
  signal?: AbortSignal
): Promise<Record<string, CityQuickSummary>> {
  if (cities.length === 0) return {};

  type SingleResp = {
    current?: {
      temperature_2m: number;
      weather_code: number;
      is_day: number;
      cloud_cover?: number;
      wind_speed_10m?: number;
      wind_direction_10m?: number;
    };
  };

  const CHUNK_SIZE = 32;
  const chunks: CityLocation[][] = [];
  for (let i = 0; i < cities.length; i += CHUNK_SIZE) {
    chunks.push(cities.slice(i, i + CHUNK_SIZE));
  }

  const map: Record<string, CityQuickSummary> = {};
  await Promise.all(
    chunks.map(async (chunk) => {
      const lats = chunk.map((c) => c.latitude.toFixed(4)).join(',');
      const lons = chunk.map((c) => c.longitude.toFixed(4)).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,is_day,cloud_cover,wind_speed_10m,wind_direction_10m&timezone=auto`;

      const raw = await fetchJson<SingleResp | SingleResp[]>(url, {
        signal,
        ttlMs: 5 * 60 * 1000,
      });

      const arr = Array.isArray(raw) ? raw : [raw];
      chunk.forEach((city, idx) => {
        const entry = arr[idx]?.current;
        if (entry) {
          map[city.id] = {
            id: city.id,
            temperature: entry.temperature_2m,
            weatherCode: entry.weather_code,
            isDay: entry.is_day === 1,
            cloudCover: entry.cloud_cover,
            windSpeed: entry.wind_speed_10m,
            windDirection: entry.wind_direction_10m,
            fetchedAt: Date.now(),
          };
        }
      });
    })
  );

  return map;
}
