import { ArrowDown, ArrowUp, Trash2, X } from 'lucide-react';
import { useWeatherStore } from '../../hooks/useWeatherStore';

export function SettingsModal() {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    preferences,
    updatePreferences,
    savedCities,
    removeSavedCity,
    reorderSavedCities,
  } = useWeatherStore();

  if (!isSettingsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={() => setIsSettingsOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="thin-scroll max-h-[85vh] w-full max-w-md overflow-y-auto rounded-lg border border-line-strong bg-surface p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Preferences"
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="text-base font-semibold text-ink">Preferences</h2>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink"
            aria-label="Close settings"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Theme */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-ink">Appearance</span>
            <div className="flex rounded-md border border-line bg-bg p-0.5 text-xs">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updatePreferences({ theme: t })}
                  className={`rounded px-3 py-1.5 capitalize transition ${
                    preferences.theme === t
                      ? 'bg-surface font-medium text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Temperature */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-ink">Temperature</span>
            <div className="flex rounded-md border border-line bg-bg p-0.5 text-xs">
              {(['C', 'F'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => updatePreferences({ tempUnit: unit })}
                  className={`rounded px-3 py-1.5 transition ${
                    preferences.tempUnit === unit
                      ? 'bg-surface font-medium text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  °{unit}
                </button>
              ))}
            </div>
          </div>

          {/* Wind */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-ink">Wind and visibility</span>
            <div className="flex rounded-md border border-line bg-bg p-0.5 text-xs">
              {(['kmh', 'mph'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => updatePreferences({ windUnit: unit })}
                  className={`rounded px-3 py-1.5 transition ${
                    preferences.windUnit === unit
                      ? 'bg-surface font-medium text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {unit === 'kmh' ? 'km/h' : 'mph'}
                </button>
              ))}
            </div>
          </div>

          {/* Time format */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-ink">Clock format</span>
            <div className="flex rounded-md border border-line bg-bg p-0.5 text-xs">
              {(['12h', '24h'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => updatePreferences({ timeFormat: fmt })}
                  className={`rounded px-3 py-1.5 transition ${
                    preferences.timeFormat === fmt
                      ? 'bg-surface font-medium text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Saved places */}
          <div className="border-t border-line pt-4">
            <div className="mb-2.5 text-sm font-medium text-ink">Saved places</div>
            {savedCities.length === 0 ? (
              <p className="text-xs text-ink-secondary">No saved places yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {savedCities.map((city, idx) => (
                  <li
                    key={city.id}
                    className="flex items-center justify-between rounded-md border border-line bg-bg px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm text-ink">{city.name}</div>
                      <div className="truncate text-xs text-ink-secondary">{city.country}</div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => reorderSavedCities(idx, idx - 1)}
                        disabled={idx === 0}
                        className="flex h-7 w-7 items-center justify-center rounded text-ink-secondary hover:bg-surface-hover disabled:opacity-30"
                        aria-label={`Move ${city.name} up`}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderSavedCities(idx, idx + 1)}
                        disabled={idx === savedCities.length - 1}
                        className="flex h-7 w-7 items-center justify-center rounded text-ink-secondary hover:bg-surface-hover disabled:opacity-30"
                        aria-label={`Move ${city.name} down`}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedCity(city.id)}
                        className="flex h-7 w-7 items-center justify-center rounded text-ink-secondary hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        aria-label={`Remove ${city.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="border-t border-line pt-3 text-xs leading-relaxed text-ink-secondary">
            Data from Open-Meteo, RainViewer, and NOAA / National Weather Service (US alerts). All preferences stay in your browser.
          </p>
        </div>
      </div>
    </div>
  );
}
