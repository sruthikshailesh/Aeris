import { Droplets } from 'lucide-react';
import type { UserPreferences, WeatherForecast } from '../../types/weather';
import { findCurrentHourIndex, formatWallHour } from '../../utils/time';
import { formatTemp } from '../../utils/units';
import { GlassCard } from '../ui/GlassCard';
import { WeatherIcon } from '../ui/WeatherIcon';

interface HourlyForecastProps {
  forecast: WeatherForecast;
  preferences: UserPreferences;
}

export function HourlyForecast({ forecast, preferences }: HourlyForecastProps) {
  const currentIdx = findCurrentHourIndex(
    forecast.hourly.map((h) => h.time),
    forecast.current.time
  );
  const hours = forecast.hourly.slice(currentIdx, currentIdx + 24);

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#AAB5BA]">
            Hourly Forecast
          </h2>
          <p className="mt-0.5 text-xs text-[#74848B]">Next 24 hours in local time</p>
        </div>
        <span className="text-[11px] text-[#74848B]">Scroll →</span>
      </div>

      <div
        className="aeris-scroll -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-2"
        role="list"
        aria-label="Hourly weather timeline"
      >
        {hours.map((item, idx) => {
          const isNow = idx === 0;
          return (
            <div
              key={item.time}
              role="listitem"
              className={`flex min-w-[76px] shrink-0 flex-col items-center gap-2.5 rounded-2xl border px-3 py-3.5 transition-colors ${
                isNow
                  ? 'border-[#82C9E8]/35 bg-white/[0.11]'
                  : 'border-white/[0.06] bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.07]'
              }`}
            >
              <span
                className={`aeris-tabular text-[11px] ${
                  isNow ? 'font-medium text-[#82C9E8]' : 'text-[#AAB5BA]'
                }`}
              >
                {isNow ? 'Now' : formatWallHour(item.time, preferences.timeFormat)}
              </span>

              <WeatherIcon
                code={item.weatherCode}
                isDay={item.isDay}
                size={20}
              />

              <span className="aeris-tabular text-[15px] font-light text-[#F4F6F7]">
                {formatTemp(item.temperature, preferences.tempUnit)}
              </span>

              <span className="aeris-tabular inline-flex items-center gap-0.5 text-[10px] text-[#82C9E8]/90">
                <Droplets size={10} className={item.precipitationProbability >= 25 ? 'opacity-100' : 'opacity-40'} />
                {item.precipitationProbability}%
              </span>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
