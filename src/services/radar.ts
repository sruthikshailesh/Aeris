import type { RadarData, RadarFrame } from '../types/weather';
import { ApiError, fetchJson } from './apiClient';

interface RainViewerApiResponse {
  host?: string;
  radar?: {
    past?: RadarFrame[];
    nowcast?: RadarFrame[];
  };
  satellite?: {
    infrared?: RadarFrame[];
  };
}

export async function fetchRainViewerData(signal?: AbortSignal): Promise<RadarData> {
  const url = 'https://api.rainviewer.com/public/weather-maps.json';
  const data = await fetchJson<RainViewerApiResponse>(url, {
    signal,
    ttlMs: 5 * 60 * 1000,
  });

  if (!data.host || !data.radar) {
    throw new ApiError('RainViewer radar feed is temporarily unavailable.', url);
  }

  return {
    host: data.host,
    past: Array.isArray(data.radar.past) ? data.radar.past : [],
    nowcast: Array.isArray(data.radar.nowcast) ? data.radar.nowcast : [],
    satellite: Array.isArray(data.satellite?.infrared) ? data.satellite.infrared : [],
    fetchedAt: Date.now(),
  };
}
