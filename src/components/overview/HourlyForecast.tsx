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
          <h2 className="text-xs font-medium text-[#D6DFE3]">
            Hourly forecast
          </h2>
          <p className="mt-0.5 text-xs text-[#9FB0B8]">Next 24 hours in local time</p>
        </div>
        <span className="text-xs text-[#9FB0B8]">Scroll →</span>
      </div>

      <div
        className="aeris-scroll -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-2"
        role="list"
        aria-label="Hourly weather timeline"
      >
        {hours.map((item, idx) => {
          const isNow = idx === 0;
          // Single source of truth: "Now" always matches Hero current temp & icon
          const displayTemp = isNow ? forecast.current.temperature : item.temperature;
          const displayCode = isNow ? forecast.current.weatherCode : item.weatherCode;
          const displayDay = isNow ? forecast.current.isDay : item.isDay;
          const rainLikely = item.precipitationProbability > 30;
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
                  isNow ? 'font-medium text-[#82C9E8]' : 'text-[#B8C3C8]'
                }`}
              >
                {isNow ? 'Now' : formatWallHour(item.time, preferences.timeFormat)}
              </span>

              <WeatherIcon code={displayCode} isDay={displayDay} size={20} />

              <span className="aeris-tabular text-[15px] font-light text-[#F4F6F7]">
                {formatTemp(displayTemp, preferences.tempUnit)}
              </span>

              <span
                className={`aeris-tabular inline-flex items-center gap-0.5 text-[11px] ${
                  rainLikely ? 'font-medium text-[#82C9E8]' : 'text-[#9FB0B8]'
                }`}
              >
                <Droplets size={10} className={rainLikely ? 'opacity-100' : 'opacity-60'} />
                {item.precipitationProbability}%
              </span>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
