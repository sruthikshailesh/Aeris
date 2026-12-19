import { CalendarRange, CloudSun, Wind } from 'lucide-react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import type { NavSection } from '../../types/weather';
import { formatTemp } from '../../utils/units';
import { Logo } from '../ui/Logo';

export const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof CloudSun;
}> = [
  { id: 'overview', label: 'Overview', icon: CloudSun },
  { id: 'forecast', label: 'Forecast', icon: CalendarRange },
  { id: 'air-quality', label: 'Air Quality', icon: Wind },
];

export function Sidebar() {
  const {
    activeSection,
    setActiveSection,
    selectedCity,
    savedCities,
    citySummaries,
    preferences,
    forecast,
    selectCity,
  } = useWeatherStore();

  return (
    <aside
      className="hidden w-56 shrink-0 border-r border-line bg-bg pr-5 lg:flex lg:flex-col lg:gap-8"
      aria-label="Sidebar navigation"
    >
      {/* Brand mark */}
      <button
        type="button"
        onClick={() => setActiveSection('overview')}
        className="w-fit text-left text-ink"
        aria-label="Aeris home"
      >
        <Logo />
      </button>

      {/* 3 real destinations */}
      <nav className="space-y-1" aria-label="Primary sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                active
                  ? 'bg-surface-subtle font-medium text-ink'
                  : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <Icon size={16} strokeWidth={active ? 2 : 1.7} className={active ? 'text-accent' : ''} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Simple saved places list */}
      <div className="space-y-2 border-t border-line pt-6">
        <div className="px-2.5 text-xs font-medium text-ink-secondary">Saved places</div>
        {savedCities.length === 0 ? (
          <p className="px-2.5 text-xs text-ink-secondary">No saved cities yet.</p>
        ) : (
          <ul className="space-y-0.5" aria-label="Saved places">
            {savedCities.map((city) => {
              const active = city.id === selectedCity.id;
              // Single source of truth: active city uses forecast.current directly
              const tempC =
                active && forecast && forecast.location.id === city.id
                  ? forecast.current.temperature
                  : citySummaries[city.id]?.temperature;
              return (
                <li key={city.id}>
                  <button
                    type="button"
                    onClick={() => selectCity(city)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                      active
                        ? 'bg-surface-subtle font-medium text-ink'
                        : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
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
        )}
      </div>
    </aside>
  );
}
