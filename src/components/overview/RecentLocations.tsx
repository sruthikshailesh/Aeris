import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useWeatherStore } from '../../hooks/useWeatherStore';
import { formatTemp } from '../../utils/units';
import { getWeatherMeta } from '../../utils/weatherCodes';
import { WeatherIcon } from '../ui/WeatherIcon';

export function RecentLocations() {
  const {
    recentCities,
    selectedCity,
    citySummaries,
    forecast,
    preferences,
    selectCity,
    removeRecentCity,
  } = useWeatherStore();

  const visibleCities = recentCities.slice(0, 4);

  if (visibleCities.length === 0) return null;

  const gridCols = visibleCities.length === 1 ? 'grid-cols-1' : 'grid-cols-2';

  return (
    <section aria-label="Recently searched locations" className="space-y-3">
      <div className="flex items-center justify-between px-0.5 drop-shadow-[0_1px_8px_rgba(8,24,42,0.35)]">
        <h2 className="text-xs font-medium text-white">
          Recent locations
        </h2>
        <span className="text-xs text-white/80">{visibleCities.length} tracked</span>
      </div>

      <div className={`grid ${gridCols} gap-3`}>
        {visibleCities.map((city, idx) => {
          const active = city.id === selectedCity.id;
          const summary =
            active && forecast && forecast.location.id === city.id
              ? {
                  temperature: forecast.current.temperature,
                  weatherCode: forecast.current.weatherCode,
                  isDay: forecast.current.isDay,
                }
              : citySummaries[city.id];
          const meta = summary
            ? getWeatherMeta(summary.weatherCode, summary.isDay)
            : null;

          return (
            <motion.div
              key={city.id}
              initial={preferences.reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className={`group relative rounded-2xl p-4 transition-all duration-200 ${
                active
                  ? 'glass-card border-[#82C9E8]/40 bg-white/[0.1]'
                  : 'glass-card glass-card-hover'
              }`}
            >
              {visibleCities.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeRecentCity(city.id);
                  }}
                  className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-lg text-[#74848B] opacity-0 transition hover:bg-white/10 hover:text-[#F4F6F7] focus-visible:opacity-100 group-hover:opacity-100"
                  aria-label={`Remove ${city.name} from recent locations`}
                >
                  <X size={12} />
                </button>
              )}

              <button
                type="button"
                onClick={() => selectCity(city)}
                className="flex w-full flex-col justify-between gap-3 text-left"
              >
                <div className="flex items-start justify-between gap-2 pr-5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-normal text-[#F4F6F7]">
                      {city.name}
                    </div>
                    <div className="truncate text-[11px] text-[#74848B]">
                      {city.country}
                    </div>
                  </div>
                  {summary && (
                    <WeatherIcon
                      code={summary.weatherCode}
                      isDay={summary.isDay}
                      size={18}
                    />
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="aeris-tabular text-2xl font-extralight text-[#F4F6F7]">
                    {summary
                      ? formatTemp(summary.temperature, preferences.tempUnit)
                      : '—'}
                  </span>
                  <span className="truncate text-[11px] text-[#AAB5BA]">
                    {meta ? meta.shortLabel : 'Loading…'}
                  </span>
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
