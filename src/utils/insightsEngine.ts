import type { AirQualityData, TimeFormat, WeatherForecast, WindUnit } from '../types/weather';
import { findCurrentHourIndex, formatWallHour } from './time';
import { convertTemp, formatTemp, formatWind } from './units';

export interface WeatherInsight {
  id: string;
  category: 'summary' | 'outdoor' | 'umbrella' | 'clothing' | 'exercise' | 'rain';
  title: string;
  headline: string;
  detail: string;
  score?: number; // 0..100 for gauge display
  tone: 'amber' | 'sky' | 'cyan' | 'neutral';
  ruleBasis: string; // Explicit transparent rule description
}

/**
 * Transparent, deterministic rule engine derived strictly from live forecast & AQI data.
 */
export function generateWeatherInsights(
  forecast: WeatherForecast,
  aqi: AirQualityData | null,
  timeFormat: TimeFormat,
  tempUnit: 'C' | 'F',
  windUnit: WindUnit
): WeatherInsight[] {
  const { current, hourly, daily } = forecast;
  const startIdx = findCurrentHourIndex(hourly.map((h) => h.time), current.time);
  const next12 = hourly.slice(startIdx, startIdx + 12);
  const next24 = hourly.slice(startIdx, startIdx + 24);
  const today = daily[0];

  const maxPrecipProb12 = next12.length ? Math.max(...next12.map((h) => h.precipitationProbability)) : 0;
  const totalPrecip24 = next24.reduce((acc, h) => acc + (h.precipitation || 0), 0);
  const usAqi = aqi?.usAqi ?? null;

  // 1. Score each daylight/active hour in next 12h for outdoor suitability
  let bestWindow = { startIdx: 0, endIdx: 0, avgScore: -1 };
  const scores = next12.map((h) => {
    let s = 100;
    const t = h.temperature;
    if (t < 10) s -= Math.min(35, (10 - t) * 3);
    if (t > 27) s -= Math.min(35, (t - 27) * 4);
    s -= h.precipitationProbability * 0.55;
    if (h.windSpeed > 25) s -= Math.min(25, (h.windSpeed - 25) * 1.1);
    if (h.uvIndex > 7) s -= 10;
    if (h.humidity > 82) s -= 8;
    if (!h.isDay) s -= 12;
    return Math.max(0, Math.round(s));
  });

  if (scores.length >= 2) {
    for (let i = 0; i <= scores.length - 2; i++) {
      const avg = (scores[i] + scores[i + 1]) / 2;
      if (avg > bestWindow.avgScore) {
        bestWindow = { startIdx: i, endIdx: i + 1, avgScore: Math.round(avg) };
      }
    }
  } else if (scores.length === 1) {
    bestWindow = { startIdx: 0, endIdx: 0, avgScore: scores[0] };
  }

  const windowStart = next12[bestWindow.startIdx]?.time;
  const windowEnd = next12[Math.min(next12.length - 1, bestWindow.endIdx + 1)]?.time;
  const windowRange =
    windowStart && windowEnd
      ? `${formatWallHour(windowStart, timeFormat)} – ${formatWallHour(windowEnd, timeFormat)}`
      : 'Next few hours';

  // 2. General summary
  const feelsDiff = Math.abs(current.apparentTemperature - current.temperature);
  const feelsNote =
    feelsDiff >= 2
      ? ` Feels closer to ${formatTemp(current.apparentTemperature, tempUnit)} due to ${current.apparentTemperature < current.temperature ? 'wind chill' : 'humidity'}.`
      : '';

  const summaryInsight: WeatherInsight = {
    id: 'summary',
    category: 'summary',
    title: 'General Outlook',
    headline: today
      ? `Range of ${formatTemp(today.tempMin, tempUnit)} to ${formatTemp(today.tempMax, tempUnit)} today`
      : `${formatTemp(current.temperature, tempUnit)} current reading`,
    detail: `Currently ${formatTemp(current.temperature, tempUnit)} with ${current.humidity}% humidity and winds at ${formatWind(current.windSpeed, windUnit)}.${feelsNote} Peak rain probability over the next 12 hours is ${maxPrecipProb12}%.`,
    tone: current.temperature >= 24 ? 'amber' : 'sky',
    ruleBasis: 'Derived from current telemetry, daily min/max, and 12-hour precipitation probability.',
  };

  // 3. Best outdoor window
  const outdoorInsight: WeatherInsight = {
    id: 'outdoor',
    category: 'outdoor',
    title: 'Outdoor Window',
    headline: bestWindow.avgScore >= 70 ? `Best window: ${windowRange}` : `Mixed conditions; peak at ${windowRange}`,
    detail:
      bestWindow.avgScore >= 70
        ? `Temperatures, wind, UV, and precipitation chance align most favorably during ${windowRange} (comfort score ${bestWindow.avgScore}/100).`
        : `No completely clear comfort window stands out over the next 12 hours. ${windowRange} offers the least disruptive conditions (${bestWindow.avgScore}/100).`,
    score: Math.max(0, bestWindow.avgScore),
    tone: bestWindow.avgScore >= 70 ? 'cyan' : 'neutral',
    ruleBasis: 'Scored 0–100 using temperature (10–27°C ideal), rain probability, wind > 25 km/h, UV > 7, and humidity > 82%.',
  };

  // 4. Umbrella guidance
  const wetHours = next12.filter((h) => h.precipitationProbability >= 45 || h.precipitation >= 0.3);
  const firstWet = wetHours[0];
  let umbrellaHeadline = 'Leave the umbrella behind';
  let umbrellaDetail = `Precipitation probability stays below ${Math.max(5, maxPrecipProb12)}% over the next 12 hours with minimal accumulation expected.`;
  let umbrellaTone: WeatherInsight['tone'] = 'sky';

  if (maxPrecipProb12 >= 60 || totalPrecip24 >= 3) {
    umbrellaHeadline = 'Bring an umbrella';
    umbrellaDetail = `High rain chance peaking at ${maxPrecipProb12}%${firstWet ? `, starting around ${formatWallHour(firstWet.time, timeFormat)}` : ''}. Expected 24-hour accumulation: ${totalPrecip24.toFixed(1)} mm.`;
    umbrellaTone = 'cyan';
  } else if (maxPrecipProb12 >= 30 || totalPrecip24 >= 0.5) {
    umbrellaHeadline = 'Keep a compact umbrella handy';
    umbrellaDetail = `Intermittent showers are possible (up to ${maxPrecipProb12}% chance${firstWet ? ` near ${formatWallHour(firstWet.time, timeFormat)}` : ''}). A packable shell or umbrella provides peace of mind.`;
    umbrellaTone = 'amber';
  }

  const umbrellaInsight: WeatherInsight = {
    id: 'umbrella',
    category: 'umbrella',
    title: 'Umbrella Check',
    headline: umbrellaHeadline,
    detail: umbrellaDetail,
    tone: umbrellaTone,
    ruleBasis: 'Threshold: ≥ 60% / ≥ 3 mm = bring; 30–59% / ≥ 0.5 mm = optional; < 30% = not needed.',
  };

  // 5. Clothing advice based on apparent temperature + wind + rain
  const feelsC = current.apparentTemperature;
  let clothingHeadline = 'Light breathable layers';
  let clothingItems: string[] = [];
  if (feelsC <= 2) {
    clothingHeadline = 'Insulated winter layering';
    clothingItems = ['Heavy wool or down coat', 'Thermal base layer', 'Gloves and warm headwear'];
  } else if (feelsC <= 10) {
    clothingHeadline = 'Warm structured jacket';
    clothingItems = ['Mid-weight jacket or wool coat', 'Knit sweater or long sleeve', 'Closed-toe shoes'];
  } else if (feelsC <= 18) {
    clothingHeadline = 'Transitional light layers';
    clothingItems = ['Light jacket or overshirt', 'Breathable cotton top', 'Long trousers'];
  } else if (feelsC <= 26) {
    clothingHeadline = 'Comfortable single layers';
    clothingItems = ['Short-sleeve or linen shirt', 'Optional light layer after dusk', 'Sunglasses'];
  } else {
    clothingHeadline = 'Cool, sun-protective wear';
    clothingItems = ['Loose, moisture-wicking fabric', 'UV sunglasses and cap', 'High-SPF sunscreen'];
  }
  if (maxPrecipProb12 >= 40) clothingItems.push('Water-resistant outer shell');
  if (current.windSpeed >= 24) clothingItems.push('Wind-blocking outer layer');

  const tempLabel = `${Math.round(convertTemp(feelsC, tempUnit))}°${tempUnit}`;
  const clothingInsight: WeatherInsight = {
    id: 'clothing',
    category: 'clothing',
    title: 'Suggested Attire',
    headline: clothingHeadline,
    detail: `Tailored for a ${tempLabel} feels-like reading: ${clothingItems.join(', ')}.`,
    tone: feelsC >= 20 ? 'amber' : 'sky',
    ruleBasis: 'Apparent temperature bands (≤2, ≤10, ≤18, ≤26, >26°C) plus wind ≥ 24 km/h and rain ≥ 40% modifiers.',
  };

  // 6. Outdoor exercise suitability
  let exScore = 95;
  const exFactors: string[] = [];
  if (current.temperature < 4 || current.temperature > 30) {
    exScore -= 30;
    exFactors.push('extreme temperature');
  } else if (current.temperature < 10 || current.temperature > 26) {
    exScore -= 12;
    exFactors.push('cool or warm air');
  }
  if (current.windSpeed > 32) {
    exScore -= 25;
    exFactors.push('strong gusts');
  } else if (current.windSpeed > 20) {
    exScore -= 10;
    exFactors.push('moderate breeze');
  }
  if (maxPrecipProb12 >= 60) {
    exScore -= 28;
    exFactors.push('likely rain');
  } else if (maxPrecipProb12 >= 35) {
    exScore -= 12;
    exFactors.push('possible showers');
  }
  if (current.uvIndex >= 8) {
    exScore -= 15;
    exFactors.push('high UV exposure');
  }
  if (usAqi !== null && usAqi > 150) {
    exScore -= 40;
    exFactors.push(`unhealthy air (AQI ${Math.round(usAqi)})`);
  } else if (usAqi !== null && usAqi > 100) {
    exScore -= 18;
    exFactors.push(`elevated particulates (AQI ${Math.round(usAqi)})`);
  }
  exScore = Math.max(5, Math.min(100, Math.round(exScore)));

  const exHeadline =
    exScore >= 75
      ? 'Great conditions for training'
      : exScore >= 50
        ? 'Fair — plan with minor adjustments'
        : 'Consider an indoor workout';
  const exerciseInsight: WeatherInsight = {
    id: 'exercise',
    category: 'exercise',
    title: 'Outdoor Exercise',
    headline: exHeadline,
    detail:
      exFactors.length > 0
        ? `Suitability score ${exScore}/100. Notable factors: ${exFactors.join(', ')}.`
        : `Suitability score ${exScore}/100 with balanced temperature, low rain risk, light wind, and favorable air quality.`,
    score: exScore,
    tone: exScore >= 75 ? 'cyan' : exScore >= 50 ? 'amber' : 'neutral',
    ruleBasis: 'Starts at 95 and deducts penalties for thermal extremes, wind > 20 km/h, rain chance, UV ≥ 8, and US AQI > 100.',
  };

  // 7. Rain preparedness / next 7 days outlook
  const wetDays = daily.filter((d) => d.precipitationProbabilityMax >= 50 || d.precipitationSum >= 2);
  const rainPrepInsight: WeatherInsight = {
    id: 'rain',
    category: 'rain',
    title: 'Rain Preparedness',
    headline:
      wetDays.length === 0
        ? 'Dry week ahead'
        : `${wetDays.length} ${wetDays.length === 1 ? 'day' : 'days'} with notable rainfall`,
    detail:
      wetDays.length === 0
        ? `No days in the 7-day forecast cross the 50% rain probability threshold. Highest single-day chance is ${Math.max(...daily.map((d) => d.precipitationProbabilityMax), 0)}%.`
        : `Peak precipitation risk reaches ${Math.max(...daily.map((d) => d.precipitationProbabilityMax))}% across the next 7 days (${daily.reduce((s, d) => s + d.precipitationSum, 0).toFixed(1)} mm total). Plan outdoor errands around drier windows.`,
    tone: wetDays.length >= 3 ? 'cyan' : 'sky',
    ruleBasis: 'Counts upcoming forecast days where max precipitation probability ≥ 50% or accumulation ≥ 2 mm.',
  };

  return [
    summaryInsight,
    outdoorInsight,
    umbrellaInsight,
    clothingInsight,
    exerciseInsight,
    rainPrepInsight,
  ];
}
