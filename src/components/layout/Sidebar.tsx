import { motion } from 'framer-motion';
import {
  BarChart3,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutDashboard,
  Sparkles,
  Wind,
} from 'lucide-react';
import { WORLD_CITIES } from '../../data/worldCities';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import type { NavSection } from '../../types/weather';
import { formatTemp } from '../../utils/units';
import { InteractiveGlobe } from '../globe/InteractiveGlobe';
import { WeatherIcon } from '../ui/WeatherIcon';
import { Logo } from '../ui/Logo';

export const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'explorer', label: 'Weather Explorer', shortLabel: 'Explorer', icon: Compass },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'air-quality', label: 'Air Quality & Alerts', shortLabel: 'AQI', icon: Wind },
  { id: 'insights', label: 'Weather Insights', shortLabel: 'Insights', icon: Sparkles },
];

export function Sidebar() {
  const {
    activeSection,
    setActiveSection,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    selectedCity,
    savedCities,
    recentCities,
    citySummaries,
    preferences,
    forecast,
    selectCity,
  } = useWeatherStore();

  const globeCities = [...WORLD_CITIES, ...savedCities, ...recentCities];

  return (
    <motion.aside
      initial={false}
      animate={{ width: isSidebarCollapsed ? 80 : 272 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="glass-panel aeris-scroll relative z-30 hidden h-[calc(100vh-2rem)] shrink-0 flex-col justify-between overflow-y-auto overflow-x-hidden rounded-[26px] p-3.5 lg:flex"
      aria-label="AERIS navigation sidebar"
    >
      <div className="space-y-5">
        {/* Brand + Collapse Toggle */}
        <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} px-1 pt-1`}>
          <button
            type="button"
            onClick={() => setActiveSection('overview')}
            className="flex items-center gap-2.5 text-left text-[#F4F6F7] focus-visible:rounded-lg"
            aria-label="Aeris home"
          >
            <Logo showWordmark={!isSidebarCollapsed} />
          </button>

          {!isSidebarCollapsed && (
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(true)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#AAB5BA] transition hover:bg-white/10 hover:text-[#F4F6F7]"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft size={14} />
            </button>
          )}
        </div>

        {isSidebarCollapsed && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(false)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#AAB5BA] transition hover:bg-white/10 hover:text-[#F4F6F7]"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        {/* Primary navigation */}
        <nav className="space-y-1" aria-label="Primary sections">
          {!isSidebarCollapsed && (
            <div className="px-2.5 pb-1 text-xs font-medium text-[#9FB0B8]">
              Navigate
            </div>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                title={isSidebarCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex w-full items-center ${
                  isSidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } rounded-xl py-2.5 text-left text-[13px] transition-colors ${
                  active
                    ? 'text-[#F4F6F7]'
                    : 'text-[#AAB5BA] hover:bg-white/[0.06] hover:text-[#F4F6F7]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl border border-white/15 bg-white/[0.11]"
                  />
                )}
                <Icon
                  size={17}
                  strokeWidth={active ? 1.9 : 1.6}
                  className={`relative z-10 shrink-0 ${
                    active ? 'text-[#82C9E8]' : 'text-[#AAB5BA] group-hover:text-[#F4F6F7]'
                  }`}
                />
                {!isSidebarCollapsed && (
                  <span className="relative z-10 truncate font-normal">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Saved Locations */}
        {!isSidebarCollapsed && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between px-2.5">
              <span className="flex items-center gap-1.5 text-xs font-medium text-[#9FB0B8]">
                <Bookmark size={11} />
                Saved places
              </span>
              <span className="text-[11px] text-[#9FB0B8]">{savedCities.length}</span>
            </div>
            {savedCities.length === 0 ? (
              <p className="px-2.5 text-xs text-[#74848B]">
                Save cities from Search to pin them here.
              </p>
            ) : (
              <div className="space-y-1">
                {savedCities.slice(0, 5).map((city) => {
                  const active = city.id === selectedCity.id;
                  const summary =
                    active && forecast && forecast.location.id === city.id
                      ? {
                          temperature: forecast.current.temperature,
                          weatherCode: forecast.current.weatherCode,
                          isDay: forecast.current.isDay,
                        }
                      : citySummaries[city.id];
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => selectCity(city)}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
                        active
                          ? 'border border-white/12 bg-white/[0.08] text-[#F4F6F7]'
                          : 'border border-transparent text-[#AAB5BA] hover:bg-white/[0.05] hover:text-[#F4F6F7]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-[13px] font-normal">{city.name}</div>
                        <div className="truncate text-[10px] text-[#74848B]">{city.country}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {summary ? (
                          <>
                            <WeatherIcon
                              code={summary.weatherCode}
                              isDay={summary.isDay}
                              size={14}
                            />
                            <span className="aeris-tabular text-[13px] font-light text-[#F4F6F7]">
                              {formatTemp(summary.temperature, preferences.tempUnit)}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-[#74848B]">—</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive 3D Globe */}
      {!isSidebarCollapsed && (
        <div className="mt-5 space-y-2 pt-2">
          <div className="px-2.5 text-xs font-medium text-[#9FB0B8]">
            Global atlas
          </div>
          <InteractiveGlobe
            cities={globeCities}
            selectedCity={selectedCity}
            citySummaries={citySummaries}
            tempUnit={preferences.tempUnit}
            onSelectCity={selectCity}
            reducedMotion={preferences.reducedMotion}
          />
        </div>
      )}
    </motion.aside>
  );
}
