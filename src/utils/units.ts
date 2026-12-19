import type { TempUnit, WindUnit } from '../types/weather';

/**
 * Single source of truth for temperature conversion and rounding.
 * Prevents "-0°" and ensures hero, charts, hourly items, and saved lists always agree.
 */
export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function roundTemp(celsius: number, unit: TempUnit): number {
  const rounded = Math.round(convertTemp(celsius, unit));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatTemp(celsius: number, unit: TempUnit): string {
  return `${roundTemp(celsius, unit)}°`;
}

export function formatTempWithUnit(celsius: number, unit: TempUnit): string {
  return `${roundTemp(celsius, unit)}°${unit}`;
}

export function convertWind(kmh: number, unit: WindUnit): number {
  return unit === 'mph' ? kmh * 0.621371 : kmh;
}

export function formatWind(kmh: number, unit: WindUnit): string {
  const value = Math.round(convertWind(kmh, unit));
  return `${value} ${unit === 'mph' ? 'mph' : 'km/h'}`;
}

export function formatVisibility(meters: number, windUnit: WindUnit): string {
  if (!Number.isFinite(meters) || meters <= 0) return '—';
  if (windUnit === 'mph') {
    const miles = meters / 1609.344;
    return miles >= 10 ? `${Math.round(miles)} mi` : `${miles.toFixed(1)} mi`;
  }
  const km = meters / 1000;
  return km >= 10 ? `${Math.round(km)} km` : `${km.toFixed(1)} km`;
}

export function formatPressure(hpa: number): string {
  if (!Number.isFinite(hpa)) return '—';
  return `${Math.round(hpa)} hPa`;
}

export function degreesToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 22.5) % 16];
}

export function degreesToFullDirection(deg: number): string {
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

export function getUvCategory(uv: number): { label: string; advice: string } {
  if (uv < 3) return { label: 'Low', advice: 'No protection needed for brief outdoor time.' };
  if (uv < 6) return { label: 'Moderate', advice: 'Sunglasses and SPF 30+ around midday.' };
  if (uv < 8) return { label: 'High', advice: 'Limit direct midday sun and wear SPF 30+.' };
  if (uv < 11) return { label: 'Very high', advice: 'Seek shade between 10 AM and 4 PM.' };
  return { label: 'Extreme', advice: 'Avoid prolonged outdoor sun exposure.' };
}
