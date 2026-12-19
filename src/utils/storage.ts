import type { CityLocation, UserPreferences } from '../types/weather';

const STORAGE_KEYS = {
  savedCities: 'aeris.savedCities.v1',
  recentCities: 'aeris.recentCities.v1',
  selectedCity: 'aeris.selectedCity.v1',
  preferences: 'aeris.preferences.v2',
};

export const DEFAULT_CITIES: CityLocation[] = [
  {
    id: '48.8566,2.3522',
    name: 'Paris',
    admin1: 'Île-de-France',
    country: 'France',
    countryCode: 'FR',
    latitude: 48.8566,
    longitude: 2.3522,
    timezone: 'Europe/Paris',
    population: 2138551,
  },
  {
    id: '40.7128,-74.0060',
    name: 'New York',
    admin1: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
    population: 8804190,
  },
  {
    id: '35.6762,139.6503',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    population: 13960000,
  },
  {
    id: '51.5074,-0.1278',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    population: 8982000,
  },
  {
    id: '64.1466,-21.9426',
    name: 'Reykjavik',
    admin1: 'Capital Region',
    country: 'Iceland',
    countryCode: 'IS',
    latitude: 64.1466,
    longitude: -21.9426,
    timezone: 'Atlantic/Reykjavik',
    population: 135688,
  },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  tempUnit: 'C',
  windUnit: 'kmh',
  timeFormat: '24h',
  theme: 'dark',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadSavedCities(): CityLocation[] {
  const list = readJson<CityLocation[]>(STORAGE_KEYS.savedCities, []);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_CITIES.slice(0, 4);
}

export function saveSavedCities(cities: CityLocation[]): void {
  writeJson(STORAGE_KEYS.savedCities, cities);
}

export function loadRecentCities(): CityLocation[] {
  const list = readJson<CityLocation[]>(STORAGE_KEYS.recentCities, []);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_CITIES;
}

export function saveRecentCities(cities: CityLocation[]): void {
  writeJson(STORAGE_KEYS.recentCities, cities.slice(0, 8));
}

export function loadSelectedCity(): CityLocation {
  const city = readJson<CityLocation | null>(STORAGE_KEYS.selectedCity, null);
  return city && typeof city.latitude === 'number' ? city : DEFAULT_CITIES[0];
}

export function saveSelectedCity(city: CityLocation): void {
  writeJson(STORAGE_KEYS.selectedCity, city);
}

export function loadPreferences(): UserPreferences {
  const prefs = readJson<Partial<UserPreferences>>(STORAGE_KEYS.preferences, {});
  const prefersLight =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches;
  return {
    tempUnit: prefs.tempUnit === 'F' ? 'F' : 'C',
    windUnit: prefs.windUnit === 'mph' ? 'mph' : 'kmh',
    timeFormat: prefs.timeFormat === '12h' ? '12h' : '24h',
    theme: prefs.theme === 'light' || prefs.theme === 'dark' ? prefs.theme : prefersLight ? 'light' : 'dark',
  };
}

export function savePreferences(prefs: UserPreferences): void {
  writeJson(STORAGE_KEYS.preferences, prefs);
}

export function makeCityId(lat: number, lon: number): string {
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}
