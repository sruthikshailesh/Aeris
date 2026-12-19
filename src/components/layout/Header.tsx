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

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pb-6 pt-1">
      {/* Location & Local Clock */}
      <div className="min-w-0 drop-shadow-[0_2px_10px_rgba(8,24,42,0.38)]">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-white">
            <MapPin size={15} className="shrink-0 text-[#9FD6EE]" strokeWidth={1.85} />
            <h1 className="truncate text-lg font-medium tracking-tight sm:text-xl">
              {selectedCity.name}
            </h1>
            {selectedCity.country && (
              <span className="hidden text-sm font-light text-white/80 sm:inline">
                · {selectedCity.admin1 ? `${selectedCity.admin1}, ` : ''}
                {selectedCity.country}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => (isSaved ? removeSavedCity(selectedCity.id) : saveCity(selectedCity))}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-[#F5C584]"
            aria-label={isSaved ? `Remove ${selectedCity.name} from saved` : `Save ${selectedCity.name}`}
            title={isSaved ? 'Saved place (click to remove)' : 'Save place'}
          >
            {isSaved ? (
              <BookmarkCheck size={15} className="text-[#F5C584]" />
            ) : (
              <Bookmark size={15} />
            )}
          </button>
        </div>
        <p className="aeris-tabular mt-0.5 text-xs text-white/85">
          {weekday}, {dateText} <span className="mx-1.5 text-white/45">·</span> {timeText}
        </p>
      </div>

      {/* Unified sleek glass toolbar (no disjointed boxes or fake shortcut badges) */}
      <div className="glass-pill inline-flex h-10 items-center rounded-full px-1.5">
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="inline-flex h-8 items-center gap-2 rounded-full pl-2.5 pr-3.5 text-xs font-medium text-white/90 transition hover:bg-white/10 hover:text-white"
          aria-label="Search cities"
        >
          <Search size={14} className="text-[#9FD6EE]" />
          <span className="hidden sm:inline">Search</span>
        </button>

        <span className="mx-0.5 h-4 w-px bg-white/15" aria-hidden="true" />

        <div
          className="inline-flex items-center px-0.5 text-xs"
          role="group"
          aria-label="Temperature unit"
        >
          {(['C', 'F'] as const).map((unit) => {
            const active = preferences.tempUnit === unit;
            return (
              <button
                key={unit}
                type="button"
                onClick={() => updatePreferences({ tempUnit: unit })}
                aria-pressed={active}
                className={`h-7 rounded-full px-2.5 font-medium transition ${
                  active
                    ? 'bg-white/18 text-white'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                °{unit}
              </button>
            );
          })}
        </div>

        <span className="mx-0.5 h-4 w-px bg-white/15" aria-hidden="true" />

        <button
          type="button"
          onClick={refreshAll}
          disabled={forecastLoading}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          aria-label="Refresh weather data"
          title="Refresh"
        >
          <RefreshCw size={14} className={forecastLoading ? 'animate-spin text-[#9FD6EE]' : ''} />
        </button>

        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
          aria-label="Open settings"
          title="Settings"
        >
          <Settings size={14} />
        </button>
      </div>
    </header>
  );
}
