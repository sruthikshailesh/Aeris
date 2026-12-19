import type { TimeFormat, WeatherForecast, WindUnit } from '../types/weather';
import { findCurrentHourIndex, formatWallHour } from './time';
import {
  degreesToFullDirection,
  formatTemp,
  formatWind,
} from './units';
import { getWeatherMeta } from './weatherCodes';

/**
 * Generates one concise, specific plain-language summary directly from live forecast numbers.
 * Zero marketing filler.
 */
export function buildPlainSummary(
  forecast: WeatherForecast,
  tempUnit: 'C' | 'F',
  windUnit: WindUnit,
  timeFormat: TimeFormat
): string {
  const { current, hourly } = forecast;
  const meta = getWeatherMeta(current.weatherCode, current.isDay);
  const startIdx = findCurrentHourIndex(hourly.map((h) => h.time), current.time);
  const next12 = hourly.slice(startIdx, startIdx + 12);

  const tempLabel = formatTemp(current.temperature, tempUnit);
  const feelsLabel = formatTemp(current.apparentTemperature, tempUnit);
  const windLabel = formatWind(current.windSpeed, windUnit);
  const windDir = degreesToFullDirection(current.windDirection);
  const windStrength =
    current.windSpeed < 12 ? 'light' : current.windSpeed < 25 ? 'moderate' : 'strong';

  const parts: string[] = [
    `${meta.label}, ${tempLabel}, feels like ${feelsLabel}, ${windStrength} wind (${windLabel}) from the ${windDir}.`,
  ];

  // Add precipitation timing strictly from hourly forecast data
  const wetHour = next12.find((h) => h.precipitationProbability > 30 || h.precipitation >= 0.3);
  const maxPrecip12 = next12.length ? Math.max(...next12.map((h) => h.precipitationProbability)) : 0;
  const precipSum12 = next12.reduce((sum, h) => sum + (h.precipitation || 0), 0);

  if (wetHour && maxPrecip12 > 30) {
    const when = wetHour.time === next12[0]?.time ? 'now' : `around ${formatWallHour(wetHour.time, timeFormat)}`;
    const amount = precipSum12 >= 0.5 ? ` (${precipSum12.toFixed(1)} mm total)` : '';
    parts.push(`Precipitation likely ${when}, up to ${maxPrecip12}%${amount}.`);
  } else {
    parts.push(`Highest precipitation chance in the next 12 hours is ${maxPrecip12}%.`);
  }

  return parts.join(' ');
}

/**
 * Concise, practical "What to wear" guidance derived strictly from apparent temp, wind, and rain chance.
 */
export function buildWearAdvice(
  forecast: WeatherForecast,
  tempUnit: 'C' | 'F'
): string {
  const { current, hourly } = forecast;
  const startIdx = findCurrentHourIndex(hourly.map((h) => h.time), current.time);
  const next12 = hourly.slice(startIdx, startIdx + 12);
  const maxPrecip12 = next12.length ? Math.max(...next12.map((h) => h.precipitationProbability)) : 0;

  const feels = current.apparentTemperature;
  let base: string;
  if (feels <= 0) {
    base = 'Heavy insulated coat, warm base layer, scarf, and gloves.';
  } else if (feels <= 8) {
    base = 'Winter jacket or wool coat over a sweater; closed shoes.';
  } else if (feels <= 15) {
    base = 'Light jacket or heavy overshirt over a long-sleeve layer.';
  } else if (feels <= 22) {
    base = 'T-shirt or light knit with trousers; bring a light layer if out late.';
  } else if (feels <= 28) {
    base = 'Breathable short-sleeve clothing and sunglasses.';
  } else {
    base = 'Loose, lightweight fabric, hat, sunglasses, and sunscreen.';
  }

  const extras: string[] = [];
  if (maxPrecip12 > 30) extras.push('Bring a waterproof shell or umbrella');
  if (current.windSpeed >= 24) extras.push('wind-resistant layer helps');
  if (current.uvIndex >= 6 && current.isDay) extras.push('apply SPF 30+');

  if (extras.length === 0) {
    return `${base} (Based on ${formatTemp(feels, tempUnit)} feels-like.)`;
  }
  return `${base} ${extras[0].charAt(0).toUpperCase()}${extras[0].slice(1)}${
    extras.length > 1 ? `, and ${extras.slice(1).join(', ')}` : ''
  }.`;
}
