export type NavSection =
  | 'overview'
  | 'explorer'
  | 'analytics'
  | 'air-quality'
  | 'insights';

export type WeatherConditionKey =
  | 'sunny'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rainy'
  | 'thunderstorm'
  | 'snow'
  | 'night';

export type TempUnit = 'C' | 'F';
export type WindUnit = 'kmh' | 'mph';
export type TimeFormat = '12h' | '24h';

export interface UserPreferences {
  tempUnit: TempUnit;
  windUnit: WindUnit;
  timeFormat: TimeFormat;
  reducedMotion: boolean;
}

export interface CityLocation {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population?: number;
  isCurrentLocation?: boolean;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  cloudCover: number;
  pressure: number;
  surfacePressure: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
  isDay: boolean;
  visibility: number; // meters
  uvIndex: number;
}

export interface HourlyForecastItem {
  time: string;
  temperature: number;
  apparentTemperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  cloudCover: number;
  windSpeed: number;
  windDirection: number;
  humidity: number;
  uvIndex: number;
  visibility: number;
  pressure: number;
  isDay: boolean;
}

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  apparentTempMax: number;
  apparentTempMin: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  windGustsMax: number;
  windDirectionDominant: number;
}

export interface WeatherForecast {
  location: CityLocation;
  timezone: string;
  utcOffsetSeconds: number;
  current: CurrentWeather;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  fetchedAt: number;
}

export interface AirQualityData {
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogenDioxide: number | null;
  sulphurDioxide: number | null;
  carbonMonoxide: number | null;
  uvIndex: number | null;
  hourly: Array<{
    time: string;
    usAqi: number | null;
    pm25: number | null;
    pm10: number | null;
    uvIndex: number | null;
  }>;
  fetchedAt: number;
}

export interface WeatherAlert {
  id: string;
  event: string;
  severity: 'Extreme' | 'Severe' | 'Moderate' | 'Minor' | 'Unknown';
  urgency: string;
  headline: string;
  description: string;
  instruction?: string;
  areaDesc: string;
  effective?: string;
  expires?: string;
  senderName: string;
}

export interface AlertsResponse {
  supported: boolean;
  provider: string;
  reason?: string;
  alerts: WeatherAlert[];
  fetchedAt: number;
}

export interface HistoricalDay {
  date: string;
  tempMax: number;
  tempMin: number;
  tempMean: number;
  precipitationSum: number;
  windSpeedMax: number;
}

export interface HistoricalMonthlyAverage {
  month: string;
  monthIndex: number;
  avgHigh: number;
  avgLow: number;
  avgMean: number;
  totalPrecip: number;
}

export interface HistoricalData {
  startDate: string;
  endDate: string;
  daily: HistoricalDay[];
  monthlyAverages: HistoricalMonthlyAverage[];
  fetchedAt: number;
}

export interface RadarFrame {
  time: number;
  path: string;
}

export interface RadarData {
  host: string;
  past: RadarFrame[];
  nowcast: RadarFrame[];
  satellite: RadarFrame[];
  fetchedAt: number;
}

export interface CityQuickSummary {
  id: string;
  temperature: number;
  weatherCode: number;
  isDay: boolean;
  cloudCover?: number;
  windSpeed?: number;
  windDirection?: number;
  fetchedAt: number;
}
