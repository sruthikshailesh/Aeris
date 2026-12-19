import type { CityLocation, HistoricalData, HistoricalDay, HistoricalMonthlyAverage } from '../types/weather';
import { ApiError, fetchJson } from './apiClient';

interface OpenMeteoArchiveResponse {
  daily?: {
    time: string[];
    temperature_2m_max: Array<number | null>;
    temperature_2m_min: Array<number | null>;
    temperature_2m_mean: Array<number | null>;
    precipitation_sum: Array<number | null>;
    wind_speed_10m_max: Array<number | null>;
  };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function fetchHistoricalWeather(
  location: CityLocation,
  startDate: string,
  endDate: string,
  options: { signal?: AbortSignal; forceRefresh?: boolean } = {}
): Promise<HistoricalData> {
  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    start_date: startDate,
    end_date: endDate,
    daily: [
      'temperature_2m_max',
      'temperature_2m_min',
      'temperature_2m_mean',
      'precipitation_sum',
      'wind_speed_10m_max',
    ].join(','),
    timezone: 'auto',
  });

  const url = `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`;
  const data = await fetchJson<OpenMeteoArchiveResponse>(url, {
    signal: options.signal,
    ttlMs: 30 * 60 * 1000,
    forceRefresh: options.forceRefresh,
  });

  if (!data.daily || !Array.isArray(data.daily.time)) {
    throw new ApiError('No historical archive records returned for this date range.', url);
  }

  const daily: HistoricalDay[] = [];
  for (let i = 0; i < data.daily.time.length; i++) {
    const max = data.daily.temperature_2m_max[i];
    const min = data.daily.temperature_2m_min[i];
    const mean = data.daily.temperature_2m_mean[i];
    if (max === null || min === null) continue;
    daily.push({
      date: data.daily.time[i],
      tempMax: max,
      tempMin: min,
      tempMean: mean ?? (max + min) / 2,
      precipitationSum: data.daily.precipitation_sum[i] ?? 0,
      windSpeedMax: data.daily.wind_speed_10m_max[i] ?? 0,
    });
  }

  // Group by calendar month to compute monthly averages
  const buckets = new Map<number, { highs: number[]; lows: number[]; means: number[]; precip: number }>();
  for (const row of daily) {
    const monthNum = Number(row.date.slice(5, 7)) - 1;
    if (Number.isNaN(monthNum) || monthNum < 0 || monthNum > 11) continue;
    if (!buckets.has(monthNum)) {
      buckets.set(monthNum, { highs: [], lows: [], means: [], precip: 0 });
    }
    const b = buckets.get(monthNum)!;
    b.highs.push(row.tempMax);
    b.lows.push(row.tempMin);
    b.means.push(row.tempMean);
    b.precip += row.precipitationSum;
  }

  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  const monthlyAverages: HistoricalMonthlyAverage[] = Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([monthIndex, b]) => ({
      month: MONTH_NAMES[monthIndex],
      monthIndex,
      avgHigh: Number(avg(b.highs).toFixed(1)),
      avgLow: Number(avg(b.lows).toFixed(1)),
      avgMean: Number(avg(b.means).toFixed(1)),
      totalPrecip: Number(b.precip.toFixed(1)),
    }));

  return {
    startDate,
    endDate,
    daily,
    monthlyAverages,
    fetchedAt: Date.now(),
  };
}

export function getDefaultHistoricalRange(daysBack = 365): { startDate: string; endDate: string } {
  // Archive API lags ~5 days behind today; pick safe end date.
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 5);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - daysBack);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { startDate: fmt(start), endDate: fmt(end) };
}
