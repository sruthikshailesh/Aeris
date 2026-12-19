import { Droplets } from 'lucide-react';
import type { UserPreferences, WeatherForecast } from '../../types/weather';
import { findCurrentHourIndex, formatWallHour } from '../../utils/time';
import { formatTemp } from '../../utils/units';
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
    <section className="space-y-3" aria-labelledby="hourly-heading">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="hourly-heading" className="text-sm font-semibold text-ink">
          Next 24 hours
        </h2>
        <span className="text-xs text-ink-secondary">
          Rain chance highlighted above 30%
        </span>
      </div>

      <div
        className="thin-scroll flex gap-2 overflow-x-auto rounded-lg border border-line bg-surface p-2"
        tabIndex={0}
        role="region"
        aria-label="Hourly forecast timeline, scroll horizontally for more hours"
      >
        {hours.map((item, idx) => {
          const isNow = idx === 0;
          const rainLikely = item.precipitationProbability > 30;
          return (
            <div
              key={item.time}
              className={`flex min-w-[68px] shrink-0 flex-col items-center gap-2 rounded-md px-2.5 py-2.5 text-center ${
                isNow ? 'bg-surface-subtle' : ''
              }`}
            >
              <span
                className={`tabular font-mono text-xs ${
                  isNow ? 'font-medium text-ink' : 'text-ink-secondary'
                }`}
              >
                {isNow ? 'Now' : formatWallHour(item.time, preferences.timeFormat)}
              </span>

              <WeatherIcon
                code={item.weatherCode}
                isDay={item.isDay}
                size={18}
                useAccent={rainLikely}
              />

              <span className="tabular text-sm font-medium text-ink">
                {formatTemp(item.temperature, preferences.tempUnit)}
              </span>

              <span
                className={`tabular inline-flex items-center gap-0.5 font-mono text-[11px] ${
                  rainLikely ? 'font-medium text-accent' : 'text-ink-secondary'
                }`}
              >
                <Droplets size={10} aria-hidden="true" />
                {item.precipitationProbability}%
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
