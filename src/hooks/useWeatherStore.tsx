import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { WORLD_CITIES } from '../data/worldCities';
import type {
  AirQualityData,
  AlertsResponse,
  CityLocation,
  CityQuickSummary,
  NavSection,
  UserPreferences,
  WeatherForecast,
} from '../types/weather';
import { fetchAirQuality } from '../services/airQuality';
import { fetchWeatherAlerts } from '../services/alerts';
import { reverseGeocode } from '../services/geocoding';
import { fetchBatchCitySummaries, fetchWeatherForecast } from '../services/weather';
import {
  loadPreferences,
  loadRecentCities,
  loadSavedCities,
  loadSelectedCity,
  savePreferences,
  saveRecentCities,
  saveSavedCities,
  saveSelectedCity,
} from '../utils/storage';
import { getWeatherMeta } from '../utils/weatherCodes';

interface WeatherStoreContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  selectedCity: CityLocation;
  savedCities: CityLocation[];
  recentCities: CityLocation[];
  citySummaries: Record<string, CityQuickSummary>;
  preferences: UserPreferences;
  forecast: WeatherForecast | null;
  forecastLoading: boolean;
  forecastError: string | null;
  airQuality: AirQualityData | null;
  airQualityLoading: boolean;
  airQualityError: string | null;
  alerts: AlertsResponse | null;
  alertsLoading: boolean;
  alertsError: string | null;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  geolocationStatus: 'idle' | 'locating' | 'denied' | 'error';
  geolocationError: string | null;
  selectCity: (city: CityLocation) => void;
  saveCity: (city: CityLocation) => void;
  removeSavedCity: (cityId: string) => void;
  reorderSavedCities: (fromIdx: number, toIdx: number) => void;
  removeRecentCity: (cityId: string) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  refreshAll: () => void;
  requestCurrentLocation: () => void;
}

const WeatherStoreContext = createContext<WeatherStoreContextValue | null>(null);

