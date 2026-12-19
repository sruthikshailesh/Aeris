import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { formatTemp } from '../../utils/units';
import { WeatherIcon } from '../ui/WeatherIcon';
import { NAV_ITEMS } from './Sidebar';

export function MobileNav() {
  const {
    activeSection,
    setActiveSection,
    savedCities,
    selectedCity,
    citySummaries,
    preferences,
    selectCity,
  } = useWeatherStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      {/* Accessible Mobile Bottom Navigation */}
      <nav
        className="glass-panel fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl px-1.5 py-1.5 lg:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 transition ${
                active ? 'bg-white/[0.11] text-[#82C9E8]' : 'text-[#AAB5BA]'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2 : 1.6} />
              <span className="truncate text-[10px] font-medium">{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[#AAB5BA] transition hover:text-[#F4F6F7]"
          aria-label="Open saved locations drawer"
        >
          <Menu size={18} strokeWidth={1.6} />
          <span className="text-[10px] font-medium">Places</span>
        </button>
      </nav>

      {/* Saved Places Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel flex h-full w-80 max-w-[85vw] flex-col p-5"
              role="dialog"
              aria-modal="true"
              aria-label="Saved locations"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 text-sm font-medium text-[#F4F6F7]">
                  <Bookmark size={15} className="text-[#82C9E8]" />
                  Saved Places
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-[#AAB5BA]"
                  aria-label="Close drawer"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="aeris-scroll mt-4 flex-1 space-y-2 overflow-y-auto">
                {savedCities.map((city) => {
                  const summary = citySummaries[city.id];
                  const active = city.id === selectedCity.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        selectCity(city);
                        setDrawerOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition ${
                        active
                          ? 'border-white/20 bg-white/[0.11] text-[#F4F6F7]'
                          : 'border-white/8 bg-white/[0.04] text-[#AAB5BA]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-sm font-medium text-[#F4F6F7]">
                          {city.name}
                        </div>
                        <div className="truncate text-xs text-[#74848B]">{city.country}</div>
                      </div>
                      {summary ? (
                        <div className="flex items-center gap-2">
                          <WeatherIcon code={summary.weatherCode} isDay={summary.isDay} size={16} />
                          <span className="aeris-tabular text-base font-light text-[#F4F6F7]">
                            {formatTemp(summary.temperature, preferences.tempUnit)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-[#74848B]">—</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
