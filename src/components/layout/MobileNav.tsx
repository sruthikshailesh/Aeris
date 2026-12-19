import { Bookmark, X } from 'lucide-react';
import { useState } from 'react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { formatTemp } from '../../utils/units';
import { NAV_ITEMS } from './Sidebar';

export function MobileNav() {
  const {
    activeSection,
    setActiveSection,
    savedCities,
    selectedCity,
    citySummaries,
    preferences,
    forecast,
    selectCity,
  } = useWeatherStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-line bg-bg px-2 py-1.5 lg:hidden"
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
              className={`flex flex-1 flex-col items-center gap-1 rounded-md py-1.5 text-xs transition ${
                active ? 'font-medium text-accent' : 'text-ink-secondary'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2 : 1.7} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-1 flex-col items-center gap-1 rounded-md py-1.5 text-xs text-ink-secondary"
          aria-label="Open saved places"
        >
          <Bookmark size={18} strokeWidth={1.7} />
          <span>Places</span>
        </button>
      </nav>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[85vw] flex-col border-l border-line bg-surface p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Saved places"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-medium text-ink">Saved places</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-ink-secondary hover:text-ink"
                aria-label="Close saved places"
              >
                <X size={16} />
              </button>
            </div>
            <ul className="thin-scroll mt-3 flex-1 space-y-1 overflow-y-auto">
              {savedCities.map((city) => {
                const active = city.id === selectedCity.id;
                const tempC =
                  active && forecast && forecast.location.id === city.id
                    ? forecast.current.temperature
                    : citySummaries[city.id]?.temperature;
                return (
                  <li key={city.id}>
                    <button
                      type="button"
                      onClick={() => {
                        selectCity(city);
                        setDrawerOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm ${
                        active
                          ? 'bg-surface-subtle font-medium text-ink'
                          : 'text-ink-secondary hover:bg-surface-hover'
                      }`}
                    >
                      <span className="truncate">{city.name}</span>
                      <span className="tabular font-mono text-xs text-ink-secondary">
                        {tempC !== undefined ? formatTemp(tempC, preferences.tempUnit) : '—'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