export function WeatherStoreProvider({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedCity, setSelectedCity] = useState<CityLocation>(() => loadSelectedCity());
  const [savedCities, setSavedCities] = useState<CityLocation[]>(() => loadSavedCities());
  const [recentCities, setRecentCities] = useState<CityLocation[]>(() => loadRecentCities());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [citySummaries, setCitySummaries] = useState<Record<string, CityQuickSummary>>({});

  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [forecastLoading, setForecastLoading] = useState<boolean>(true);
  const [forecastError, setForecastError] = useState<string | null>(null);

  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [airQualityLoading, setAirQualityLoading] = useState<boolean>(false);
  const [airQualityError, setAirQualityError] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<AlertsResponse | null>(null);
  const [alertsLoading, setAlertsLoading] = useState<boolean>(false);
  const [alertsError, setAlertsError] = useState<string | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [geolocationStatus, setGeolocationStatus] = useState<'idle' | 'locating' | 'denied' | 'error'>('idle');
  const [geolocationError, setGeolocationError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const forceRefreshRef = useRef(false);

  // Persist user data
  useEffect(() => saveSavedCities(savedCities), [savedCities]);
  useEffect(() => saveRecentCities(recentCities), [recentCities]);
  useEffect(() => saveSelectedCity(selectedCity), [selectedCity]);
  useEffect(() => savePreferences(preferences), [preferences]);

  // Apply light/dark theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', preferences.theme);
  }, [preferences.theme]);

  // Subtle single accent shift matched to current condition & theme
  useEffect(() => {
    if (!forecast) return;
    const meta = getWeatherMeta(forecast.current.weatherCode, forecast.current.isDay);
    const accent = preferences.theme === 'light' ? meta.accentLight : meta.accentDark;
    document.documentElement.style.setProperty('--accent', accent);
  }, [forecast, preferences.theme]);

  // Fetch main forecast, air quality, and official alerts for selectedCity
  useEffect(() => {
    const controller = new AbortController();
    const forceRefresh = forceRefreshRef.current;
    forceRefreshRef.current = false;

    setForecastLoading(true);
    setForecastError(null);
    setAirQualityLoading(true);
    setAirQualityError(null);
    setAlertsLoading(true);
    setAlertsError(null);

    fetchWeatherForecast(selectedCity, { signal: controller.signal, forceRefresh })
      .then((data) => {
        if (controller.signal.aborted) return;
        setForecast(data);
        setForecastLoading(false);
        // Single source of truth: overwrite selected city's quick summary directly from forecast.current
        setCitySummaries((prev) => ({
          ...prev,
          [selectedCity.id]: {
            id: selectedCity.id,
            temperature: data.current.temperature,
            weatherCode: data.current.weatherCode,
            isDay: data.current.isDay,
            fetchedAt: data.fetchedAt,
          },
        }));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setForecast(null);
        setForecastError(err instanceof Error ? err.message : 'Unable to fetch live weather forecast.');
        setForecastLoading(false);
      });

    fetchAirQuality(selectedCity, { signal: controller.signal, forceRefresh })
      .then((data) => {
        if (controller.signal.aborted) return;
        setAirQuality(data);
        setAirQualityLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setAirQuality(null);
        setAirQualityError(err instanceof Error ? err.message : 'Air quality feed unavailable.');
        setAirQualityLoading(false);
      });

    fetchWeatherAlerts(selectedCity, { signal: controller.signal, forceRefresh })
      .then((data) => {
        if (controller.signal.aborted) return;
        setAlerts(data);
        setAlertsLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setAlerts(null);
        setAlertsError(err instanceof Error ? err.message : 'Weather alerts feed unavailable.');
        setAlertsLoading(false);
      });

    return () => controller.abort();
  }, [selectedCity, refreshToken]);

  // Fetch lightweight current temperatures for global cities + saved & recent cities (excluding selected city so forecast remains authoritative)
  const combinedCitiesKey = useMemo(() => {
    const ids = new Set<string>();
    WORLD_CITIES.forEach((c) => ids.add(c.id));
    savedCities.forEach((c) => ids.add(c.id));
    recentCities.forEach((c) => ids.add(c.id));
    return Array.from(ids).sort().join('|');
  }, [savedCities, recentCities]);

  useEffect(() => {
    const controller = new AbortController();
    const map = new Map<string, CityLocation>();
    WORLD_CITIES.forEach((c) => map.set(c.id, c));
    savedCities.forEach((c) => map.set(c.id, c));
    recentCities.forEach((c) => map.set(c.id, c));
    const list = Array.from(map.values());
    if (list.length === 0) return;

    fetchBatchCitySummaries(list, controller.signal)
      .then((summaries) => {
        if (controller.signal.aborted) return;
        setCitySummaries((prev) => {
          const next = { ...prev, ...summaries };
          // Keep authoritative current reading for the active city if already loaded
          if (forecast && forecast.location.id === selectedCity.id) {
            next[selectedCity.id] = {
              id: selectedCity.id,
              temperature: forecast.current.temperature,
              weatherCode: forecast.current.weatherCode,
              isDay: forecast.current.isDay,
              fetchedAt: forecast.fetchedAt,
            };
          }
          return next;
        });
      })
      .catch(() => {
        // Non-critical secondary entries display "—" if unavailable
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combinedCitiesKey, refreshToken]);

  const selectCity = useCallback((city: CityLocation) => {
    setSelectedCity(city);
    setRecentCities((prev) => {
      const filtered = prev.filter((c) => c.id !== city.id);
      return [city, ...filtered].slice(0, 8);
    });
    setIsSearchOpen(false);
  }, []);

  const saveCity = useCallback((city: CityLocation) => {
    setSavedCities((prev) => {
      if (prev.some((c) => c.id === city.id)) return prev;
      return [...prev, city];
    });
  }, []);

  const removeSavedCity = useCallback((cityId: string) => {
    setSavedCities((prev) => prev.filter((c) => c.id !== cityId));
  }, []);

  const reorderSavedCities = useCallback((fromIdx: number, toIdx: number) => {
    setSavedCities((prev) => {
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= prev.length || toIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return next;
    });
  }, []);

  const removeRecentCity = useCallback((cityId: string) => {
    setRecentCities((prev) => prev.filter((c) => c.id !== cityId));
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const refreshAll = useCallback(() => {
    forceRefreshRef.current = true;
    setRefreshToken((t) => t + 1);
  }, []);

  const requestCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeolocationStatus('error');
      setGeolocationError('Geolocation is not supported by this browser.');
      return;
    }

    setGeolocationStatus('locating');
    setGeolocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const city = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          setGeolocationStatus('idle');
          selectCity(city);
        } catch {
          setGeolocationStatus('error');
          setGeolocationError('Could not determine location details.');
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeolocationStatus('denied');
          setGeolocationError('Location permission denied. Search for any city manually.');
        } else {
          setGeolocationStatus('error');
          setGeolocationError('Unable to retrieve your current location right now.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    );
  }, [selectCity]);

  // Global keyboard shortcut Cmd/Ctrl + K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value: WeatherStoreContextValue = {
    activeSection,
    setActiveSection,
    selectedCity,
    savedCities,
    recentCities,
    citySummaries,
    preferences,
    forecast,
    forecastLoading,
    forecastError,
    airQuality,
    airQualityLoading,
    airQualityError,
    alerts,
    alertsLoading,
    alertsError,
    isSearchOpen,
    setIsSearchOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    geolocationStatus,
    geolocationError,
    selectCity,
    saveCity,
    removeSavedCity,
    reorderSavedCities,
    removeRecentCity,
    updatePreferences,
    refreshAll,
    requestCurrentLocation,
  };

  return (
    <WeatherStoreContext.Provider value={value}>
      {children}
    </WeatherStoreContext.Provider>
  );
}

export function useWeatherStore(): WeatherStoreContextValue {
  const ctx = useContext(WeatherStoreContext);
  if (!ctx) {
    throw new Error('useWeatherStore must be used inside WeatherStoreProvider');
  }
  return ctx;
}
