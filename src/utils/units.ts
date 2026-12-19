import type { TempUnit, WindUnit } from '../types/weather';

export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function roundTemp(celsius: number, unit: TempUnit): number {
  const rounded = Math.round(convertTemp(celsius, unit));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatTemp(celsius: number, unit: TempUnit, decimals = 0): string {
  if (decimals === 0) {
    return `${roundTemp(celsius, unit)}°`;
  }
  const value = convertTemp(celsius, unit);
  return `${value.toFixed(decimals)}°`;
}

export function formatTempWithUnit(celsius: number, unit: TempUnit, decimals = 0): string {
  if (decimals === 0) {
    return `${roundTemp(celsius, unit)}°${unit}`;
  }
  const value = convertTemp(celsius, unit);
  return `${value.toFixed(decimals)}°${unit}`;
}

export function degreesToFullDirection(deg: number): string {
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

export function convertWind(kmh: number, unit: WindUnit): number {
  return unit === 'mph' ? kmh * 0.621371 : kmh;
}

export function formatWind(kmh: number, unit: WindUnit): string {
  const value = convertWind(kmh, unit);
  return `${Math.round(value)} ${unit === 'mph' ? 'mph' : 'km/h'}`;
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

export function getUvCategory(uv: number): { label: string; color: string; advice: string } {
  if (uv < 3) {
    return { label: 'Low', color: '#82C9E8', advice: 'Minimal sun protection required.' };
  }
  if (uv < 6) {
    return { label: 'Moderate', color: '#F2B879', advice: 'Wear sunglasses and SPF 30+ near midday.' };
  }
  if (uv < 8) {
    return { label: 'High', color: '#F09D58', advice: 'Limit direct midday sun; apply broad-spectrum SPF.' };
  }
  if (uv < 11) {
    return { label: 'Very High', color: '#E87A5F', advice: 'Seek shade between 10 AM and 4 PM.' };
  }
  return { label: 'Extreme', color: '#DF6464', advice: 'Avoid prolonged outdoor sun exposure.' };
}
