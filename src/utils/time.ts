import type { TimeFormat } from '../types/weather';

/**
 * Formats an instant `Date` in the target IANA timezone.
 */
export function formatLocalDateTime(
  date: Date,
  timezone: string,
  timeFormat: TimeFormat
): { dateText: string; timeText: string; weekday: string } {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
    }).format(date);

    const dateText = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);

    const timeText = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    }).format(date);

    return { dateText, timeText, weekday };
  } catch {
    return {
      weekday: date.toLocaleDateString('en-US', { weekday: 'long' }),
      dateText: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      timeText: date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: timeFormat === '12h' }),
    };
  }
}

/**
 * Formats an Open-Meteo local wall-clock ISO string ("2026-12-19T14:00")
 * without shifting it across the browser's own timezone!
 */
export function formatWallHour(isoLocal: string, timeFormat: TimeFormat): string {
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour12} ${period}` : `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatWallTime(isoLocal: string, timeFormat: TimeFormat): string {
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const h = Number(match[1]);
  const m = String(Number(match[2])).padStart(2, '0');
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${period}`;
}

export function formatIsoDateLabel(isoDate: string, mode: 'short' | 'weekday' | 'full' = 'short'): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (mode === 'weekday') {
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(d);
  }
  if (mode === 'full') {
    return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
  }
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
}

/**
 * Returns the hour index in `hourlyTimes` closest to the location's current local wall time.
 */
export function findCurrentHourIndex(hourlyTimes: string[], currentIsoLocal: string): number {
  const currentPrefix = currentIsoLocal.slice(0, 13); // "YYYY-MM-DDTHH"
  const exact = hourlyTimes.findIndex((t) => t.slice(0, 13) === currentPrefix);
  return exact >= 0 ? exact : 0;
}

/**
 * Computes day progress (0 to 1) between sunrise and sunset using local wall-clock strings.
 */
export function computeSunProgress(currentIso: string, sunriseIso: string, sunsetIso: string): number {
  const toMinutes = (iso: string) => {
    const match = iso.match(/T(\d{2}):(\d{2})/);
    if (!match) return 0;
    return Number(match[1]) * 60 + Number(match[2]);
  };
  const now = toMinutes(currentIso);
  const rise = toMinutes(sunriseIso);
  const set = toMinutes(sunsetIso);
  if (set <= rise) return 0;
  return Math.max(0, Math.min(1, (now - rise) / (set - rise)));
}

export function formatAlertTimestamp(iso?: string, timezone?: string): string {
  if (!iso) return 'Unspecified';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || undefined,
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}
