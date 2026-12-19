import { AnimatePresence, motion } from 'framer-motion';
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

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D11]/72 px-4 backdrop-blur-md"
          onClick={() => setIsSettingsOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel aeris-scroll max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
            role="dialog"
            aria-modal="true"
            aria-label="AERIS settings"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-base font-medium text-[#F4F6F7]">Preferences</h2>
                <p className="text-xs text-[#74848B]">Units, motion, and saved cities</p>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#AAB5BA] hover:text-[#F4F6F7]"
                aria-label="Close settings"
              >
                <X size={15} />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Temperature Unit */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-[#F4F6F7]">Temperature</div>
                  <div className="text-xs text-[#74848B]">Display scale across all charts and cards</div>
                </div>
                <div className="flex rounded-xl border border-white/10 bg-white/[0.05] p-1 text-xs">
                  {(['C', 'F'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => updatePreferences({ tempUnit: unit })}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        preferences.tempUnit === unit
                          ? 'bg-white/15 font-medium text-[#F4F6F7]'
                          : 'text-[#74848B] hover:text-[#AAB5BA]'
                      }`}
                    >
                      °{unit}
                    </button>
                  ))}
                </div>
              </div>

              {/* Wind Speed Unit */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-[#F4F6F7]">Wind & Visibility</div>
                  <div className="text-xs text-[#74848B]">Switch between metric and imperial</div>
                </div>
                <div className="flex rounded-xl border border-white/10 bg-white/[0.05] p-1 text-xs">
                  {([
                    { id: 'kmh', label: 'km/h' },
                    { id: 'mph', label: 'mph' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePreferences({ windUnit: opt.id })}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        preferences.windUnit === opt.id
                          ? 'bg-white/15 font-medium text-[#F4F6F7]'
                          : 'text-[#74848B] hover:text-[#AAB5BA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Format */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-[#F4F6F7]">Clock Format</div>
                  <div className="text-xs text-[#74848B]">Local time formatting for selected cities</div>
                </div>
                <div className="flex rounded-xl border border-white/10 bg-white/[0.05] p-1 text-xs">
                  {(['12h', '24h'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => updatePreferences({ timeFormat: fmt })}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        preferences.timeFormat === fmt
                          ? 'bg-white/15 font-medium text-[#F4F6F7]'
                          : 'text-[#74848B] hover:text-[#AAB5BA]'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reduced Motion */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-[#F4F6F7]">Reduced Motion</div>
                  <div className="text-xs text-[#74848B]">Disable atmospheric drift and particles</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.reducedMotion}
                  onClick={() =>
                    updatePreferences({ reducedMotion: !preferences.reducedMotion })
                  }
                  className={`relative h-7 w-12 rounded-full border transition ${
                    preferences.reducedMotion
                      ? 'border-[#82C9E8]/50 bg-[#82C9E8]/30'
                      : 'border-white/15 bg-white/[0.08]'
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-[#F4F6F7] transition-transform ${
                      preferences.reducedMotion ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Manage Saved Cities */}
              <div className="border-t border-white/10 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-sm text-[#F4F6F7]">Saved Places</div>
                  <span className="text-xs text-[#74848B]">Reorder or remove</span>
                </div>
                {savedCities.length === 0 ? (
                  <p className="text-xs text-[#74848B]">No saved cities yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {savedCities.map((city, idx) => (
                      <div
                        key={city.id}
                        className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.04] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm text-[#F4F6F7]">{city.name}</div>
                          <div className="truncate text-[11px] text-[#74848B]">{city.country}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => reorderSavedCities(idx, idx - 1)}
                            disabled={idx === 0}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#AAB5BA] hover:bg-white/10 disabled:opacity-30"
                            aria-label={`Move ${city.name} up`}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderSavedCities(idx, idx + 1)}
                            disabled={idx === savedCities.length - 1}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#AAB5BA] hover:bg-white/10 disabled:opacity-30"
                            aria-label={`Move ${city.name} down`}
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSavedCity(city.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#AAB5BA] hover:bg-red-400/15 hover:text-red-300"
                            aria-label={`Remove ${city.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 pt-4 text-[11px] leading-relaxed text-[#74848B]">
                Live data provided by Open-Meteo (forecast, geocoding, air quality, archive), RainViewer radar, and NOAA / National Weather Service alerts (US coverage). Preferences persist locally in your browser.
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
