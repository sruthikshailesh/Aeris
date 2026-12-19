import {
  Bookmark,
  BookmarkCheck,
  MapPin,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react';
import { useLocalClock } from '../../hooks/useClock';
import { useWeatherStore } from '../../hooks/useWeatherStore';

export function Header() {
  const {
    selectedCity,
    savedCities,
    saveCity,
    removeSavedCity,
    preferences,
    updatePreferences,
    setIsSearchOpen,
    setIsSettingsOpen,
    refreshAll,
    forecastLoading,
    forecast,
  } = useWeatherStore();

  const timezone = forecast?.timezone || selectedCity.timezone || 'UTC';
  const { weekday, dateText, timeText } = useLocalClock(timezone, preferences.timeFormat);

  const isSaved = savedCities.some((c) => c.id === selectedCity.id);

  const toggleTempUnit = () => {
    const next = preferences.tempUnit === 'C' ? 'F' : 'C';
    updatePreferences({ tempUnit: next });
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pb-6 pt-1">
      {/* Location & Local Clock */}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[#F4F6F7]">
            <MapPin size={15} className="shrink-0 text-[#82C9E8]" strokeWidth={1.8} />
            <h1 className="truncate text-lg font-normal tracking-tight sm:text-xl">
              {selectedCity.name}
            </h1>
            {selectedCity.country && (
              <span className="hidden text-sm font-light text-[#AAB5BA] sm:inline">
                · {selectedCity.admin1 ? `${selectedCity.admin1}, ` : ''}
                {selectedCity.country}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => (isSaved ? removeSavedCity(selectedCity.id) : saveCity(selectedCity))}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-[#AAB5BA] transition hover:bg-white/12 hover:text-[#F2B879]"
            aria-label={isSaved ? `Remove ${selectedCity.name} from saved` : `Save ${selectedCity.name}`}
            title={isSaved ? 'Saved place (click to remove)' : 'Pin to saved places'}
          >
            {isSaved ? (
              <BookmarkCheck size={14} className="text-[#F2B879]" />
            ) : (
              <Bookmark size={14} />
            )}
          </button>
        </div>
        <p className="aeris-tabular mt-0.5 text-xs tracking-wide text-[#AAB5BA]">
          {weekday}, {dateText} <span className="mx-1.5 text-[#74848B]">•</span> {timeText}{' '}
          <span className="text-[#74848B]">({timezone.replace(/_/g, ' ')})</span>
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="glass-pill inline-flex h-10 items-center gap-2.5 rounded-xl px-3.5 text-xs text-[#AAB5BA] transition hover:border-white/20 hover:bg-white/[0.11] hover:text-[#F4F6F7]"
          aria-label="Search cities"
        >
          <Search size={14} className="text-[#82C9E8]" />
          <span className="hidden sm:inline">Search city…</span>
          <kbd className="hidden rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-[#74848B] md:inline">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={toggleTempUnit}
          className="glass-pill inline-flex h-10 items-center rounded-xl p-1 text-xs font-medium"
          aria-label={`Switch temperature unit (currently °${preferences.tempUnit})`}
          title="Toggle Celsius / Fahrenheit"
        >
          <span
            className={`rounded-lg px-2.5 py-1 transition ${
              preferences.tempUnit === 'C'
                ? 'bg-white/15 text-[#F4F6F7]'
                : 'text-[#74848B] hover:text-[#AAB5BA]'
            }`}
          >
            °C
          </span>
          <span
            className={`rounded-lg px-2.5 py-1 transition ${
              preferences.tempUnit === 'F'
                ? 'bg-white/15 text-[#F4F6F7]'
                : 'text-[#74848B] hover:text-[#AAB5BA]'
            }`}
          >
            °F
          </span>
        </button>

        <button
          type="button"
          onClick={refreshAll}
          disabled={forecastLoading}
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-xl text-[#AAB5BA] transition hover:border-white/20 hover:bg-white/[0.11] hover:text-[#F4F6F7] disabled:opacity-50"
          aria-label="Refresh weather data"
          title="Refresh live data"
        >
          <RefreshCw size={15} className={forecastLoading ? 'animate-spin text-[#82C9E8]' : ''} />
        </button>

        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-xl text-[#AAB5BA] transition hover:border-white/20 hover:bg-white/[0.11] hover:text-[#F4F6F7]"
          aria-label="Open settings"
          title="Settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
}
