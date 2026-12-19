import { Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { searchCities } from '../../services/geocoding';
import type { CityLocation } from '../../types/weather';
import { formatTemp } from '../../utils/units';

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
      window.setTimeout(() => inputRef.current?.focus(), 40);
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
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-16 sm:pt-24"
      onClick={() => setIsSearchOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-lg border border-line-strong bg-surface"
        role="dialog"
        aria-modal="true"
        aria-label="Search cities"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          {loading ? (
            <Loader2 size={16} className="shrink-0 animate-spin text-accent" />
          ) : (
            <Search size={16} className="shrink-0 text-ink-secondary" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city or region…"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-secondary focus:outline-none"
            aria-label="City search query"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink"
            aria-label="Close search"
          >
            <X size={15} />
          </button>
        </div>

        <div className="thin-scroll max-h-[60vh] space-y-4 overflow-y-auto p-3">
          <button
            type="button"
            onClick={requestCurrentLocation}
            disabled={geolocationStatus === 'locating'}
            className="flex w-full items-center gap-3 rounded-md border border-line px-3 py-2.5 text-left text-sm text-ink transition hover:bg-surface-hover disabled:opacity-60"
          >
            {geolocationStatus === 'locating' ? (
              <Loader2 size={15} className="animate-spin text-accent" />
            ) : (
              <Navigation size={15} className="text-accent" />
            )}
            <span>
              {geolocationStatus === 'locating' ? 'Detecting location…' : 'Use current location'}
            </span>
          </button>

          {geolocationError && (
            <p className="rounded-md bg-[var(--warn-soft)] px-3 py-2 text-xs text-[var(--warn)]">
              {geolocationError}
            </p>
          )}
          {error && (
            <p className="rounded-md bg-[var(--warn-soft)] px-3 py-2 text-xs text-[var(--warn)]">
              {error}
            </p>
          )}

          {query.trim().length >= 2 && (
            <div className="space-y-1">
              <div className="px-2 text-xs font-medium text-ink-secondary">Results</div>
              {!loading && results.length === 0 && !error && (
                <p className="px-2 py-4 text-center text-xs text-ink-secondary">
                  No matching cities found for “{query.trim()}”.
                </p>
              )}
              {results.map((city) => {
                const pinned = savedCities.some((s) => s.id === city.id);
                return (
                  <div
                    key={city.id}
                    className="flex items-center justify-between gap-2 rounded-md px-2 py-2 hover:bg-surface-hover"
                  >
                    <button
                      type="button"
                      onClick={() => selectCity(city)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <MapPin size={14} className="shrink-0 text-ink-secondary" />
                      <div className="min-w-0">
                        <div className="truncate text-sm text-ink">{city.name}</div>
                        <div className="truncate text-xs text-ink-secondary">
                          {[city.admin1, city.country].filter(Boolean).join(', ')}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveCity(city)}
                      disabled={pinned}
                      className="rounded-md border border-line px-2.5 py-1 text-xs text-ink-secondary transition hover:bg-surface-subtle hover:text-ink disabled:opacity-60"
                    >
                      {pinned ? 'Saved' : 'Save'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {query.trim().length < 2 && recentCities.length > 0 && (
            <div className="space-y-1">
              <div className="px-2 text-xs font-medium text-ink-secondary">Recent</div>
              {recentCities.map((city) => {
                const summary = citySummaries[city.id];
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => selectCity(city)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm transition hover:bg-surface-hover"
                  >
                    <div className="min-w-0">
                      <span className="text-ink">{city.name}</span>
                      <span className="ml-2 text-xs text-ink-secondary">{city.country}</span>
                    </div>
                    <span className="tabular font-mono text-xs text-ink-secondary">
                      {summary ? formatTemp(summary.temperature, preferences.tempUnit) : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
