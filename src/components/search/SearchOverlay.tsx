import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { searchCities } from '../../services/geocoding';
import type { CityLocation } from '../../types/weather';
import { formatTemp } from '../../utils/units';
import { WeatherIcon } from '../ui/WeatherIcon';

export function SearchOverlay() {
  const {
    isSearchOpen,
    setIsSearchOpen,
    selectCity,
    saveCity,
    savedCities,
    recentCities,
    citySummaries,
    preferences,
    requestCurrentLocation,
    geolocationStatus,
    geolocationError,
  } = useWeatherStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults([]);
      setError(null);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      searchCities(trimmed, controller.signal)
        .then((cities) => {
          if (controller.signal.aborted) return;
          setResults(cities);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Unable to search cities.');
          setLoading(false);
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, isSearchOpen]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#060D11]/72 px-4 pt-16 backdrop-blur-md sm:pt-24"
          onClick={() => setIsSearchOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-xl overflow-hidden rounded-3xl"
            role="dialog"
            aria-modal="true"
            aria-label="Search global cities"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
              {loading ? (
                <Loader2 size={18} className="shrink-0 animate-spin text-[#82C9E8]" />
              ) : (
                <Search size={18} className="shrink-0 text-[#82C9E8]" />
              )}
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any city, town, or region worldwide…"
                className="w-full bg-transparent text-sm text-[#F4F6F7] placeholder:text-[#74848B] focus:outline-none"
                aria-label="City search query"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-xs text-[#74848B] hover:text-[#F4F6F7]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#AAB5BA] hover:text-[#F4F6F7]"
                aria-label="Close search"
              >
                <X size={15} />
              </button>
            </div>

            <div className="aeris-scroll max-h-[60vh] overflow-y-auto p-4 space-y-4">
              {/* Use Current Location */}
              <button
                type="button"
                onClick={requestCurrentLocation}
                disabled={geolocationStatus === 'locating'}
                className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-left transition hover:border-[#82C9E8]/40 hover:bg-white/[0.09] disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#82C9E8]/15 text-[#82C9E8]">
                    {geolocationStatus === 'locating' ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Navigation size={16} />
                    )}
                  </span>
                  <div>
                    <div className="text-sm font-normal text-[#F4F6F7]">
                      {geolocationStatus === 'locating'
                        ? 'Detecting your location…'
                        : 'Use current location'}
                    </div>
                    <div className="text-xs text-[#74848B]">
                      Uses browser geolocation only when you click
                    </div>
                  </div>
                </div>
              </button>

              {geolocationError && (
                <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-3.5 py-2.5 text-xs text-[#F2B879]">
                  {geolocationError}
                </p>
              )}

              {error && (
                <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-3.5 py-2.5 text-xs text-[#F2B879]">
                  {error}
                </p>
              )}

              {/* Live Search Results */}
              {query.trim().length >= 2 && (
                <div className="space-y-1.5">
                  <div className="px-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#74848B]">
                    Search Results
                  </div>
                  {!loading && results.length === 0 && !error && (
                    <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-6 text-center text-xs text-[#74848B]">
                      No matching cities found for “{query.trim()}”.
                    </div>
                  )}
                  {results.map((city) => {
                    const isPinned = savedCities.some((s) => s.id === city.id);
                    return (
                      <div
                        key={city.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-transparent px-3 py-2.5 transition hover:border-white/12 hover:bg-white/[0.06]"
                      >
                        <button
                          type="button"
                          onClick={() => selectCity(city)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <MapPin size={15} className="shrink-0 text-[#82C9E8]" />
                          <div className="min-w-0">
                            <div className="truncate text-sm text-[#F4F6F7]">{city.name}</div>
                            <div className="truncate text-xs text-[#74848B]">
                              {[city.admin1, city.country].filter(Boolean).join(', ')}
                              {city.population
                                ? ` · ${(city.population / 1000).toFixed(0)}k`
                                : ''}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => saveCity(city)}
                          disabled={isPinned}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] transition ${
                            isPinned
                              ? 'border-[#F2B879]/30 bg-[#F2B879]/10 text-[#F2B879]'
                              : 'border-white/10 bg-white/[0.05] text-[#AAB5BA] hover:bg-white/10 hover:text-[#F4F6F7]'
                          }`}
                        >
                          {isPinned ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Recent Cities */}
              {query.trim().length < 2 && recentCities.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#74848B]">
                    <Clock size={10} />
                    Recently Viewed
                  </div>
                  {recentCities.map((city) => {
                    const summary = citySummaries[city.id];
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => selectCity(city)}
                        className="flex w-full items-center justify-between rounded-2xl border border-transparent px-3 py-2.5 text-left transition hover:border-white/10 hover:bg-white/[0.06]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm text-[#F4F6F7]">{city.name}</div>
                          <div className="truncate text-xs text-[#74848B]">
                            {[city.admin1, city.country].filter(Boolean).join(', ')}
                          </div>
                        </div>
                        {summary && (
                          <div className="flex items-center gap-2">
                            <WeatherIcon code={summary.weatherCode} isDay={summary.isDay} size={15} />
                            <span className="aeris-tabular text-sm font-light text-[#F4F6F7]">
                              {formatTemp(summary.temperature, preferences.tempUnit)}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Saved Places quick list */}
              {query.trim().length < 2 && savedCities.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#74848B]">
                    <Bookmark size={10} />
                    Saved Places
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {savedCities.map((city) => (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => selectCity(city)}
                        className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-[#F4F6F7] transition hover:border-[#82C9E8]/40 hover:bg-white/[0.1]"
                      >
                        {city.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
