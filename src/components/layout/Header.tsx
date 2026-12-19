import {
  Bookmark,
  BookmarkCheck,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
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
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {selectedCity.name}
          </h1>
          <span className="hidden text-sm text-ink-secondary sm:inline">
            {selectedCity.country}
          </span>
          <button
            type="button"
            onClick={() => (isSaved ? removeSavedCity(selectedCity.id) : saveCity(selectedCity))}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line text-ink-secondary transition hover:bg-surface-hover hover:text-ink"
            aria-label={isSaved ? `Remove ${selectedCity.name} from saved places` : `Save ${selectedCity.name}`}
            title={isSaved ? 'Remove from saved places' : 'Save place'}
          >
            {isSaved ? <BookmarkCheck size={14} className="text-accent" /> : <Bookmark size={14} />}
          </button>
        </div>
        <p className="tabular mt-1 text-xs text-ink-secondary">
          {weekday}, {dateText} · <span className="font-mono">{timeText}</span>
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-xs text-ink-secondary transition hover:border-line-strong hover:text-ink"
          aria-label="Search cities"
        >
          <Search size={14} />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden rounded border border-line bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary md:inline">
            ⌘K
          </kbd>
        </button>

        {/* °C / °F toggle */}
        <div
          className="flex h-9 items-center rounded-md border border-line bg-surface p-0.5 text-xs"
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
                className={`h-full rounded px-2.5 font-medium transition ${
                  active ? 'bg-surface-subtle text-ink' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                °{unit}
              </button>
            );
          })}
        </div>

        {/* Light / Dark theme toggle */}
        <button
          type="button"
          onClick={() =>
            updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })
          }
          className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-ink-secondary transition hover:border-line-strong hover:text-ink"
          aria-label={`Switch to ${preferences.theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${preferences.theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {preferences.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          onClick={refreshAll}
          disabled={forecastLoading}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          aria-label="Refresh weather data"
          title="Refresh"
        >
          <RefreshCw size={14} className={forecastLoading ? 'animate-spin' : ''} />
        </button>

        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-ink-secondary transition hover:border-line-strong hover:text-ink"
          aria-label="Open settings"
          title="Settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
}
